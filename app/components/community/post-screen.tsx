"use client";
import { HelpfulButton } from "./helpful-button";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon, ErrorMessage, PrimaryButton } from "@/components/learning/primitives";
import { useLearning } from "@/components/learning/provider";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useCommunity } from "./provider";
import { CommunityFrame } from "./frame";
import { PostContent, safePostURL } from "./post-content";
import type { Circle, CommunityPost } from "@/lib/community/model";

function PostIcon({ name, reply = false }: { name: string; reply?: boolean }) { return <Icon name={name} screen={reply ? "22-post-details-replies" : "21-create-post"} />; }
function Avatar() { return <Image src="/assets/screens/22-post-details-replies/ui/avatar-placeholder.svg" width={52} height={52} alt="" unoptimized />; }
function Back({ href, children }: { href: string; children: string }) { return <Link className="community-back" href={href}><PostIcon name="arrow-left" />{children}</Link>; }
export function postTitle(post: CommunityPost) { return post.title || (post.kind === "question" ? "Question" : "Discussion"); }
function PostedTime({ value }: { value: string }) {
  const { data } = useLearning();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const remaining = Date.parse(value) + 5 * 60 * 1000 - Date.now();
    if (remaining <= 0 || remaining > 5 * 60 * 1000) return;
    const timeout = window.setTimeout(() => setNow(Date.now()), remaining + 1);
    return () => window.clearTimeout(timeout);
  }, [value]);
  const recent = now >= Date.parse(value) && now - Date.parse(value) < 5 * 60 * 1000;
  return <time dateTime={value} title={new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: data.profile.timezone }).format(new Date(value))}>{recent ? "Just now" : new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: data.profile.timezone }).format(new Date(value))}</time>;
}

export function TextEditor({ value, onChange, label, placeholder, reply = false, busy = false }: { value: string; onChange: (v: string) => void; label: string; placeholder: string; reply?: boolean; busy?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [linkOpen, setLinkOpen] = useState(false), [linkURL, setLinkURL] = useState(""), [linkText, setLinkText] = useState(""), [error, setError] = useState("");
  const selection = useRef({ start: 0, end: 0 });
  function insert(text: string, start: number, end: number) {
    const next = value.slice(0, start) + text + value.slice(end);
    if (next.length > 4000) { setError("Keep your text within 4,000 characters."); return; }
    onChange(next); setError("");
    requestAnimationFrame(() => { ref.current?.focus(); ref.current?.setSelectionRange(start + text.length, start + text.length); });
  }
  function format(kind: string) {
    const el = ref.current; if (!el) return;
    const start = el.selectionStart, end = el.selectionEnd, text = value.slice(start, end);
    if (kind === "link") { selection.current = { start, end }; setLinkText(text); setLinkURL(""); setLinkOpen(true); return; }
    if (kind === "list") {
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const nextBreak = value.indexOf("\n", end), lineEnd = nextBreak < 0 ? value.length : nextBreak;
      insert(value.slice(lineStart, lineEnd).split("\n").map(line => `- ${line}`).join("\n"), lineStart, lineEnd);
    } else { const marker = kind === "bold" ? "**" : "*"; insert(`${marker}${text}${marker}`, start, end); }
  }
  return <><div className={`community-text-editor ${reply ? "reply-editor" : ""}`}>
    <div role="toolbar" aria-label={`${label} formatting`} className="community-format-toolbar">
      {(reply ? ["bold", "list", "link"] : ["bold", "italic", "list", "link"]).map(kind => <button type="button" key={kind} aria-label={kind === "link" ? "Insert link" : kind === "list" ? "Bullet list" : kind === "bold" ? "Bold" : "Italic"} disabled={busy} onMouseDown={e => e.preventDefault()} onClick={() => format(kind)}><PostIcon name={kind} reply={reply} /></button>)}
    </div>
    <textarea ref={ref} aria-label={label} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} required maxLength={4000} disabled={busy} />
  </div><ErrorMessage>{error}</ErrorMessage>
  <Dialog open={linkOpen} onOpenChange={setLinkOpen}><DialogContent className="learning-dialog community-dialog"><DialogTitle>Add a link</DialogTitle><DialogDescription>Use a link that helps explain your post.</DialogDescription><form onSubmit={e => { e.preventDefault(); e.stopPropagation(); if (!safePostURL(linkURL) || !linkText.trim()) return; insert(`[${linkText.replace(/[\[\]\\]/g, "").trim()}](<${safePostURL(linkURL)}>)`, selection.current.start, selection.current.end); setLinkOpen(false); }}><label className="field">Link text<input value={linkText} onChange={e => setLinkText(e.target.value)} required maxLength={200} /></label><label className="field">Link URL<input type="url" value={linkURL} onChange={e => setLinkURL(e.target.value)} placeholder="https://…" required maxLength={2000} /></label><PrimaryButton disabled={!safePostURL(linkURL) || !linkText.trim()}>Insert link</PrimaryButton></form></DialogContent></Dialog>
  </>;
}

