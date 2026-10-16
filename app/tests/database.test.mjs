import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const alice = '11111111-1111-4111-8111-111111111111';
const bob = '22222222-2222-4222-8222-222222222222';
const courseA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const courseB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const session = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const publicCircle = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const privateCircle = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

async function asUser(user, fn) {
  await db.exec('begin; set local role authenticated;');
  await db.query("select set_config('request.jwt.claim.sub', $1, true)", [user]);
  try { return await fn(); } finally { await db.exec('rollback;'); }
}

test('public RPCs are invokers; anonymous callers have no application RPC grants', async () => {
  const { rows } = await db.query(`select p.proname,p.prosecdef,
    has_function_privilege('anon',p.oid,'execute') as anonymous
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'`);
  assert.ok(rows.some(row => row.proname === 'complete_session'));
  assert.deepEqual(rows.filter(row => row.prosecdef || row.anonymous), []);
  const { rows: exposed } = await db.query(`select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname in ('public','private') and c.relkind='r' and not c.relrowsecurity`);
  assert.deepEqual(exposed, []);
});

test('an authenticated role without an identity cannot use privileged write RPCs', async () => {
  for (const query of [
    `select public.complete_session('${session}',25,0)`,
    `select public.join_circle('${publicCircle}')`,
    'select public.skip_onboarding_preferences()',
    'select public.record_rest_day()',
  ]) await asUser('', async () => {
    await assert.rejects(db.query(query), /Authentication required/i);
  });
});

