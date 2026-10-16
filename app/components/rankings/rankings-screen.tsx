'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter,useSearchParams } from 'next/navigation';
import { useEffect,useState,useTransition } from 'react';
import { Dashboard } from '@/components/dashboard/dashboard';
import { CommunityProvider,useCommunity } from '@/components/community/provider';
import { useLearning } from '@/components/learning/provider';
import { Dialog,DialogContent,DialogDescription,DialogTitle } from '@/components/ui/dialog';
import { fields,type CommunityData } from '@/lib/community/model';
import { learningXP,emptyStandings,standingsSchema,type Standings } from '@/lib/rankings/model';

type View='week'|'all-time'|'circles'|'circles-all-time';
type Period='today'|'week'|'month'|'all-time';
const periods:Period[]=['today','week','month','all-time'];
function RankingsContent({view}:{view:View}){
 const {data,owner}=useCommunity(),{path,data:learning,preview}=useLearning();
 const summary=learningXP(learning),router=useRouter(),params=useSearchParams();
 const [rulesOpen,setRulesOpen]=useState(false),[pending,startTransition]=useTransition();
 const [board,setBoard]=useState<Standings>(emptyStandings),[loading,setLoading]=useState(!preview),[error,setError]=useState(''),[reload,setReload]=useState(0),[saving,setSaving]=useState(false),[optedIn,setOptedIn]=useState(summary.opted_in);
 const [now]=useState(()=>new Date());
 const circleScope=view.startsWith('circles'),period=periods.includes(params.get('period') as Period)?params.get('period') as Period:view.endsWith('all-time')?'all-time':'week';
 const field=fields.find(item=>item===params.get('field'))??'all';
 const circles=data.circles.filter(c=>data.members.some(m=>m.circle_id===c.id&&m.user_id===owner)&&(field==='all'||c.topic===field));
 const circle=circles.find(c=>c.id===params.get('circle'))??circles[0];
 const month=new Intl.DateTimeFormat('en',{month:'long',timeZone:summary.timezone}).format(now);
 const labels:Record<Period,string>={today:'Today',week:'This week',month,'all-time':'All time'};
 const offset=Math.max(0,Math.min(100000,Number(params.get('offset'))||0));
 function destination(change:{period?:Period;scope?:'learners'|'circles';field?:string;circle?:string;offset?:number}){
  const next=change.period??period,scope=change.scope??(circleScope?'circles':'learners'),query=new URLSearchParams(params.toString());
  query.set('period',next);query.delete('offset');if(change.offset)query.set('offset',String(change.offset));
  const f=change.field??field;if(f==='all')query.delete('field');else query.set('field',f);
  if(scope==='learners'||change.field!==undefined)query.delete('circle');else if(change.circle)query.set('circle',change.circle);else if(circle)query.set('circle',circle.id);
  return `${path(`/rankings${scope==='circles'?'/circles':''}${next==='all-time'?'/all-time':''}`)}?${query}`;
 }
 function navigate(url:string){startTransition(()=>router.push(url));}
 const circleId=circleScope?circle?.id:null;
 useEffect(()=>{
  if(preview||circleScope&&!circleId)return;
  const abort=new AbortController();
  async function load(){setLoading(true);setError('');try{const query=new URLSearchParams({period,offset:String(offset)});if(field!=='all')query.set('field',field);if(circleId)query.set('circle',circleId);const response=await fetch(`/api/rankings?${query}`,{signal:abort.signal});if(!response.ok)throw new Error('Rankings could not be loaded. Try again.');const result=standingsSchema.parse(await response.json());if(!abort.signal.aborted)setBoard(result);}catch(cause){if(!abort.signal.aborted)setError(cause instanceof Error?cause.message:'Rankings could not be loaded.');}finally{if(!abort.signal.aborted)setLoading(false);}}
  void load();return()=>abort.abort();
 },[preview,circleScope,circleId,period,field,offset,reload]);
 async function participation(){setSaving(true);setError('');try{if(!preview){const response=await fetch('/api/rankings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({enabled:!optedIn})});if(!response.ok)throw new Error('Your ranking choice could not be saved.');}setOptedIn(!optedIn);setReload(n=>n+1);router.refresh();}catch(cause){setError(cause instanceof Error?cause.message:'Try again.');}finally{setSaving(false);}}
 const shown=circleScope&&!circle?emptyStandings:board;
 const personal=preview?{...emptyStandings.me,xp:summary.total,daily_target:summary.daily_target,streak_bonus:summary.streak_bonus}:shown.me;
 const title=circleScope?'Group standings':`${labels[period]} leaderboard`;
 const waiting=!preview&&loading&&(!circleScope||!!circle);
 return <Dashboard section={`Rankings / ${labels[period]}`} variant="community"><main className={`rankings-page ${circleScope?'rankings-circle':'rankings-global'}`}>
  <header className="rankings-hero"><div><h1>Rankings</h1><p>Small steps. Shared progress.</p></div>{!circleScope&&<Image className="rankings-spark" src="/assets/screens/37-rankings/spark-trophy.png" alt="" width={380} height={190} unoptimized/>}</header>
  <div className="rankings-controls" aria-busy={pending||waiting}><nav aria-label="Ranking period" className="rankings-tabs">{periods.map(p=><Link key={p} href={destination({period:p})} onClick={e=>{e.preventDefault();navigate(destination({period:p}));}} aria-current={period===p?'page':undefined} aria-label={p==='month'?`This month (${month})`:labels[p]}>{labels[p]}</Link>)}</nav>
   <div className="rankings-selects"><div><label htmlFor="ranking-scope">Rankings for</label><select id="ranking-scope" disabled={pending} value={circleScope?'circles':'learners'} onChange={e=>navigate(destination({scope:e.target.value as 'learners'|'circles'}))}><option value="learners">Learners</option><option value="circles">By group</option></select></div><div><label htmlFor="ranking-field">Field</label><select id="ranking-field" value={field} disabled={pending} onChange={e=>navigate(destination({field:e.target.value}))}><option value="all">All fields</option>{fields.map(f=><option key={f}>{f}</option>)}</select></div>{circleScope&&<div><label htmlFor="ranking-circle">Study group</label><select id="ranking-circle" value={circle?.id??''} disabled={pending||!circles.length} onChange={e=>navigate(destination({circle:e.target.value}))}><option value="" disabled>{circles.length?'Choose a study group':'No matching joined groups'}</option>{circles.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></div>}</div>
  </div>
  <p className="rankings-filter-summary">{labels[period]}{field!=='all'&&` · ${field}`}{circleScope&&` · ${circle?.name??'Your study groups'}`}</p>
  {circleScope&&<p className="ranking-context-note">Group standings count helpful contributions in this group. Personal study remains in your overall standings.</p>}
  <div className="rankings-grid"><section className="rankings-board" aria-label={title} aria-busy={waiting}>
   <header><h2>{title}</h2><span>{shown.total_rows} learner{shown.total_rows!==1?'s':''}</span></header>
   {error?<div className="rankings-empty"><p role="alert">{error}</p><button className="outline-button" onClick={()=>setReload(n=>n+1)}>Try again</button></div>:waiting?<p className="ranking-context-note" role="status">Loading standings…</p>:shown.rows.length?<><ol className="rankings-list">{shown.rows.map(row=><li className={`ranking-row${row.id===owner?' ranking-current-user':''}`} key={row.id}><span className="ranking-position">{row.rank}</span><Link className="ranking-name" href={path(`/learners/${row.id}`)}>{row.display_name||'Learner'}{row.id===owner?' (You)':''}</Link><strong>{row.xp.toLocaleString()} XP</strong></li>)}</ol><nav className="ranking-pagination" aria-label="Ranking pages"><button disabled={offset===0||pending} onClick={()=>navigate(destination({offset:Math.max(0,offset-25)}))}>Previous</button><span>{offset+1}–{offset+shown.rows.length} of {shown.total_rows}</span><button disabled={offset+25>=shown.total_rows||pending} onClick={()=>navigate(destination({offset:offset+25}))}>Next</button></nav></>:<div className="rankings-empty"><h3>No standings yet</h3><p>{circleScope&&!circle?'You haven’t joined a group in this field. Choose another field or find a study group.':'Learners appear after they join rankings and earn XP in this period. Your learning history stays saved.'}</p></div>}
  </section><aside className="rankings-side"><section className="rankings-progress"><h2>Your {period==='all-time'?'overall progress':period==='month'?'month':period==='today'?'day':'week'}</h2><span className="rankings-you">You</span><strong>{waiting?'…':personal.xp} XP</strong><span className="rankings-status">{personal.rank?`Rank ${personal.rank}`:optedIn?'No position yet':'Private until you join'}</span>
   <dl className="ranking-breakdown"><div><dt>Confirmed modules</dt><dd>{personal.modules} XP</dd></div><div><dt>Daily targets</dt><dd>{personal.daily_target} XP</dd></div><div><dt>Helpful contributions</dt><dd>{personal.contributions} XP</dd></div><div><dt>First 5-day streak</dt><dd>{personal.streak_bonus} XP</dd></div></dl>
   <p>{optedIn?'Your name and XP are visible to other signed-in learners.':'Joining shares your name and XP, including field standings. Course titles, notes and schedules stay private.'}</p><button className={optedIn?'outline-button':'primary-button'} disabled={saving} onClick={()=>void participation()}>{saving?'Saving…':optedIn?'Leave rankings':'Join rankings'}</button>
   <button className="rankings-rules" onClick={()=>setRulesOpen(true)}>How XP is calculated</button>
   <Link className="rankings-rules" href={path(circleScope&&circle?`/community/${circle.id}`:'/dashboard')}>{circleScope&&circle?'Open study group':'Back to learning'}</Link>
  </section></aside></div>
  <p className="ranking-context-note">Ranking timezone: {summary.timezone}. Rules started {new Intl.DateTimeFormat('en',{dateStyle:'medium',timeZone:summary.timezone}).format(new Date(summary.since))}. Earlier study records are kept.</p>
 </main><Dialog open={rulesOpen} onOpenChange={setRulesOpen}><DialogContent className="learning-dialog ranking-rules-dialog"><DialogTitle>How XP is calculated</DialogTitle><DialogDescription>One set of awards across your dashboard, profile and rankings.</DialogDescription><dl className="ranking-breakdown"><div><dt>Confirmed module</dt><dd>5 XP</dd></div><div><dt>Daily target reached</dt><dd>5 XP/day</dd></div><div><dt>Peer-helpful contribution</dt><dd>8 XP/item</dd></div><div><dt>First 5 consecutive study days</dt><dd>15 XP once</dd></div></dl><p>Saved minutes across sessions count toward one daily target. A typed topic or logged unit is not a confirmed module. Module sync requires approved platform access.</p><p>Another group member must mark your question, reply or resource Helpful. Extra marks add no XP; removing all marks or deleting the content removes its award.</p><p>XP counts on your selected study days; if none are selected, every day is eligible. Targets and eligibility are frozen when the day’s first activity is recorded. Learning on other days is still saved.</p><p>The streak bonus needs actual learning on five consecutive calendar days. Rest days earn no XP and do not replace a study day. Day six adds no extra bonus.</p><p>Weekly and monthly totals sum the same daily awards. Equal totals share a rank. Field standings use the course or contribution’s field; group standings use only that group’s contributions.</p>{summary.legacy_xp>0&&<p>Previous rules: {summary.legacy_xp} XP kept for reference, excluded from the new standings. Your original study records are unchanged.</p>}</DialogContent></Dialog></Dashboard>;
}
export function RankingsScreen({view,initial}:{view:View;initial?:CommunityData}){return <CommunityProvider initial={initial}><RankingsContent view={view}/></CommunityProvider>;}