export function CreatePost({ circle, post }: { circle: Circle; post?: CommunityPost }) {
  const { path } = useLearning(), { mutate } = useCommunity(), router = useRouter(), query = useSearchParams();
  const [kind, setKind] = useState<"question" | "discussion">(post?.kind === "discussion" || (!post && query.get("kind") === "discussion") ? "discussion" : "question");
  const [title, setTitle] = useState(post?.title ?? ""), [body, setBody] = useState(post?.body ?? ""), [id] = useState(() => post?.id ?? crypto.randomUUID()), [busy, setBusy] = useState(false), [error, setError] = useState(""), [cancelOpen, setCancelOpen] = useState(false);
  const destination = path(`/community/${circle.id}${post ? `/posts/${post.id}` : ""}`), valid = title.trim().length >= 3 && body.trim().length > 0;
  function cancel() { if (title !== (post?.title ?? "") || body !== (post?.body ?? "") || (post && kind !== post.kind)) setCancelOpen(true); else router.push(destination); }
  async function submit(e: FormEvent) { e.preventDefault(); if (!valid || busy) return; setBusy(true); setError(""); try { await mutate({ action: post ? "edit-post" : "post", id, circle_id: circle.id, title, body, kind }); router.push(path(`/community/${circle.id}/posts/${id}`)); } catch(e) { setError(e instanceof Error ? e.message : "Your post could not be saved."); setBusy(false); } }
  return <CommunityFrame title={`Community / ${post ? "Edit post" : "Create a post"}`} kind="post-create">
    <button className="community-back" onClick={cancel}><PostIcon name="arrow-left" />{post ? "Back to post" : "Back to group"}</button>
    <div className="community-post-create-grid">
      <form className="circle-panel community-post-form" onSubmit={submit}>
        <h1>{post ? "Edit post" : "Create a post"}</h1>
        <p className="community-posting-in">Posting in <strong>{circle.name}</strong></p>
        <fieldset className="community-post-kind"><legend className="sr-only">Post type</legend>{(["question", "discussion"] as const).map(value => <label key={value} className={kind === value ? "selected" : ""}><input type="radio" name="post-kind" value={value} checked={kind === value} onChange={() => setKind(value)} disabled={busy} /><span>{value === "question" ? "Question" : "Discussion"}</span></label>)}</fieldset>
        <label className="community-post-title-field">Title<input value={title} onChange={e => setTitle(e.target.value)} minLength={3} maxLength={160} required placeholder={kind === "question" ? "What would you like help with?" : "What would you like to discuss?"} disabled={busy} /></label>
        <div className="community-post-details-field"><span id="post-details-label">Details</span><TextEditor value={body} onChange={setBody} label="Details" placeholder={kind === "question" ? "Explain your question and what you’ve tried..." : "Share your idea and invite others to discuss..."} busy={busy} /></div>
        <p className="community-post-visibility">Visible to members of this study group.</p>
        <ErrorMessage>{error}</ErrorMessage>
        <div className="community-post-submit"><PrimaryButton disabled={busy || !valid}>{busy ? "Saving…" : post ? "Save changes" : kind === "question" ? "Post question" : "Post discussion"}</PrimaryButton><button type="button" onClick={cancel} disabled={busy}>Cancel</button></div>
      </form>
      <aside className="community-post-create-side"><section className="community-post-tips"><h2>{kind === "question" ? "Make it easy to answer." : "Start a useful discussion."}</h2>{[["clipboard-list", kind === "question" ? "Give your question a clear title." : "Give your discussion a clear title."], ["list", "Add context or an example."], ["lightbulb", kind === "question" ? "Share what you’ve tried." : "Invite others to share their ideas."]].map(([icon, copy]) => <div key={icon}><span className="community-round-icon"><PostIcon name={icon} /></span><p>{copy}</p></div>)}<footer><span className="community-round-icon"><PostIcon name="globe" /></span><p>Write in Somali or English.</p></footer></section><section className="community-drafting-art"><Image src="/assets/screens/21-create-post/spark-question-board.png" width={1536} height={1024} alt="Spark drafts a question with a pencil and note board" unoptimized priority /></section></aside>
    </div>
    <Dialog open={cancelOpen} onOpenChange={setCancelOpen}><DialogContent className="learning-dialog community-dialog"><DialogTitle>Discard these changes?</DialogTitle><DialogDescription>Your {post ? "edits" : "post"} has not been saved.</DialogDescription><PrimaryButton onClick={() => router.push(destination)}>Discard changes</PrimaryButton><button className="outline-button" onClick={() => setCancelOpen(false)}>Keep writing</button></DialogContent></Dialog>
  </CommunityFrame>;
}