before(async () => {
  // Minimal Supabase Auth/Storage contracts for testing actual PostgreSQL SQL and RLS.
  // This is not a replacement for hosted Auth or Storage integration testing.
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    grant usage on schema public to service_role;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;
    grant usage on schema auth, public to authenticated;
    grant execute on function auth.uid() to authenticated;
    create schema storage;
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated;
    grant select, insert, update, delete on storage.objects to authenticated;
  `);
  for (const file of (await readdir(new URL('../supabase/migrations/', import.meta.url))).filter(name => name.endsWith('.sql') && !name.endsWith('_notifications_scheduler.sql')).sort()) {
    await db.exec(await readFile(new URL(`../supabase/migrations/${file}`, import.meta.url), 'utf8'));
  }
  await db.query('insert into auth.users(id) values ($1),($2)', [alice, bob]);
  await db.query(`insert into public.courses(id,user_id,title,platform,url,total_units)
    values ($1,$2,'Learning','Coursera','https://coursera.org/learn/example',2),
    ($3,$4,'Python','Coursera','https://coursera.org/learn/python',10)`, [courseA, alice, courseB, bob]);
  await db.query(`insert into public.study_sessions(id,user_id,course_id,topic,scheduled_at,planned_minutes)
    values ($1,$2,$3,'Practice',now(),25)`, [session, alice, courseA]);
  await db.query(`insert into public.circles(id,owner_id,name,topic,visibility)
    values ($1,$2,'Public circle','Learning','public'),($3,$2,'Private circle','Learning','private')`, [publicCircle, alice, privateCircle]);
  await db.query(`insert into public.posts(circle_id,user_id,body) values ($1,$2,'Members only')`, [publicCircle, alice]);
  await db.query(`insert into storage.objects(bucket_id,name) values ('avatars',$1),('circle-resources',$2)`,
    [`${alice}/photo.png`, `${publicCircle}/${alice}/lesson.pdf`]);
});
after(() => db.close());

test('RLS keeps each learner profile and courses private', async () => {
  await asUser(bob, async () => {
    const profiles = await db.query('select id from public.profiles');
    assert.deepEqual(profiles.rows.map(row => row.id), [bob]);
    const courses = await db.query('select id from public.courses');
    assert.deepEqual(courses.rows.map(row => row.id), [courseB]);
    const changed = await db.query('update public.profiles set display_name=$1 where id=$2 returning id', ['Impersonated', alice]);
    assert.equal(changed.rows.length, 0);
  });
});

test('a learner cannot create a course owned by another account', async () => {
  await assert.rejects(asUser(alice, () => db.query(`insert into public.courses(user_id,title,platform,url,total_units)
    values ($1,'Spoofed','Coursera','https://coursera.org/example',1)`, [bob])), /row-level security/i);
});

test('a session cannot refer to another learner course', async () => {
  await assert.rejects(asUser(alice, () => db.query(`insert into public.study_sessions(user_id,course_id,topic,scheduled_at,planned_minutes)
    values ($1,$2,'Spoofed',now(),25)`, [alice, courseB])), /foreign key/i);
});

test('completion is idempotent and uses the learner timezone', async () => {
  await asUser(alice, async () => {
    await db.query('select public.complete_session($1,25,1,$2)', [session, 'First completion']);
    await db.query('select public.complete_session($1,90,2,$2)', [session, 'Duplicate submit']);
    const result = await db.query(`select actual_minutes,completed_units,reflection,
      completed_date = (completed_at at time zone 'Africa/Mogadishu')::date as correct_day
      from public.study_sessions where id=$1`, [session]);
    assert.deepEqual(result.rows[0], { actual_minutes: 25, completed_units: 1, reflection: 'First completion', correct_day: true });
  });
});

test('direct writes cannot forge completed minutes or units', async () => {
  await assert.rejects(asUser(alice, () => db.query('update public.study_sessions set actual_minutes=480 where id=$1', [session])), /permission denied/i);
});

test('completion cannot operate on another account session', async () => {
  await assert.rejects(asUser(bob, () => db.query('select public.complete_session($1,25,1)', [session])), /Session is unavailable/i);
});

test('course completion rejects over-credit across sessions', async () => {
  await asUser(alice, async () => {
    await db.query('select public.complete_session($1,25,2)', [session]);
    const { rows } = await db.query(`insert into public.study_sessions(user_id,course_id,topic,scheduled_at,planned_minutes)
      values ($1,$2,'Second session',now(),25) returning id`, [alice, courseA]);
    await assert.rejects(db.query('select public.complete_session($1,25,1)', [rows[0].id]), /exceed course total/i);
  });
});

test('public discovery does not expose circle posts or private circles', async () => {
  await asUser(bob, async () => {
    const circles = await db.query('select id from public.circles');
    assert.deepEqual(circles.rows.map(row => row.id), [publicCircle]);
    assert.equal((await db.query('select * from public.posts')).rows.length, 0);
    await db.query('select public.join_circle($1)', [publicCircle]);
    assert.equal((await db.query('select * from public.posts')).rows.length, 1);
    await db.query('select public.leave_circle($1)', [publicCircle]);
    assert.equal((await db.query('select * from public.posts')).rows.length, 0);
  });
});

test('knowing a private circle ID does not allow joining', async () => {
  await assert.rejects(asUser(bob, () => db.query('select public.join_circle($1)', [privateCircle])), /Circle is unavailable/i);
});

test('circle owner cannot leave and memberships cannot be forged', async () => {
  await assert.rejects(asUser(alice, () => db.query('select public.leave_circle($1)', [publicCircle])), /owner must retain/i);
  await assert.rejects(asUser(bob, () => db.query('insert into public.circle_members(circle_id,user_id) values ($1,$2)', [privateCircle, bob])), /permission denied/i);
});

test('private storage limits avatars to owners and files to circle members', async () => {
  await asUser(bob, async () => {
    assert.equal((await db.query('select * from storage.objects')).rows.length, 0);
    await db.query('select public.join_circle($1)', [publicCircle]);
    const { rows } = await db.query('select bucket_id from storage.objects');
    assert.deepEqual(rows, [{ bucket_id: 'circle-resources' }]);
  });
  await assert.rejects(asUser(bob, () => db.query(`insert into storage.objects(bucket_id,name) values ('avatars',$1)`, [`${alice}/spoof.png`])), /row-level security/i);
});

test('one weekly rest record is preserved on repeat submission', async () => {
  await asUser(alice, async () => {
    await db.query('select public.record_rest_day()');
    await db.query('select public.record_rest_day()');
    assert.equal((await db.query('select * from public.rest_days')).rows.length, 1);
  });
});

test('invalid timezone is rejected before it can break session completion', async () => {
  await assert.rejects(asUser(alice, () => db.query('update public.profiles set timezone=$1 where id=$2', ['Invalid/Zone', alice])), /Invalid timezone/i);
});

test('onboarding checkpoints enforce sequence, isolation and idempotent first-course creation', async () => {
  await asUser(alice, async () => {
    await assert.rejects(db.query('select public.save_onboarding(4,$1)',[{course:null}]), /Invalid onboarding step/);
  });
  await asUser(alice, async () => {
    await db.query('select public.save_onboarding(1,$1)',[{interests:['technology','design','design']}]);
    await db.query('select public.save_onboarding(2,$1)',[{learning_goal:'skill'}]);
    await db.query('select public.save_onboarding(3,$1)',[{daily_goal_minutes:30}]);
    const payload={course:{title:'No invented URL or units',platform:'Coursera',url:null}};
    await db.query('select public.save_onboarding(4,$1)',[payload]);
    await db.query('select public.save_onboarding(4,$1)',[payload]);
    const {rows}=await db.query('select title,url,total_units from public.courses where title=$1',['No invented URL or units']);
    assert.deepEqual(rows,[{title:'No invented URL or units',url:null,total_units:null}]);
    const profile=(await db.query('select onboarding_step,learning_goal,daily_goal_minutes,cardinality(interests) as interests from public.profiles')).rows[0];
    assert.deepEqual(profile,{onboarding_step:4,learning_goal:'skill',daily_goal_minutes:30,interests:2});
  });
  assert.equal((await db.query('select onboarding_step from public.profiles where id=$1',[bob])).rows[0].onboarding_step,0);
});

test('skipping setup preserves absent goals and creates no course', async () => {
  await asUser(bob,async () => {
    for (const [step,payload] of [[1,{interests:[]}],[2,{learning_goal:null}],[3,{daily_goal_minutes:null}],[4,{course:null}]]) await db.query('select public.save_onboarding($1,$2)',[step,payload]);
    const {rows}=await db.query('select onboarding_step,daily_goal_minutes,learning_goal,onboarding_course_id from public.profiles');
    assert.deepEqual(rows,[{onboarding_step:4,daily_goal_minutes:null,learning_goal:null,onboarding_course_id:null}]);
    assert.equal((await db.query('select id from public.courses')).rows.length,1);
  });
});

test('direct SDK calls cannot bypass setup or save invalid preferences', async () => {
  await assert.rejects(asUser(bob,()=>db.query('update public.profiles set onboarding_step=4')),/permission denied/);
  await assert.rejects(asUser(bob,()=>db.query('select public.save_onboarding(1,$1)',[{interests:['forged']} ])),/Invalid interests/);
  await assert.rejects(asUser(bob,async()=>{ await db.query('select public.save_onboarding(1,$1)',[{interests:[]}]); await db.query('select public.save_onboarding(2,$1)',[{learning_goal:'forged'}]); }),/Invalid learning goal/);
  await assert.rejects(asUser(bob,async()=>{ await db.query('select public.save_onboarding(1,$1)',[{interests:[]}]); await db.query('select public.save_onboarding(2,$1)',[{learning_goal:null}]); await db.query('select public.save_onboarding(3,$1)',[{daily_goal_minutes:480}]); }),/Invalid daily goal/);
});


test('archiving is owner-only and preserves study history when restored', async () => {
  await asUser(bob, async () => {
    const changed = await db.query('update public.courses set archived_at=now() where id=$1 returning id', [courseA]);
    assert.equal(changed.rows.length, 0);
  });
  await asUser(alice, async () => {
    await db.query('select public.complete_session($1,25,1)', [session]);
    await db.query('update public.courses set archived_at=now() where id=$1', [courseA]);
    assert.ok((await db.query('select archived_at from public.courses where id=$1', [courseA])).rows[0].archived_at);
    await db.query('update public.courses set archived_at=null where id=$1', [courseA]);
    assert.equal((await db.query('select actual_minutes from public.study_sessions where id=$1', [session])).rows[0].actual_minutes, 25);
    assert.equal((await db.query('select archived_at from public.courses where id=$1', [courseA])).rows[0].archived_at, null);
  });
});

test('course total cannot be reduced below already completed units', async () => {
  await assert.rejects(asUser(alice, async () => {
    await db.query('select public.complete_session($1,25,2)', [session]);
    await db.query('update public.courses set total_units=1 where id=$1', [courseA]);
  }), /less than completed units/i);
});

test('planner edits and cancellations are restricted to the owner and pending sessions', async () => {
  await asUser(bob, async () => {
    assert.equal((await db.query('update public.study_sessions set topic=$1 where id=$2 returning id', ['Changed', session])).rows.length, 0);
    assert.equal((await db.query('delete from public.study_sessions where id=$1 returning id', [session])).rows.length, 0);
  });
  await asUser(alice, async () => {
    assert.equal((await db.query('update public.study_sessions set topic=$1,planned_minutes=30 where id=$2 returning id', ['Rescheduled', session])).rows.length, 1);
    assert.equal((await db.query('delete from public.study_sessions where id=$1 returning id', [session])).rows.length, 1);
  });
  await asUser(alice, async () => {
    await db.query('select public.complete_session($1,25,0)', [session]);
    assert.equal((await db.query('update public.study_sessions set topic=$1 where id=$2 returning id', ['Changed', session])).rows.length, 0);
    assert.equal((await db.query('delete from public.study_sessions where id=$1 returning id', [session])).rows.length, 0);
  });
});

test('community setup saves a private circle and adds exactly its owner',async()=>{
 await asUser(alice,async()=>{
  const result=await db.query(`insert into public.circles(owner_id,name,topic,program_type,program_name,program_url) values($1,'Data learning circle','Data Science','certificate','Data foundations','https://coursera.org/learn/data') returning id,visibility,program_type,program_name`,[alice]);
  assert.equal(result.rows[0].visibility,'private');assert.equal(result.rows[0].program_type,'certificate');
  const members=await db.query('select user_id from public.circle_members where circle_id=$1',[result.rows[0].id]);assert.deepEqual(members.rows,[{user_id:alice}]);
 });
});
test('only a circle owner can create or read invitation tokens',async()=>{
 await assert.rejects(asUser(bob,()=>db.query('select public.create_circle_invite($1)',[publicCircle])),/Only the owner/i);
 await asUser(alice,async()=>{
  const first=await db.query('select public.create_circle_invite($1) as token',[privateCircle]);
  const second=await db.query('select public.create_circle_invite($1) as token',[privateCircle]);assert.equal(first.rows[0].token,second.rows[0].token);
  await db.query("select set_config('request.jwt.claim.sub',$1,true)",[bob]);
  assert.equal((await db.query('select token from public.circle_invites')).rows.length,0);
  assert.deepEqual((await db.query('select * from public.read_circle_invite($1)',[first.rows[0].token])).rows,[{circle_id:privateCircle,name:'Private circle',topic:'Learning'}]);
 });
});
test('private invitations admit a signed-in learner once and expose member data only after joining',async()=>{
 await asUser(alice,async()=>{
  const {rows:[{token}]}=await db.query('select public.create_circle_invite($1) as token',[privateCircle]);
  await db.query("select set_config('request.jwt.claim.sub',$1,true)",[bob]);
  assert.equal((await db.query('select id from public.circles where id=$1',[privateCircle])).rows.length,0);
  await db.query('select public.accept_circle_invite($1)',[token]);await db.query('select public.accept_circle_invite($1)',[token]);
  assert.equal((await db.query('select id from public.circles where id=$1',[privateCircle])).rows.length,1);
  assert.equal((await db.query('select user_id from public.circle_members where circle_id=$1 and user_id=$2',[privateCircle,bob])).rows.length,1);
 });
});
test('expired and unknown invitation links cannot grant membership',async()=>{
 const token='19000000-0000-4000-8000-000000000001';
 await db.query("insert into public.circle_invites(token,circle_id,created_by,expires_at) values($1,$2,$3,now()-interval '1 minute')",[token,privateCircle,alice]);
 await assert.rejects(asUser(bob,()=>db.query('select public.accept_circle_invite($1)',[token])),/expired or unavailable/i);
 assert.equal((await asUser(bob,()=>db.query('select * from public.read_circle_invite($1)',[token]))).rows.length,0);
 await assert.rejects(asUser(bob,()=>db.query('select public.accept_circle_invite($1)',['19000000-0000-4000-8000-000000000002'])),/expired or unavailable/i);
});
test('question posts remain members-only',async()=>{
 await asUser(alice,()=>db.query("insert into public.posts(circle_id,user_id,body,kind) values($1,$2,'How do we practise?','question')",[privateCircle,alice]));
 await assert.rejects(asUser(bob,()=>db.query("insert into public.posts(circle_id,user_id,body,kind) values($1,$2,'Outsider','question')",[privateCircle,bob])),/row-level security/i);
});

test('a member can reply once to a root post; posting does not create study credit', async () => {
  await asUser(alice, async () => {
    const { rows: [post] } = await db.query("insert into public.posts(circle_id,user_id,title,body,kind) values($1,$2,'Practice after lessons','Try exercises','question') returning id", [publicCircle, alice]);
    await db.query('select public.join_circle($1)', [publicCircle]);
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [bob]);
    await db.query('select public.join_circle($1)', [publicCircle]);
    const replyId = '22000000-0000-4000-8000-000000000001';
    for (let i = 0; i < 2; i++) await db.query("insert into public.posts(id,circle_id,user_id,parent_id,body) values($1,$2,$3,$4,'Try a mini project') on conflict(id) do nothing", [replyId, publicCircle, bob, post.id]);
    assert.equal((await db.query('select id from public.posts where parent_id=$1', [post.id])).rows.length, 1);
    assert.equal((await db.query('select id from public.study_sessions where user_id=$1', [bob])).rows.length, 0);
  });
});

test('reply guards reject cross-community, nested and typed replies', async () => {
  const root = '22000000-0000-4000-8000-000000000010', reply = '22000000-0000-4000-8000-000000000011';
  await db.query("insert into public.posts(id,circle_id,user_id,title,body,kind) values($1,$2,$3,'Thread','Question','question')", [root, publicCircle, alice]);
  await db.query("insert into public.posts(id,circle_id,user_id,parent_id,body) values($1,$2,$3,$4,'Reply')", [reply, publicCircle, alice, root]);
  await assert.rejects(asUser(alice, () => db.query("insert into public.posts(circle_id,user_id,parent_id,body) values($1,$2,$3,'Cross-circle')", [privateCircle, alice, root])), /root post in this community/i);
  await assert.rejects(asUser(alice, () => db.query("insert into public.posts(circle_id,user_id,parent_id,body) values($1,$2,$3,'Nested')", [publicCircle, alice, reply])), /root post in this community/i);
  await assert.rejects(asUser(alice, () => db.query("insert into public.posts(circle_id,user_id,parent_id,title,body) values($1,$2,$3,'Reply title','Reply')", [publicCircle, alice, root])), /Replies have no title/i);
  await assert.rejects(asUser(bob, () => db.query("insert into public.posts(circle_id,user_id,parent_id,body) values($1,$2,$3,'Outsider')", [publicCircle, bob, root])), /root post in this community|row-level security/i);
});

test('only an author can edit post content and post identity cannot move', async () => {
  await asUser(alice, async () => {
    const { rows: [post] } = await db.query("insert into public.posts(circle_id,user_id,title,body) values($1,$2,'First title','Body') returning id", [publicCircle, alice]);
    await db.query("update public.posts set title='Revised title',body='More context',kind='question' where id=$1", [post.id]);
    assert.equal((await db.query('select title from public.posts where id=$1', [post.id])).rows[0].title, 'Revised title');
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [bob]);
    await db.query('select public.join_circle($1)', [publicCircle]);
    assert.equal((await db.query("update public.posts set title='Spoofed' where id=$1 returning id", [post.id])).rows.length, 0);
  });
  await assert.rejects(asUser(alice, async () => {
    const { rows: [post] } = await db.query("insert into public.posts(circle_id,user_id,body) values($1,$2,'Body') returning id", [publicCircle, alice]);
    await db.query('update public.posts set circle_id=$1 where id=$2', [privateCircle, post.id]);
  }), /identity and thread cannot be changed/i);
});

test('bookmarks are private, idempotent and limited to member-readable root posts', async () => {
  await asUser(alice, async () => {
    const { rows: [post] } = await db.query("insert into public.posts(circle_id,user_id,title,body) values($1,$2,'Private bookmark','Body') returning id", [publicCircle, alice]);
    for (let i=0;i<2;i++) await db.query('insert into public.post_bookmarks(post_id,user_id) values($1,$2) on conflict do nothing', [post.id, alice]);
    assert.equal((await db.query('select post_id from public.post_bookmarks')).rows.length, 1);
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [bob]);
    await db.query('select public.join_circle($1)', [publicCircle]);
    assert.equal((await db.query('select post_id from public.post_bookmarks')).rows.length, 0);
    assert.equal((await db.query('delete from public.post_bookmarks returning post_id')).rows.length, 0);
    await db.query('insert into public.post_bookmarks(post_id,user_id) values($1,$2)', [post.id, bob]);
    await db.query('select public.leave_circle($1)', [publicCircle]);
    assert.equal((await db.query('select post_id from public.post_bookmarks')).rows.length, 0);
    await db.query('delete from public.post_bookmarks where user_id=$1', [bob]);
  });
  const root = (await db.query('select id from public.posts where parent_id is null limit 1')).rows[0].id;
  await assert.rejects(asUser(bob, () => db.query('insert into public.post_bookmarks(post_id,user_id) values($1,$2)', [root, bob])), /row-level security/i);
  await assert.rejects(asUser(alice, () => db.query('insert into public.post_bookmarks(post_id,user_id) values($1,$2)', [root, bob])), /row-level security/i);
  await assert.rejects(asUser(alice, async () => {
    const { rows: [reply] } = await db.query("insert into public.posts(circle_id,user_id,parent_id,body) values($1,$2,$3,'Reply') returning id", [publicCircle, alice, root]);
    await db.query('insert into public.post_bookmarks(post_id,user_id) values($1,$2)', [reply.id, alice]);
  }), /row-level security/i);
});


const noteResource = '24000000-0000-4000-8000-000000000001';
test('resources remain members-only and authored edits cannot move identity or type', async () => {
  await asUser(alice, async () => {
    await db.query(`insert into public.resources(id,circle_id,user_id,title,kind,content,description) values ($1,$2,$3,'Study notes','note','## Practice','Useful notes')`,[noteResource,privateCircle,alice]);
    await db.query(`update public.resources set title='Revised notes',content='## Revised practice' where id=$1`,[noteResource]);
    assert.equal((await db.query('select title from public.resources where id=$1',[noteResource])).rows[0].title,'Revised notes');
  });
  await db.query(`insert into public.resources(id,circle_id,user_id,title,kind,content) values ($1,$2,$3,'Study notes','note','Practice')`,[noteResource,privateCircle,alice]);
  await asUser(bob, async () => { assert.equal((await db.query('select * from public.resources')).rows.length,0); });
  await db.query('insert into public.circle_members(circle_id,user_id) values ($1,$2)',[privateCircle,bob]);
  await asUser(bob, async () => {
    assert.equal((await db.query('select * from public.resources where id=$1',[noteResource])).rows.length,1);
    assert.equal((await db.query("update public.resources set title='Impersonated' where id=$1 returning id",[noteResource])).rows.length,0);
  });
  for (const [column,value] of [['circle_id',publicCircle],['user_id',bob],['id','24000000-0000-4000-8000-000000000009'],['kind','link'],['created_at','2020-01-01']]) {
    await assert.rejects(asUser(alice,()=>db.query(`update public.resources set ${column}=$1 where id=$2`,[value,noteResource])),/identity|type/);
  }
});
test('resource bookmarks are private, idempotent and require readable membership', async () => {
  await asUser(alice, async () => {
    await db.query('insert into public.resource_bookmarks(resource_id,user_id) values ($1,$2) on conflict do nothing',[noteResource,alice]);
    await db.query('insert into public.resource_bookmarks(resource_id,user_id) values ($1,$2) on conflict do nothing',[noteResource,alice]);
    assert.equal((await db.query('select * from public.resource_bookmarks')).rows.length,1);
    await assert.rejects(db.query('insert into public.resource_bookmarks(resource_id,user_id) values ($1,$2)',[noteResource,bob]),/row-level security/);
  });
  await db.query('insert into public.resource_bookmarks(resource_id,user_id) values ($1,$2)',[noteResource,alice]);
  await asUser(bob, async () => {
    assert.equal((await db.query('select * from public.resource_bookmarks')).rows.length,0);
    assert.equal((await db.query('delete from public.resource_bookmarks where user_id=$1 returning resource_id',[alice])).rows.length,0);
    await db.query('insert into public.resource_bookmarks(resource_id,user_id) values ($1,$2)',[noteResource,bob]);
  });
  await db.query('delete from public.circle_members where circle_id=$1 and user_id=$2',[privateCircle,bob]);
  await assert.rejects(asUser(bob,()=>db.query('insert into public.resource_bookmarks(resource_id,user_id) values ($1,$2)',[noteResource,bob])),/row-level security/);
});
test('file resources require an existing upload bound to the resource and owner; metadata limits are enforced', async () => {
  const id='27000000-0000-4000-8000-000000000001',path=`${publicCircle}/${alice}/${id}/checklist.pdf`;
  const insert=(content,size=100,type='application/pdf')=>db.query(`insert into public.resources(id,circle_id,user_id,title,kind,content,file_name,file_type,file_size) values ($1,$2,$3,'Checklist','file',$4,'checklist.pdf',$5,$6)`,[id,publicCircle,alice,content,type,size]);
  await assert.rejects(asUser(alice,()=>insert(path)),/not been uploaded/);
  await assert.rejects(asUser(alice,()=>insert(`${publicCircle}/${alice}/lesson.pdf`)),/uploaded file/);
  await db.query("insert into storage.objects(bucket_id,name) values ('circle-resources',$1)",[path]);
  await asUser(alice,async()=>{await insert(path);assert.equal((await db.query('select file_size from public.resources where id=$1',[id])).rows[0].file_size,100);});
  await assert.rejects(asUser(alice,()=>insert(path,20971521)),/check constraint/);
  await assert.rejects(asUser(alice,()=>insert(path,100,'text/html')),/check constraint/);
  await assert.rejects(asUser(bob,()=>insert(path)),/uploaded file|not been uploaded|row-level security/);
});

test('group planning is private, author bound and does not complete personal study',async()=>{
 await asUser(alice,async()=>{
  const before=await db.query('select actual_minutes,completed_units from public.study_sessions where id=$1',[session]);
  const group=await db.query(`insert into public.group_sessions(circle_id,user_id,title,focus,scheduled_at,planned_minutes,timezone) values($1,$2,'Practice together','Beginner exercises',now()+interval '2 days',45,'Africa/Mogadishu') returning id`,[privateCircle,alice]);
  const attendance=await db.query('select user_id from public.group_attendees where session_id=$1',[group.rows[0].id]);assert.deepEqual(attendance.rows,[{user_id:alice}]);
  const after=await db.query('select actual_minutes,completed_units from public.study_sessions where id=$1',[session]);assert.deepEqual(before.rows,after.rows);
 });
 await asUser(bob,async()=>{assert.equal((await db.query('select * from public.group_sessions where circle_id=$1',[privateCircle])).rows.length,0);});
 await assert.rejects(asUser(bob,()=>db.query(`insert into public.group_sessions(circle_id,user_id,title,focus,scheduled_at,planned_minutes,timezone) values($1,$2,'Practice together','Exercises',now()+interval '2 days',45,'UTC')`,[privateCircle,bob])),/row-level security/);
});
test('group plans reject mismatched resources, past starts and invalid timezones',async()=>{
 const resource='24000000-0000-4000-8000-000000000090';await db.query(`insert into public.resources(id,circle_id,user_id,title,kind,content) values($1,$2,$3,'Private notes','note','Private')`,[resource,privateCircle,alice]);
 await assert.rejects(asUser(alice,()=>db.query(`insert into public.shared_milestones(circle_id,user_id,title,resource_id) values($1,$2,'Build project',$3)`,[publicCircle,alice,resource])),/resource from this community/);
 await assert.rejects(asUser(alice,()=>db.query(`insert into public.group_sessions(circle_id,user_id,title,focus,scheduled_at,planned_minutes,timezone) values($1,$2,'Practice together','Exercises',now()-interval '1 day',45,'UTC')`,[publicCircle,alice])),/future session/);
 await assert.rejects(asUser(alice,()=>db.query(`insert into public.group_sessions(circle_id,user_id,title,focus,scheduled_at,planned_minutes,timezone) values($1,$2,'Practice together','Exercises',now()+interval '1 day',45,'Invalid/Zone')`,[publicCircle,alice])),/valid timezone/);
});
test('attendees can only RSVP themselves and members cannot edit the organizer session',async()=>{
 const gid='30000000-0000-4000-8000-000000000090';await db.query(`insert into public.group_sessions(id,circle_id,user_id,title,focus,scheduled_at,planned_minutes,timezone) values($1,$2,$3,'Practice together','Exercises',now()+interval '2 days',45,'UTC')`,[gid,publicCircle,alice]);
 await db.query('insert into public.circle_members(circle_id,user_id) values($1,$2) on conflict do nothing',[publicCircle,bob]);
 await asUser(bob,async()=>{await db.query('insert into public.group_attendees(session_id,user_id) values($1,$2) on conflict do nothing',[gid,bob]);await db.query('insert into public.group_attendees(session_id,user_id) values($1,$2) on conflict do nothing',[gid,bob]);assert.equal((await db.query('select * from public.group_attendees where session_id=$1',[gid])).rows.length,2);assert.equal((await db.query("update public.group_sessions set title='Forged edit' where id=$1 returning id",[gid])).rows.length,0);await db.query('delete from public.group_attendees where session_id=$1 and user_id=$2',[gid,bob]);});
 await asUser(alice,async()=>{assert.equal((await db.query('delete from public.group_attendees where session_id=$1 returning *',[gid])).rows.length,0);});
 await assert.rejects(asUser(alice,()=>db.query('update public.group_sessions set circle_id=$1 where id=$2',[privateCircle,gid])),/identity and author/);
});
test('member directory exposes only the chosen name and joined date within joined circles',async()=>{
 await asUser(bob,async()=>{const result=await db.query('select * from public.community_member_directory()');assert.ok(result.rows.every(r=>r.circle_id!==privateCircle));assert.ok(result.rows.some(r=>r.circle_id===publicCircle&&r.user_id===alice));assert.deepEqual(Object.keys(result.rows[0]).sort(),['circle_id','display_name','joined_at','user_id']);assert.equal((await db.query('select id from public.profiles where id=$1',[alice])).rows.length,0);});
 await asUser(alice,async()=>{assert.ok((await db.query('select * from public.community_member_directory()')).rows.some(r=>r.circle_id===privateCircle));});
});

test('learner profiles expose saved community details while personal profile columns stay private',async()=>{
 await db.query("update public.profiles set display_name='Amina Hassan Ali',bio='Learning Python with others',interests=array['technology'] where id=$1",[alice]);
 await asUser(bob,async()=>{
  const result=await db.query('select * from public.learner_public_profile($1)',[alice]);
  assert.deepEqual(Object.keys(result.rows[0]).sort(),['bio','display_name','id','interests']);
  assert.equal(result.rows[0].bio,'Learning Python with others');assert.deepEqual(result.rows[0].interests,['technology']);
  assert.equal((await db.query('select * from public.profiles where id=$1',[alice])).rows.length,0);
  assert.equal((await db.query('select * from public.learner_public_profile($1)',['99999999-9999-4999-8999-999999999999'])).rows.length,0);
 });
 await assert.rejects(db.exec(`begin;set local role anon;select * from public.learner_public_profile('${alice}');`),/permission denied/);
 await db.exec('rollback');
});

test('profile edits save new fields for the owner without changing another user or setup progress',async()=>{
 await asUser(alice,async()=>{
  const result=await db.query("update public.profiles set bio='Practising Python',interests=array['Computer Science'],preferred_study_days=array[1,3]::smallint[],preferred_study_time='18:30',notification_preferences='{\"planned\":{\"in_app\":true,\"email\":false}}'::jsonb where id=$1 returning bio,interests,preferred_study_days",[alice]);
  assert.equal(result.rows[0].bio,'Practising Python');assert.deepEqual(result.rows[0].preferred_study_days,[1,3]);
  assert.equal((await db.query("update public.profiles set bio='Wrong account' where id=$1 returning id",[bob])).rows.length,0);
 });
 await assert.rejects(asUser(alice,()=>db.query('update public.profiles set onboarding_step=4 where id=$1',[alice])),/permission denied/);
});


test('one-call onboarding skip preserves saved choices and isolates accounts', async () => {
  const beforeBob = (await db.query('select onboarding_step from public.profiles where id=$1', [bob])).rows[0];
  await asUser(alice, async () => {
    await db.query('select public.save_onboarding(1,$1)', [{ interests: ['technology'] }]);
    const before = (await db.query('select interests,learning_goal,daily_goal_minutes from public.profiles')).rows[0];
    assert.equal((await db.query('select public.skip_onboarding_preferences() as step')).rows[0].step, 3);
    assert.equal((await db.query('select public.skip_onboarding_preferences() as step')).rows[0].step, 3);
    assert.deepEqual((await db.query('select interests,learning_goal,daily_goal_minutes from public.profiles')).rows[0], before);
    await db.query('select public.save_onboarding(4,$1)', [{course:null}]);
    assert.equal((await db.query('select public.skip_onboarding_preferences() as step')).rows[0].step, 4);
  });
  assert.deepEqual((await db.query('select onboarding_step from public.profiles where id=$1', [bob])).rows[0], beforeBob);
});

test('anonymous callers cannot skip onboarding', async () => {
  await db.exec('begin; set local role anon;');
  try { await assert.rejects(db.query('select public.skip_onboarding_preferences()'), /permission denied/); }
  finally { await db.exec('rollback;'); }
});

test('planned reminders are durable, deduplicated, private, and cleared when a plan moves', async () => {
  await db.exec('begin;');
  try {
    const { rows: [plan] } = await db.query(`insert into public.study_sessions(user_id,course_id,topic,scheduled_at,planned_minutes)
      values ($1,$2,'Review lesson','2030-01-07T12:00:00Z',30) returning id`, [alice, courseA]);
    const first = await db.query("select private.enqueue_due_notifications('2030-01-07T11:45:00Z') as count");
    const again = await db.query("select private.enqueue_due_notifications('2030-01-07T11:45:00Z') as count");
    assert.equal(first.rows[0].count, 1);
    assert.equal(again.rows[0].count, 0);
    await db.exec('set local role authenticated;');
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [bob]);
    assert.equal((await db.query('select id from public.notifications')).rows.length, 0);
    await db.exec('savepoint rejected_notification;');
    await assert.rejects(db.query(`insert into public.notifications(user_id,kind,source_key,title,body,href)
      values ($1,'planned','fake','Fake','Fake','/planner')`, [bob]), /permission denied/i);
    await db.exec('rollback to savepoint rejected_notification;');
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [alice]);
    const own = await db.query('select id,read_at from public.notifications');
    assert.equal(own.rows.length, 1);
    await db.query('update public.notifications set read_at=now() where id=$1', [own.rows[0].id]);
    assert.ok((await db.query('select read_at from public.notifications')).rows[0].read_at);
    await db.query('update public.study_sessions set scheduled_at=$1 where id=$2', ['2030-01-08T12:00:00Z', plan.id]);
    assert.equal((await db.query('select id from public.notifications')).rows.length, 0);
  } finally { await db.exec('rollback;'); }
});

test('replies and new group sessions notify only intended members who enabled in-app updates', async () => {
  await db.exec('begin;');
  try {
    await db.query('insert into public.circle_members(circle_id,user_id) values ($1,$2) on conflict do nothing', [publicCircle, bob]);
    const root = (await db.query('select id from public.posts where circle_id=$1 and parent_id is null limit 1', [publicCircle])).rows[0].id;
    await db.query(`insert into public.posts(circle_id,user_id,parent_id,body,kind)
      values ($1,$2,$3,'I can help','discussion')`, [publicCircle, bob, root]);
    assert.equal((await db.query("select count(*)::int as count from public.notifications where user_id=$1 and kind='replies'", [alice])).rows[0].count, 1);
    await db.query("update public.profiles set notification_preferences=jsonb_build_object('replies',jsonb_build_object('in_app',false)) where id=$1", [alice]);
    await db.query(`insert into public.posts(circle_id,user_id,parent_id,body,kind)
      values ($1,$2,$3,'One more thought','discussion')`, [publicCircle, bob, root]);
    assert.equal((await db.query("select count(*)::int as count from public.notifications where user_id=$1 and kind='replies'", [alice])).rows[0].count, 1);
    const group = (await db.query(`insert into public.group_sessions(circle_id,user_id,title,focus,scheduled_at,planned_minutes,timezone)
      values ($1,$2,'Study together','Review','2030-01-07T12:00:00Z',30,'Africa/Mogadishu') returning id`, [publicCircle, alice])).rows[0];
    assert.equal((await db.query("select count(*)::int as count from public.notifications where user_id=$1 and kind='group'", [bob])).rows[0].count, 1);
    await db.query('insert into public.group_attendees(session_id,user_id) values ($1,$2)', [group.id, bob]);
    const due = await db.query("select private.enqueue_due_notifications('2030-01-07T11:45:00Z') as count");
    assert.equal(due.rows[0].count, 2);
    assert.equal((await db.query("select count(*)::int as count from public.notifications where kind='group' and source_key like 'group-soon:%'")).rows[0].count, 2);
  } finally { await db.exec('rollback;'); }
});

test('weekly recap requires opt-in, completed study, and Monday morning in the learner timezone', async () => {
  await db.exec('begin;');
  try {
    await db.query(`insert into public.study_sessions(user_id,course_id,topic,scheduled_at,planned_minutes,completed_at,completed_date,actual_minutes)
      values ($1,$2,'Completed work','2030-01-06T14:00:00Z',30,'2030-01-06T14:30:00Z','2030-01-06',25),
             ($3,$4,'Completed work','2030-01-06T14:00:00Z',30,'2030-01-06T14:30:00Z','2030-01-06',20)`, [alice, courseA, bob, courseB]);
    await db.query(`update public.profiles set notification_preferences='{"weekly":{"in_app":true,"email":false}}'::jsonb where id=$1`, [alice]);
    assert.equal((await db.query("select private.enqueue_due_notifications('2030-01-07T05:59:00Z') as count")).rows[0].count, 0);
    assert.equal((await db.query("select private.enqueue_due_notifications('2030-01-07T06:00:00Z') as count")).rows[0].count, 1);
    assert.equal((await db.query("select private.enqueue_due_notifications('2030-01-07T06:00:00Z') as count")).rows[0].count, 0);
    const rows = (await db.query("select user_id,body from public.notifications where kind='weekly'")).rows;
    assert.deepEqual(rows, [{ user_id: alice, body: '25 minutes across 1 study session last week.' }]);
  } finally { await db.exec('rollback;'); }
});

const connectionA = 'f1111111-1111-4111-8111-111111111111';
async function withConnector(fn) {
  await db.exec('begin;');
  try {
    await db.query(`insert into public.learning_connections(id,user_id,provider,external_account_id,status,module_completion_enabled)
      values ($1,$2,'coursera','isolated-learner','connected',true)`, [connectionA, alice]);
    await db.exec('set local role service_role;');
    await fn();
  } finally { await db.exec('rollback;'); }
}
async function recordModule(options = {}) {
  const input = { connection:connectionA, course:courseA, externalCourse:'provider-course', module:'module-1', title:'Research fundamentals', completed:'2026-10-01T12:00:00Z', ...options };
  return (await db.query('select public.record_provider_module($1,$2,$3,$4,$5,$6) as id',
    [input.connection,input.course,input.externalCourse,input.module,input.title,input.completed])).rows[0].id;
}

test('provider completion awards 5 XP once, including whitespace retries', async () => {
  await withConnector(async () => {
    const first = await recordModule();
    assert.equal(await recordModule({ module:' module-1 ' }), first);
    const result = await db.query('select count(*)::int as count, sum(points)::int as xp from public.learning_xp_events');
    assert.deepEqual(result.rows, [{ count:1, xp:5 }]);
    assert.equal((await db.query('select last_synced_at is not null as synced from public.learning_connections')).rows[0].synced, true);
    await recordModule({ module:'module-2',title:'A different identified module' });
    assert.equal((await db.query('select sum(points)::int as xp from public.learning_xp_events')).rows[0].xp, 10);
  });
});

test('only a trusted connector can claim verified modules or write the XP ledger', async () => {
  for (const role of ['anon','authenticated']) {
    await db.exec(`begin; set local role ${role};`);
    try { await assert.rejects(() => recordModule(), /permission denied/); } finally { await db.exec('rollback;'); }
  }
  await asUser(alice, async () => {
    await assert.rejects(() => db.query(`insert into public.learning_connections(user_id,provider,external_account_id)
      values ($1,'coursera','forged')`, [alice]), /permission denied/);
  });
  await asUser(alice, async () => {
    await assert.rejects(() => db.query(`insert into public.learning_xp_events(user_id,completion_id,kind,points)
      values ($1,$2,'module_completed',5)`, [alice,connectionA]), /permission denied/);
  });
});

test('provider module evidence and ledger are private to their owner', async () => {
  await withConnector(async () => {
    await recordModule();
    await db.exec('set local role authenticated;');
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [bob]);
    for (const table of ['learning_connections','provider_module_completions','learning_xp_events'])
      assert.equal((await db.query(`select * from public.${table}`)).rows.length, 0);
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [alice]);
    for (const table of ['learning_connections','provider_module_completions','learning_xp_events'])
      assert.equal((await db.query(`select * from public.${table}`)).rows.length, 1);
  });
});

test('connector rejects cross-account courses, missing module IDs and future timestamps', async () => {
  for (const input of [{course:courseB},{module:''},{module:null},{completed:'2099-01-01T00:00:00Z'}]) {
    await withConnector(async () => { await assert.rejects(() => recordModule(input)); });
  }
  for (const setting of ["status='disconnected'", "status='paused'", 'module_completion_enabled=false']) {
    await withConnector(async () => {
      await db.query(`update public.learning_connections set ${setting} where id=$1`, [connectionA]);
      await assert.rejects(() => recordModule(), /approved module-capable/);
    });
  }
});

test('retractions reverse 5 XP once and cannot be replayed for another award', async () => {
  await withConnector(async () => {
    const id = await recordModule();
    await db.query('select public.retract_provider_module($1,$2)', [id,'Provider corrected completion']);
    await db.query('select public.retract_provider_module($1,$2)', [id,'Retry of same correction']);
    assert.deepEqual((await db.query('select count(*)::int as count, sum(points)::int as xp from public.learning_xp_events')).rows, [{count:2,xp:0}]);
    await assert.rejects(() => recordModule(), /retracted/);
  });
});

test('removing a local course retains module identity and prevents re-awarding on re-import', async () => {
  await withConnector(async () => {
    const id = await recordModule();
    await db.exec('reset role;');
    await db.query('delete from public.courses where id=$1',[courseA]);
    assert.equal((await db.query('select course_id from public.provider_module_completions where id=$1',[id])).rows[0].course_id,null);
    await db.query(`insert into public.courses(id,user_id,title,platform,url,total_units) values ($1,$2,'Re-added','Coursera','https://coursera.org/learn/example',2)`, [courseA,alice]);
    await db.exec('set local role service_role;');
    assert.equal(await recordModule(),id);
    assert.equal((await db.query('select count(*)::int as count from public.learning_xp_events')).rows[0].count,1);
  });
});

test('owner can stop future ingestion without clearing prior evidence or granting reconnection rights', async () => {
  await withConnector(async () => {
    await recordModule();
    await db.exec('set local role authenticated;');
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [alice]);
    await db.query('select public.disconnect_learning_connection($1)', [connectionA]);
    assert.deepEqual((await db.query('select status,module_completion_enabled from public.learning_connections')).rows,[{status:'disconnected',module_completion_enabled:false}]);
    assert.equal((await db.query('select count(*)::int as count from public.learning_xp_events')).rows[0].count,1);
    await db.exec('set local role service_role;');
    await assert.rejects(() => recordModule({module:'module-after-disconnect'}), /approved module-capable/);
  });
  await withConnector(async () => {
    await db.exec('set local role authenticated;');
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [bob]);
    await assert.rejects(() => db.query('select public.disconnect_learning_connection($1)',[connectionA]),/unavailable/);
  });
});

test('connector privileges preserve source identity and append-only XP even with Supabase defaults', async () => {
  assert.equal((await db.query("select has_table_privilege('service_role','public.learning_xp_events','UPDATE') as allowed")).rows[0].allowed,false);
  assert.equal((await db.query("select has_table_privilege('service_role','public.learning_xp_events','DELETE') as allowed")).rows[0].allowed,false);
  assert.equal((await db.query("select has_column_privilege('service_role','public.learning_connections','external_account_id','UPDATE') as allowed")).rows[0].allowed,false);
  assert.equal((await db.query("select has_column_privilege('service_role','public.provider_module_completions','external_module_id','UPDATE') as allowed")).rows[0].allowed,false);
  await withConnector(async () => {
    await recordModule();
    await assert.rejects(() => db.query('update public.learning_xp_events set points=5'),/permission denied/);
  });
});

async function rankingFixture(fn) {
 await db.exec('begin;');
 try {
  await db.exec("update private.ranking_rules set started_at='2000-01-01';");
  await db.query("update public.profiles set daily_goal_minutes=30,timezone='UTC',preferred_study_days='{}' where id in ($1,$2)",[alice,bob]);
  await db.query("update public.courses set total_units=1000,field='Computer Science' where id in ($1,$2)",[courseA,courseB]);
  await db.query("update public.circles set topic='Computer Science' where id in ($1,$2)",[publicCircle,privateCircle]);
  await fn();
 } finally { await db.exec('rollback;'); }
}
async function savedStudy(user=alice, course=courseA, minutes=30, daysAgo=0) {
 return (await db.query(`insert into public.study_sessions(user_id,course_id,topic,scheduled_at,planned_minutes,completed_at,completed_date,actual_minutes,completed_units)
 values ($1,$2,'Actual study',clock_timestamp()-make_interval(days=>$4),$3,clock_timestamp()-make_interval(days=>$4),(now()-make_interval(days=>$4))::date,$3,0) returning id`,[user,course,minutes,daysAgo])).rows[0].id;
}
async function summaryFor(user) {
 await db.exec('set local role authenticated;');
 await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user]);
 const result=(await db.query('select public.ranking_personal_summary() as data')).rows[0].data;
 await db.exec('reset role;');return result;
}

test('daily target is reached across sessions once; units and later goal edits cannot invent XP',async()=>{
 await rankingFixture(async()=>{
  await savedStudy(alice,courseA,10);assert.equal((await summaryFor(alice)).total,0);
  await db.query('update public.profiles set daily_goal_minutes=15 where id=$1',[alice]);
  await savedStudy(alice,courseA,5);assert.equal((await summaryFor(alice)).total,0);
  const crossing=await savedStudy(alice,courseA,15);
  assert.equal((await summaryFor(alice)).total,5);assert.equal((await summaryFor(alice)).session_xp[crossing],5);
  await savedStudy(alice,courseA,100);assert.equal((await summaryFor(alice)).total,5);
  assert.equal((await db.query('select target_minutes from public.ranking_days where user_id=$1',[alice])).rows[0].target_minutes,30);
  assert.equal((await summaryFor(alice)).modules,0);
 });
});
test('fifth consecutive actual study day earns 15 once; a rest day cannot replace learning',async()=>{
 await rankingFixture(async()=>{
  for(const daysAgo of [5,4,3,2])await savedStudy(alice,courseA,1,daysAgo);
  assert.equal((await summaryFor(alice)).streak_bonus,0);
  await savedStudy(alice,courseA,1,1);assert.equal((await summaryFor(alice)).streak_bonus,15);
  await savedStudy(alice,courseA,1,0);assert.equal((await summaryFor(alice)).streak_bonus,15);
  assert.equal((await db.query("select count(*)::int n from public.ranking_awards where user_id=$1 and kind='first_five_days'",[alice])).rows[0].n,1);
 });
 await rankingFixture(async()=>{
  for(const daysAgo of [5,4,2,1])await savedStudy(alice,courseA,1,daysAgo);
  await db.query("insert into public.rest_days(user_id,date,week_start) values($1,(now()-interval '3 days')::date,date_trunc('week',now()-interval '3 days')::date)",[alice]);
  await savedStudy(alice,courseA,1,0);assert.equal((await summaryFor(alice)).streak_bonus,0);
 });
});
test('study-day and timezone snapshots survive preference edits; off-schedule learning remains saved',async()=>{
 await rankingFixture(async()=>{
  await db.query("update public.profiles set preferred_study_days=array[((extract(isodow from now())::int)%7)] where id=$1",[alice]);
  await savedStudy();assert.equal((await summaryFor(alice)).total,0);
  await db.query("update public.profiles set preferred_study_days='{}',timezone='Pacific/Auckland' where id=$1",[alice]);
  await savedStudy();assert.equal((await summaryFor(alice)).total,0);
  assert.equal((await summaryFor(alice)).timezone,'UTC');
  assert.equal((await db.query('select count(*)::int n from public.study_sessions where user_id=$1 and completed_at is not null',[alice])).rows[0].n,2);
 });
});
test('a peer helpful mark earns 8 once; self/outsider marks fail; unmark and deletion correct XP',async()=>{
 await rankingFixture(async()=>{
  const post=(await db.query("insert into public.posts(circle_id,user_id,title,body,kind) values($1,$2,'Question','How can I practice?','question') returning id",[publicCircle,alice])).rows[0].id;
  await db.query('insert into public.circle_members(circle_id,user_id) values($1,$2) on conflict do nothing',[publicCircle,bob]);
  await db.exec('set local role authenticated;');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[alice]);
  await assert.rejects(()=>db.query('select public.set_contribution_helpful($1,null,true)',[post]),/another group member/);
 });
 await rankingFixture(async()=>{
  const post=(await db.query("insert into public.posts(circle_id,user_id,title,body) values($1,$2,'Advice','Useful explanation') returning id",[publicCircle,alice])).rows[0].id;
  await db.query('insert into public.circle_members(circle_id,user_id) values($1,$2) on conflict do nothing',[publicCircle,bob]);
  async function mark(value){await db.exec('set local role authenticated;');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[bob]);await db.query('select public.set_contribution_helpful($1,null,$2)',[post,value]);await db.exec('reset role;');}
  await mark(true);await mark(true);assert.equal((await summaryFor(alice)).total,8);
  await mark(false);await mark(false);assert.equal((await summaryFor(alice)).total,0);
  await mark(true);assert.equal((await summaryFor(alice)).total,8);
  await db.query('delete from public.posts where id=$1',[post]);assert.equal((await summaryFor(alice)).total,0);
  assert.ok((await db.query('select count(*)::int n from public.ranking_award_history where user_id=$1',[alice])).rows[0].n>=4);
 });
});
test('standings require opt-in, preserve ties, filter source fields and keep private groups private',async()=>{
 await rankingFixture(async()=>{
  await savedStudy(alice,courseA,30);await savedStudy(bob,courseB,30);
  await db.exec('set local role authenticated;');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[alice]);
  let board=(await db.query("select public.ranking_standings('today') as data")).rows[0].data;
  assert.equal(board.rows.length,0);assert.equal(board.me.xp,5);
  await db.query('select public.set_ranking_participation(true)');await db.exec('reset role;');
  await db.exec('set local role authenticated;');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[bob]);await db.query('select public.set_ranking_participation(true)');
  board=(await db.query("select public.ranking_standings('today','Computer Science') as data")).rows[0].data;
  assert.deepEqual(board.rows.map(row=>row.rank),[1,1]);assert.equal(board.rows.length,2);
  assert.equal('email' in board.rows[0],false);assert.deepEqual(Object.keys(board.rows[0]).sort(),['display_name','id','rank','xp']);
  assert.equal((await db.query("select public.ranking_standings('all-time','Business') as data")).rows[0].data.rows.length,0);
  await assert.rejects(()=>db.query("select public.ranking_standings('week',null,$1)",[privateCircle]),/Join this study group/);
 });
});
test('new scoring excludes historical sessions and direct client XP writes',async()=>{
 await rankingFixture(async()=>{
  await db.exec("update private.ranking_rules set started_at=now()-interval '1 hour';");
  await savedStudy(alice,courseA,30,2);const result=await summaryFor(alice);assert.equal(result.total,0);assert.equal(result.legacy_xp,10);
  await db.exec('set local role authenticated;');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[alice]);
  await assert.rejects(()=>db.query("insert into public.ranking_awards(user_id,kind,source_key,credited_date,points,eligible) values($1,'daily_target','forged',current_date,5,true)",[alice]),/permission denied/);
 });
});

test('verified module bridge gives 5 once and reverses it without awarding time or manual-unit XP',async()=>{
 await rankingFixture(async()=>{
  await db.query("insert into public.learning_connections(id,user_id,provider,external_account_id,status,module_completion_enabled) values($1,$2,'coursera','ranking-test','connected',true)",[connectionA,alice]);
  await db.exec('set local role service_role;');
  const input={completed:new Date(Date.now()-60000).toISOString()};const moduleEvidence=await recordModule(input);assert.equal(await recordModule(input),moduleEvidence);await db.exec('reset role;');
  assert.equal((await summaryFor(alice)).total,5);assert.equal((await summaryFor(alice)).modules,5);assert.equal((await summaryFor(alice)).daily_target,0);
  await db.exec('set local role service_role;');await db.query('select public.retract_provider_module($1,$2)',[moduleEvidence,'Provider correction']);await db.exec('reset role;');
  assert.equal((await summaryFor(alice)).total,0);
 });
});
test('period totals do not pull a prior month or prior week into current standings',async()=>{
 await rankingFixture(async()=>{
  await savedStudy(alice,courseA,30,0);await savedStudy(alice,courseA,30,40);
  const {rows:[dates]}=await db.query("select extract(isodow from now())::int dow,extract(day from now())::int dom");
  await savedStudy(alice,courseA,30,dates.dow); // Last Sunday, always outside this week.
  await db.exec('set local role authenticated;');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[alice]);
  assert.equal((await db.query("select public.ranking_standings('today') as data")).rows[0].data.me.xp,5);
  assert.equal((await db.query("select public.ranking_standings('week') as data")).rows[0].data.me.xp,5);
  assert.equal((await db.query("select public.ranking_standings('month') as data")).rows[0].data.me.xp,dates.dow<dates.dom?10:5);
  assert.equal((await db.query("select public.ranking_standings('all-time') as data")).rows[0].data.me.xp,15);
 });
});
