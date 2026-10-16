"use client";
import { CreateStudyGroup } from "./create-study-group";
import {CommunityMembers,CommunitySettings,CommunityAccess} from "./manage-screen";
import { StudyPlan, GroupSessionForm, GroupSessionDetails, MilestoneForm } from "./study-plan-screen";
import { ResourceLibrary, ResourceForm, ResourceDetails } from "./resource-screen";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CommunityFrame as Frame } from "./frame";
import { CreatePost, PostDetails, postTitle } from "./post-screen";
import { PostContent } from "./post-content";
import { useLearning } from "@/components/learning/provider";
import {
  Icon,
  PrimaryButton,
  ErrorMessage,
} from "@/components/learning/primitives";
import { CommunityProvider, useCommunity } from "./provider";
import { LocalInviteNotice } from "./local-invite-notice";
import {
  fields,
  programLabel,
  type CommunityData,
  type Circle,
} from "@/lib/community/model";
const asset = (screen: string, file: string) =>
  `/assets/screens/${screen}/${file}`;
function Art({ screen }: { screen: string }) {
  return (
    <Image
      src={asset(screen, "sparks-learning-together.png")}
      width={1536}
      height={1024}
      alt=""
      unoptimized
      priority
    />
  );
}
function CommunityIcon({
  name,
  screen = "17-community",
}: {
  name: string;
  screen?: string;
}) {
  return <Icon name={name} screen={screen} />;
}
function Back() {
  const { path } = useLearning();
  return (
    <Link className="community-back" href={path("/community")}>
      <CommunityIcon name="arrow-left" screen="18-create-community" />
      Back to Community
    </Link>
  );
}
function Tags({ circle }: { circle: Circle }) {
  return (
    <div className="community-tags">
      <span>Study group</span>
      <span>{circle.topic}</span>
      <span>
        <CommunityIcon name="award" screen="18-create-community" />
        {programLabel(circle)}
      </span>
    </div>
  );
}
function Discovery() {
  const { path, preview } = useLearning(),
    { data, owner } = useCommunity(),
    query = useSearchParams();
  const initial =
    fields.find((field) => field === query.get("field")) ?? "All fields";
  const [tab, setTab] = useState("discover"),
    [field, setField] = useState<string>(initial),
    [search, setSearch] = useState("");
  const circles = data.circles.filter(
    (c) =>
      (tab === "my"
        ? data.members.some((m) => m.circle_id === c.id && m.user_id === owner)
        : c.visibility === "public") &&
      (field === "All fields" || c.topic === field) &&
      `${c.name} ${c.topic} ${c.description}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <Frame title="Community" kind="discovery">
      <section className="community-discovery-hero">
        <div>
          <h1>Find your study group.</h1>
          <p>Explore study groups in the Stride community. Each group learns a course or certificate together.</p>
        </div>
        <Image src="/assets/screens/17-community/community-learning-together.png" width={1536} height={1024} alt="Spark and two friends learning together with a shared book" unoptimized priority />
      </section>
      <section className="community-start-callout" aria-labelledby="community-start-heading">
        <div className="community-start-copy"><h2 id="community-start-heading">Start your own study group.</h2><p>Create a study group for a course or professional certificate.</p></div>
        <div className="community-start-steps"><span><CommunityIcon name="book-open" />Choose what you’ll study</span><span><CommunityIcon name="users" />Invite your friends</span></div>
        <Link className="primary-button" href={path("/community/new")}><CommunityIcon name="plus" />Create a study group</Link>
      </section>
      <div className="community-discovery-grid">
        <section className="community-discover-main">
          <div
            className="community-tabs"
            role="tablist"
            aria-label="Community discovery"
          >
            <button
              role="tab"
              aria-selected={tab === "discover"}
              onClick={() => setTab("discover")}
            >
              Discover groups
            </button>
            <button
              role="tab"
              aria-selected={tab === "my"}
              onClick={() => setTab("my")}
            >
              My groups
            </button>
          </div>
          <label className="community-search">
            <CommunityIcon name="search" />
            <input
              aria-label="Search study groups or topics"
              placeholder="Search study groups or topics"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="community-filters">
            <select
              aria-label="Filter by field"
              value={field}
              onChange={(e) => setField(e.target.value)}
            >
              <option>All fields</option>
              {fields.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            {["Computer Science", "Data Science"].map((f) => (
              <button
                aria-pressed={field === f}
                key={f}
                onClick={() => setField(field === f ? "All fields" : f)}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="community-discover-heading">
            <h2>
              {tab === "my" ? "Your study groups" : "Discover study groups"}
            </h2>
            <p>
              {tab === "my"
                ? "The groups you’ve joined or created."
                : "Choose a group that matches what you want to learn."}
            </p>
            {preview && tab === "discover" && (
              <span className="community-example-note">
                Example groups · Local preview
              </span>
            )}
          </div>
          <div className="community-circle-list">
            {circles.map((c) => (
              <article className="community-circle-card" key={c.id}>
                <span
                  className={`community-tile ${c.topic === "Data Science" ? "peach" : ""}`}
                >
                  <CommunityIcon
                    name={
                      c.topic === "Computer Science"
                        ? "code-xml"
                        : c.topic === "Data Science"
                          ? "chart-no-axes-column-increasing"
                          : c.topic === "Business"
                            ? "business"
                            : "users"
                    }
                  />
                </span>
                <div>
                  <h3>{c.name}</h3>
                  <p>{c.description || c.program_name}</p>
                  <span className="community-field-tag">{c.topic}</span>
                </div>
                <Link
                  className="outline-button"
                  href={path(`/community/${c.id}`)}
                >
                  View group <CommunityIcon name="arrow-right" />
                </Link>
              </article>
            ))}
            {!circles.length && (
              <section className="circle-panel community-no-results">
                <CommunityIcon name="users" />
                <h2>
                  {tab === "my"
                    ? "You haven’t joined a study group yet."
                    : "No groups found."}
                </h2>
                <p>
                  {tab === "my"
                    ? "Create a study group for your shared learning goal."
                    : "Try another field or search."}
                </p>

              </section>
            )}
          </div>
        </section>

      </div>
      <section className="community-participation" aria-labelledby="community-participation-heading">
        <div><h2 id="community-participation-heading">Bring your curiosity.</h2><p>Somali conversations. Shared learning.</p></div>
        <ul>{[["message-circle", "Ask a question"], ["link", "Share a useful resource"], ["users", "Find a study partner"]].map(([icon, text]) => <li key={icon}><CommunityIcon name={icon} />{text}</li>)}</ul>
      </section>
    </Frame>
  );
}
function InviteFriends({ circle }: { circle: Circle }) {
  const { path, preview } = useLearning(),
    { mutate } = useCommunity();
  const [link, setLink] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function copyLink() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      let current = link;
      if (!current) {
        const result = await mutate({ action: "invite", id: circle.id });
        current = `${window.location.origin}/invite/${result.token}`;
        setLink(current);
      }
      await navigator.clipboard.writeText(current);
      setMessage("Link copied. Invites expire 7 days after creation.");
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Select and copy the link manually.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Frame title="Community / Invite friends" kind="invite">
      <div className="community-invite-grid">
        <section className="community-invite-main">
          <Back />
          <div className="community-page-heading">
            <h1>Bring your friends along.</h1>
            <p>Your study group is ready. Start learning together.</p>
          </div>
          <section className="community-context">
            <span className="community-round-icon">
              <CommunityIcon name="users" screen="19-invite-friends" />
            </span>
            <strong title={circle.name}>{circle.name}</strong>
            <Tags circle={circle} />
          </section>
          <section className="circle-panel community-share">
            <h2>Share an invite link</h2>
            <p>Copy the link and share it with your friends.</p>
            <div>
              <input
                aria-label="Group invitation link"
                readOnly
                value={link}
                placeholder={
                  preview
                    ? "Available when accounts are connected"
                    : "Use Copy link to create an invite"
                }
              />
              <button
                className="outline-button"
                onClick={() => void copyLink()}
                disabled={busy}
              >
                <CommunityIcon name="copy" screen="19-invite-friends" />
                {busy ? "Preparing…" : "Copy link"}
              </button>
            </div>
            {message && <small role="status">{message}</small>}
          </section>
          <section className="circle-panel community-email">
            <h2>Share it your way</h2>
            <p>Copy the link above, then send it in your usual email or chat app. Your friends can sign in and choose Join study group.</p>
            <LocalInviteNotice />
          </section>
          <div className="community-invite-actions">
            <Link
              className="primary-button"
              href={path(`/community/${circle.id}`)}
            >
              Go to study group
              <CommunityIcon name="arrow-right" screen="19-invite-friends" />
            </Link>
            <Link href={path(`/community/${circle.id}`)}>
              I’ll invite friends later
            </Link>
          </div>
        </section>
        <aside className="community-invite-side">
          <section className="community-art-panel">
            <Art screen="19-invite-friends" />
            <h2>
              Better with
              <br />
              curious minds.
            </h2>
            <p>Ask questions, share ideas, and learn side by side.</p>
          </section>
          <section className="community-invite-note">
            <span className="community-round-icon">
              <CommunityIcon name="users" screen="19-invite-friends" />
            </span>
            <div>
              <h2>Invite at your own pace.</h2>
              <p>You can invite more friends from your study group anytime.</p>
            </div>
          </section>
        </aside>
      </div>
    </Frame>
  );
}
function CommunityHome({ circle }: { circle: Circle }) {
  const { path, preview, data: learning } = useLearning();
  const { data, owner, mutate } = useCommunity();
  const router = useRouter();
  const [tab, setTab] = useState("Discussions"), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  const members = data.members.filter(member => member.circle_id === circle.id);
  const joined = members.some(member => member.user_id === owner), owned = circle.owner_id === owner;
  const posts = data.posts.filter(post => post.circle_id === circle.id && !post.parent_id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const resources = data.resources.filter(resource => resource.circle_id === circle.id);
  const sessions = (data.group_sessions ?? []).filter(session => session.circle_id === circle.id && Date.parse(session.scheduled_at) > now).sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  const next = sessions[0];
  async function join() {
    if (busy) return;
    setBusy(true); setError("");
    try { await mutate({ action: "join", id: circle.id }); setTab("Discussions"); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "This group could not be joined."); }
    finally { setBusy(false); }
  }
  function section(value: string) {
    if (joined && value !== "Discussions") router.push(path(`/community/${circle.id}/${value === "Resources" ? "resources" : value === "Members" ? "members" : "study-plan"}`));
    else setTab(value);
  }
  function write(kind: string) { router.push(path(`/community/${circle.id}/posts/new?kind=${kind}`)); }
  return <Frame title={`Community / ${circle.name}`} kind="home circle-workspace">
    <Back />
    <header className="circle-workspace-header">
      <div><h1>{circle.name}</h1><Tags circle={circle} /><p>{circle.description}</p><span className="circle-workspace-members">{members.length} {members.length === 1 ? "member" : "members"} · {circle.visibility === "public" ? "Public group" : "Private group"}</span></div>
      <div className="circle-workspace-actions">{owned ? <><Link className="primary-button" href={path(`/community/${circle.id}/invite`)}>Invite friends</Link><Link className="outline-button" href={path(`/community/${circle.id}/settings`)}>Group settings</Link></> : joined ? <span className="circle-joined"><CommunityIcon name="users" />Joined</span> : <PrimaryButton disabled={busy} onClick={() => void join()}>{busy ? "Joining…" : "Join group"}</PrimaryButton>}</div>
    </header>
    {preview && circle.example && <p className="circle-local-notice">Browser preview: joining, posts, resources and plans are saved here. They are not shared with other people.</p>}
    <nav className="community-tabs" aria-label="Study group sections" role="tablist">{["Discussions", "Resources", "Study plan", "Members"].map(value => <button key={value} role="tab" aria-selected={tab === value} onClick={() => section(value)}>{value}{value === "Members" && ` (${members.length})`}</button>)}</nav>
    <ErrorMessage>{error}</ErrorMessage>
    <div className="circle-workspace-grid">
      <section className="circle-workspace-feed" aria-label={tab}>
        {tab === "Discussions" ? <>
          <section className="circle-post-composer"><div><h2>Start a conversation</h2><p>{joined ? "Ask for help, share what you’ve learned, or invite others to practise." : "Join this group to ask questions and share what you’re learning."}</p></div><div><button className="outline-button" disabled={!joined} onClick={() => write("question")}><CommunityIcon name="message-circle-question-mark" screen="20-community-home" />Question</button><button className="outline-button" disabled={!joined} onClick={() => write("discussion")}><CommunityIcon name="message-circle" screen="20-community-home" />Discussion</button></div></section>
          {posts.length ? <div className="circle-workspace-posts">{posts.map(post => <article key={post.id}><div className="circle-post-meta"><span>{post.user_id === owner ? "You" : members.find(member => member.user_id === post.user_id)?.display_name ?? "Member"} · {post.kind === "question" ? "Question" : "Discussion"}</span><time dateTime={post.created_at}>{new Intl.DateTimeFormat("en", { timeZone: learning.profile.timezone, dateStyle:"medium" }).format(new Date(post.created_at))}</time></div><h2><Link href={path(`/community/${circle.id}/posts/${post.id}`)}>{postTitle(post)}</Link></h2><PostContent body={post.body} /><Link className="circle-post-replies" href={path(`/community/${circle.id}/posts/${post.id}`)}>View post · {data.posts.filter(reply => reply.circle_id === circle.id && reply.parent_id === post.id).length} replies</Link></article>)}</div> : <div className="circle-workspace-empty"><CommunityIcon name="message-circle" /><h2>No discussions yet.</h2><p>{joined ? "Your first question could help someone else get started, too." : "The conversation begins with its members. Join when you’re ready."}</p></div>}
        </> : <section className="circle-workspace-empty"><CommunityIcon name={tab === "Resources" ? "book-open" : tab === "Members" ? "users" : "calendar-days"} /><h2>{tab}</h2><p>Join this group to {tab === "Resources" ? "share links, notes and files with your learning partners." : tab === "Study plan" ? "plan group sessions and shared milestones." : "meet the people learning here."}</p></section>}
      </section>
      <aside className="circle-workspace-side">
        <section><h2>Shared learning goal</h2><h3>{circle.program_name || "Learn together"}</h3><p>{programLabel(circle)} · {circle.topic}</p>{circle.program_url && <a className="text-link" href={circle.program_url} target="_blank" rel="noopener noreferrer">Open program <CommunityIcon name="arrow-right" screen="20-community-home" /></a>}</section>
        <section><div className="circle-side-heading"><h2>Upcoming sessions</h2><span>{sessions.length}</span></div>{next ? <><h3>{next.title}</h3><p>{new Intl.DateTimeFormat("en", { timeZone:learning.profile.timezone, dateStyle:"medium", timeStyle:"short" }).format(new Date(next.scheduled_at))}</p><p>{next.planned_minutes} minutes</p>{joined && <Link className="text-link" href={path(`/community/${circle.id}/sessions/${next.id}`)}>View session</Link>}</> : <p>No group sessions planned yet.</p>}{joined && <Link className="outline-button" href={path(`/community/${circle.id}/sessions/new`)}><CommunityIcon name="calendar-days" />Plan a group session</Link>}</section>
        <section><div className="circle-side-heading"><h2>Shared resources</h2><span>{resources.length}</span></div><p>{resources.length ? `${resources.length} useful ${resources.length === 1 ? "resource" : "resources"} in your group.` : "Keep useful links, notes and files together."}</p>{joined && <Link className="text-link" href={path(`/community/${circle.id}/resources`)}>Open resources</Link>}</section>
      </aside>
    </div>
  </Frame>;
}
function Screens({ screen }: { screen: string[] }) {
  const { data, owner } = useCommunity();
  const query=useSearchParams();
  if (!screen.length) return <Discovery />;
  if (screen[0] === "new") return <CreateStudyGroup />;
  const circle = data.circles.find((c) => c.id === screen[0]);
  if (!circle)
    return (
      <Frame title="Community" kind="missing">
        <Back />
        <h1>Study group unavailable.</h1>
        <p>It may be private or no longer available.</p>
      </Frame>
    );
  const joined=data.members.some(m=>m.circle_id===circle.id&&m.user_id===owner);
  if(screen[1]==='preview')return circle.visibility==='public'?<CommunityHome key={circle.id} circle={circle}/>:<Frame title="Community" kind="missing"><Back/><h1>Study group unavailable.</h1></Frame>;
  if(screen[1]==='members'||screen[1]==='settings'){
    if(!joined||(screen[1]==='settings'&&circle.owner_id!==owner))return <Frame title="Community" kind="missing"><Back/><h1>Study group unavailable.</h1><p>Only members can view this page, and settings are owner-only.</p></Frame>;
    return screen[1]==='members'?<CommunityMembers circle={circle}/>:screen[2]==='access'?<CommunityAccess circle={circle}/>:<CommunitySettings circle={circle}/>;
  }
  if(screen.length===1&&joined&&query.get('tab')==='Members')return <CommunityMembers circle={circle}/>;
  if(screen.length===1&&joined&&query.get('tab')==='Study plan')return <StudyPlan circle={circle}/>;
  if (!joined && circle.visibility === 'private') return <Frame title="Community" kind="missing"><Back/><h1>Study group unavailable.</h1><p>This group is private. Join through an invitation.</p></Frame>;
  if (["study-plan", "sessions", "milestones"].includes(screen[1])) {
    const joined=data.members.some(m=>m.circle_id===circle.id&&m.user_id===owner),session=data.group_sessions?.find(s=>s.id===screen[2]&&s.circle_id===circle.id);
    if (!joined || (screen[1]==="sessions" && screen[2]!=="new" && !session) || (screen[3]==="edit" && session?.user_id!==owner)) return <Frame title="Community / Study plan" kind="missing"><Back/><h1>Study plan unavailable.</h1><p>It may be private or no longer available.</p></Frame>;
    if(screen[1]==="study-plan")return <StudyPlan circle={circle}/>;
    if(screen[1]==="milestones")return <MilestoneForm circle={circle}/>;
    return screen[2]==="new"||screen[3]==="edit"?<GroupSessionForm key={session?.id??"new"} circle={circle} session={session}/>:<GroupSessionDetails key={session!.id} circle={circle} session={session!}/>;
  }
  if (screen[1] === "resources") {
    const joined = data.members.some(m => m.circle_id === circle.id && m.user_id === owner);
    const resource = data.resources.find(r => r.id === screen[2] && r.circle_id === circle.id);
    if (!joined || (screen[2] && screen[2] !== "new" && !resource) || (screen[3] === "edit" && resource?.user_id !== owner)) return <Frame title="Community / Resources" kind="missing"><Back /><h1>Resource unavailable.</h1><p>It may be private or no longer available.</p></Frame>;
    if (!screen[2]) return <ResourceLibrary circle={circle} />;
    return screen[2] === "new" || screen[3] === "edit" ? <ResourceForm key={`${circle.id}:${resource?.id ?? "new"}`} circle={circle} resource={resource} /> : <ResourceDetails key={resource!.id} circle={circle} resource={resource!} />;
  }
  if (screen[1] === "posts") {
    const joined = data.members.some(m => m.circle_id === circle.id && m.user_id === owner);
    const post = data.posts.find(p => p.id === screen[2] && p.circle_id === circle.id && !p.parent_id);
    if (!joined || (screen[2] !== "new" && !post) || (screen[3] === "edit" && post?.user_id !== owner)) return <Frame title="Community / Post details" kind="missing"><Back /><h1>Post unavailable.</h1><p>It may be private or no longer available.</p></Frame>;
    return screen[2] === "new" || screen[3] === "edit" ? <CreatePost key={`${circle.id}:${post?.id ?? "new"}`} circle={circle} post={post} /> : <PostDetails key={post!.id} circle={circle} post={post!} />;
  }
  return screen[1] === "invite" && circle.owner_id === owner ? (
    <InviteFriends circle={circle} />
  ) : (
    <CommunityHome key={circle.id} circle={circle} />
  );
}
export function CommunityScreen({
  screen = [],
  initial,
}: {
  screen?: string[];
  initial?: CommunityData;
}) {
  return (
    <CommunityProvider initial={initial}>
      <Suspense>
        <Screens screen={screen} />
      </Suspense>
    </CommunityProvider>
  );
}