export function PostDetails({ circle, post }: { circle: Circle; post: CommunityPost }) {
  const { path } = useLearning(), { data, owner, mutate } = useCommunity();
  const [body, setBody] = useState(""), [replyId, setReplyId] = useState(() => crypto.randomUUID()), [busy, setBusy] = useState(false), [saving, setSaving] = useState(false), [error, setError] = useState(""), [order, setOrder] = useState("oldest"), [menu, setMenu] = useState(false);
  const replies = data.posts.filter(p => p.circle_id === circle.id && p.parent_id === post.id).sort((a,b) => (order === "oldest" ? 1 : -1) * (Date.parse(a.created_at) - Date.parse(b.created_at)) || a.id.localeCompare(b.id)), saved = (data.bookmarks ?? []).some(b => b.user_id === owner && b.post_id === post.id);
  async function bookmark() { if (saving) return; setSaving(true); setError(""); try { await mutate({ action: "bookmark", circle_id: circle.id, post_id: post.id, saved: !saved }); } catch(e) { setError(e instanceof Error ? e.message : "Your bookmark could not be saved."); } finally { setSaving(false); } }
  async function reply(e: FormEvent) { e.preventDefault(); if (busy || !body.trim()) return; setBusy(true); setError(""); try { await mutate({ action: "reply", id: replyId, circle_id: circle.id, parent_id: post.id, body }); setBody(""); setReplyId(crypto.randomUUID()); } catch(e) { setError(e instanceof Error ? e.message : "Your reply could not be posted."); } finally { setBusy(false); } }
  return <CommunityFrame title="Community / Post details" kind="post-details">
    <Back href={path(`/community/${circle.id}`)}>Back to discussions</Back>
    <div className="community-thread-grid"><section className="community-thread-main">
      <article className="circle-panel community-thread-post">
        <span className="community-thread-kind">{post.kind === "question" && <Image src="/assets/screens/21-create-post/ui/radio-selected.svg" width={24} height={24} alt="" unoptimized />}{post.kind === "question" ? "Question" : "Discussion"}</span>
        {post.user_id === owner && <div className="community-post-options"><button aria-label="Post options" aria-expanded={menu} onClick={() => setMenu(!menu)}><PostIcon name="ellipsis" reply /></button>{menu && <div><Link href={path(`/community/${circle.id}/posts/${post.id}/edit`)}>Edit post</Link><button onClick={() => setMenu(false)}>Close</button></div>}</div>}
        <h1>{postTitle(post)}</h1>
        <div className="community-post-author"><Avatar /><div><strong>{post.user_id === owner ? "You" : "Member"}</strong><PostedTime value={post.created_at} /></div></div>
        <PostContent body={post.body} />
        <footer><HelpfulButton postId={post.id} authorId={post.user_id} circleId={circle.id}/><button aria-pressed={saved} onClick={bookmark} disabled={saving}><PostIcon name="bookmark" reply />{saved ? "Saved" : "Save"}</button><span><PostIcon name="message-circle" reply />{replies.length} {replies.length === 1 ? "reply" : "replies"}</span></footer>
      </article>
      <div className="community-replies-heading"><h2>Replies</h2><select aria-label="Reply order" value={order} onChange={e => setOrder(e.target.value)}><option value="oldest">Oldest first</option><option value="newest">Newest first</option></select></div>
      {replies.length ? <div className="community-reply-list">{replies.map(r => <article className="circle-panel" key={r.id}><div className="community-post-author"><Avatar /><div><strong>{r.user_id === owner ? "You" : "Member"}</strong><PostedTime value={r.created_at} /></div></div><PostContent body={r.body} /><footer><HelpfulButton postId={r.id} authorId={r.user_id} circleId={circle.id}/></footer></article>)}</div> : <div className="community-replies-empty"><PostIcon name="message-circle" reply /><strong>No replies yet.</strong><p>Replies from your group will appear here.</p></div>}
      <form className="circle-panel community-reply-form" onSubmit={reply}><div className="community-post-author"><Avatar /><div><strong>You</strong><span>Your reply</span></div></div><TextEditor value={body} onChange={setBody} label="Your reply" placeholder="Add an explanation, example, or question..." reply busy={busy} /><ErrorMessage>{error}</ErrorMessage><PrimaryButton disabled={!body.trim() || busy}>{busy ? "Posting…" : "Post reply"}</PrimaryButton></form>
    </section><aside className="community-thread-side"><section className="community-thread-context"><h2>In this study group</h2><h3>{circle.name}</h3><span>{circle.topic}</span><Link href={path(`/community/${circle.id}`)}>View study group<Icon name="arrow-right" screen="20-community-home" /></Link></section><section className="community-reply-care"><h2>Reply with care</h2><p>Keep replies helpful and focused on the {post.kind === "question" ? "question" : "discussion"}.</p></section></aside></div>
  </CommunityFrame>;
}
