"use client";

import { HelpfulButton } from "./helpful-button";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Icon, ErrorMessage, PrimaryButton } from "@/components/learning/primitives";
import { useLearning } from "@/components/learning/provider";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useCommunity } from "./provider";
import { CommunityFrame } from "./frame";
import { TextEditor } from "./post-screen";
import { PostContent, safePostURL } from "./post-content";
import { checkResourceFile, saveResourceFile, openResourceFile } from "@/lib/community/files";
import type { Circle, CommunityResource } from "@/lib/community/model";

const types = ["link", "note", "file"] as const;
type ResourceKind = typeof types[number];
function ResourceIcon({ name, screen = "25-resources-populated" }: { name: string; screen?: string }) { return <Icon name={name} screen={screen} />; }
const typeLabel = (kind: string) => kind === "link" ? "Link" : kind === "file" ? "File" : "Note";
function Back({ href }: { href: string }) { return <Link className="community-back" href={href}><ResourceIcon name="arrow-left" />Back to resources</Link>; }
function Avatar() { return <Image src="/assets/screens/28-resource-details/ui/avatar-placeholder.svg" alt="" width={54} height={54} unoptimized />; }

export function ResourceLibrary({ circle }: { circle: Circle }) {
  const { path, preview } = useLearning(), { data, owner } = useCommunity();
  const resources = data.resources.filter(r => r.circle_id === circle.id);
  const [search, setSearch] = useState(""), [filter, setFilter] = useState("all"), [order, setOrder] = useState("newest"), [error, setError] = useState(""), [opening, setOpening] = useState<string | null>(null), [menu, setMenu] = useState<string | null>(null);
  const populated = resources.length > 0;
  const visible = resources.filter(r => (filter === "all" || r.kind === filter) && `${r.title} ${r.description ?? ""} ${r.kind === "note" ? r.content : r.file_name ?? ""}`.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b) => (order === "newest" ? -1 : 1) * ((Date.parse(a.created_at ?? "") || 0) - (Date.parse(b.created_at ?? "") || 0)) || a.id.localeCompare(b.id));
  async function viewFile(resource: CommunityResource) { setOpening(resource.id); setError(""); try { await openResourceFile(resource, preview); } catch(e) { setError(e instanceof Error ? e.message : "This file could not be opened."); } finally { setOpening(null); } }
  return <CommunityFrame title="Community / Resources" kind={`resources ${populated ? "resource-populated" : "resource-empty-library"}`}>
    <Link className="community-back" href={path("/community")}><ResourceIcon name="arrow-left" />Back to Community</Link>
    <header className="resource-community-heading"><h1>{circle.name}</h1></header>
    <nav className="resource-community-tabs" aria-label="Study group sections">
      <Link href={path(`/community/${circle.id}`)}>Discussions</Link><Link href={path(`/community/${circle.id}/resources`)} aria-current="page">Resources</Link><Link href={path(`/community/${circle.id}/study-plan`)}>Study plan</Link><Link href={path(`/community/${circle.id}/members`)}>Members ({data.members.filter(m => m.circle_id === circle.id).length})</Link>
    </nav>
    <div className="resource-library-heading"><div><h2>Resources</h2>{!populated && <p>Useful things, kept in one place.</p>}</div><Link className="primary-button" href={path(`/community/${circle.id}/resources/new`)}><ResourceIcon name="plus" />Add resource</Link></div>
    <div className="resource-search-filters"><label className="resource-search"><ResourceIcon name="search" /><input aria-label="Search resources" placeholder="Search resources" value={search} onChange={e => setSearch(e.target.value)} maxLength={200} /></label><select aria-label="Resource order" value={order} onChange={e => setOrder(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select><div className="resource-filter-chips" aria-label="Resource type filter">{["all", ...types].map(kind => <button key={kind} aria-pressed={filter === kind} onClick={() => setFilter(kind)}>{kind === "all" ? "All" : `${typeLabel(kind)}s`}</button>)}</div></div>
    <ErrorMessage>{error}</ErrorMessage>
    {!resources.length ? <section className="resource-library-empty circle-panel"><Image src="/assets/screens/23-community-resources/spark-resources.png" alt="Spark organizes links, documents and notes in a lilac tray" width={1536} height={1024} unoptimized priority /><h2>No resources shared yet.</h2><p>Add a link, note, or file your group can use.</p></section> : !visible.length ? <section className="resource-no-results circle-panel"><h2>No matching resources.</h2><p>Try another search or resource type.</p><button onClick={() => { setSearch(""); setFilter("all"); }}>Clear filters</button></section> : <section className="resource-list circle-panel" aria-label="Shared resources">{visible.map(r => <article key={r.id}>
      <span className={`resource-type-icon resource-type-${r.kind}`}><ResourceIcon name={r.kind === "link" ? "link" : "file-text"} /></span><div className="resource-row-copy"><h3>{r.title}</h3><p className="resource-row-meta"><span>{typeLabel(r.kind)}</span><span>Shared by {r.user_id === owner ? "you" : "a member"}</span></p>{r.description && <p>{r.description}</p>}</div>
      {r.kind === "link" ? safePostURL(r.content) ? <a className="outline-button" href={safePostURL(r.content)} target="_blank" rel="noopener noreferrer">Open link<ResourceIcon name="external-link" /></a> : <span>Link unavailable</span> : r.kind === "note" ? <Link className="outline-button" href={path(`/community/${circle.id}/resources/${r.id}`)}>Read note<ResourceIcon name="file-text" /></Link> : <button className="outline-button" disabled={opening === r.id} onClick={() => void viewFile(r)}>{opening === r.id ? "Opening…" : "View file"}<ResourceIcon name="file-text" /></button>}
      <div className="resource-row-options"><button aria-label={`Options for ${r.title}`} aria-expanded={menu === r.id} onClick={() => setMenu(menu === r.id ? null : r.id)}><ResourceIcon name="ellipsis" /></button>{menu === r.id && <div>{r.user_id === owner && <Link href={path(`/community/${circle.id}/resources/${r.id}/edit`)}>Edit {typeLabel(r.kind).toLowerCase()}</Link>}<Link href={path(`/community/${circle.id}/resources/${r.id}`)}>Resource details</Link><button onClick={() => setMenu(null)}>Close</button></div>}</div>
    </article>)}</section>}
  </CommunityFrame>;
}

export function ResourceForm({ circle, resource }: { circle: Circle; resource?: CommunityResource }) {
  const { path, preview } = useLearning(), { mutate, owner } = useCommunity(), router = useRouter(), query = useSearchParams(), fileInput = useRef<HTMLInputElement>(null);
  const initialType = resource?.kind ?? query.get("type");
  const [kind, setKind] = useState<ResourceKind>(initialType === "note" || initialType === "file" ? initialType : "link"), [title, setTitle] = useState(resource?.title ?? ""), [url, setURL] = useState(resource?.kind === "link" ? resource.content : ""), [note, setNote] = useState(resource?.kind === "note" ? resource.content : ""), [description, setDescription] = useState(resource?.description ?? ""), [file, setFile] = useState<File | null>(null), [id] = useState(() => resource?.id ?? crypto.randomUUID()), [error, setError] = useState(""), [busy, setBusy] = useState(false), [cancelOpen, setCancelOpen] = useState(false);
  const destination = path(`/community/${circle.id}/resources${resource?.kind === "note" ? `/${resource.id}` : ""}`);
  const valid = title.trim().length >= 1 && (kind === "link" ? !!safePostURL(url) : kind === "note" ? !!note.trim() : !!file || resource?.kind === "file");
  function selectFile(selected?: File) { if (!selected) return; const problem = checkResourceFile(selected); if (problem) { setFile(null); setError(problem); return; } setError(""); setFile(selected); }
  function cancel() { if (title !== (resource?.title ?? "") || description !== (resource?.description ?? "") || file || (resource ? kind !== resource.kind || (kind === "note" ? note !== resource.content : kind === "link" && url !== resource.content) : url || note)) setCancelOpen(true); else router.push(destination); }
  async function submit(e: FormEvent) {
    e.preventDefault(); if (busy || !valid) return; setBusy(true); setError("");
    try {
      const attachment = kind === "file" && file ? await saveResourceFile(file, circle.id, owner, id, preview) : null;
      await mutate({ action: resource ? "edit-resource" : "resource", id, circle_id: circle.id, kind, title, description, content: kind === "link" ? safePostURL(url) : kind === "note" ? note : attachment?.path ?? resource!.content, file_name: kind === "file" ? attachment?.name ?? resource?.file_name ?? null : null, file_type: kind === "file" ? attachment?.type ?? resource?.file_type ?? null : null, file_size: kind === "file" ? attachment?.size ?? resource?.file_size ?? null : null });
      router.push(path(`/community/${circle.id}/resources${kind === "note" ? `/${id}` : ""}`));
    } catch(e) { setError(e instanceof Error ? e.message : "Your resource could not be shared."); setBusy(false); }
  }
  return <CommunityFrame title={`Community / ${resource ? "Edit resource" : "Add resource"}`} kind={`resource-form-page resource-form-${kind}`}>
    <button className="community-back" onClick={cancel}><ResourceIcon name="arrow-left" />Back to resources</button>
    <header className="resource-form-heading"><h1>{resource ? `Edit ${typeLabel(kind).toLowerCase()}` : "Add a resource"}</h1><p>Share with {circle.name}.</p></header>
    <div className="resource-form-grid"><form className="resource-form circle-panel" onSubmit={submit}>
      <fieldset className="resource-types"><legend>Resource type</legend>{types.map(type => <label key={type} className={kind === type ? "selected" : ""}><input type="radio" name="resource-type" checked={kind === type} onChange={() => setKind(type)} disabled={busy || !!resource} /><ResourceIcon name={type === "link" ? "link" : "file-text"} screen="24-add-resource" /><span>{typeLabel(type)}</span></label>)}</fieldset>
      <label className="resource-field">Title<input value={title} onChange={e => setTitle(e.target.value)} placeholder="Give this resource a clear name" required maxLength={200} disabled={busy} /></label>
      {kind === "link" ? <label className="resource-field">URL<input type="url" value={url} onChange={e => setURL(e.target.value)} placeholder="https://..." required maxLength={2000} disabled={busy} /></label> : kind === "note" ? <div className="resource-note-editor"><label>Note</label><TextEditor value={note} onChange={setNote} label="Note" placeholder="Write a note for your group..." busy={busy} /></div> : <div className="resource-file-field"><label htmlFor="resource-file">File</label><div className="resource-dropzone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (!busy) selectFile(e.dataTransfer.files[0]); }}><ResourceIcon name="upload" screen="27-add-file" /><p>{file?.name ?? resource?.file_name ?? "Choose a file or drag it here"}</p><button className="outline-button" type="button" onClick={() => fileInput.current?.click()} disabled={busy}>{file || resource ? "Change file" : "Choose file"}</button><input ref={fileInput} id="resource-file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" className="sr-only" onChange={e => { selectFile(e.target.files?.[0]); e.target.value = ""; }} disabled={busy} /></div></div>}
      <label className="resource-field resource-description">Description (optional){kind === "note" ? <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Why might your group find this useful?" maxLength={400} disabled={busy} /> : <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Why might your group find this useful?" maxLength={400} disabled={busy} />}</label>
      <ErrorMessage>{error}</ErrorMessage><footer><PrimaryButton disabled={busy || !valid}>{busy ? "Saving…" : resource ? "Save changes" : "Share resource"}</PrimaryButton><button type="button" onClick={cancel} disabled={busy}>Cancel</button></footer>
    </form><aside className="resource-sharing-tip"><ResourceIcon name={kind === "link" ? "external-link" : "file-text"} screen="24-add-resource" /><h2>Sharing a {kind}</h2><p>{kind === "link" ? "Use a direct link to an article, video, tool, or learning resource." : kind === "note" ? "Keep an explanation, summary, or set of questions for your group." : "Add a worksheet, checklist, or document for your group."}</p></aside></div>
    <Dialog open={cancelOpen} onOpenChange={setCancelOpen}><DialogContent className="learning-dialog community-dialog"><DialogTitle>Discard these changes?</DialogTitle><DialogDescription>Your resource has not been saved.</DialogDescription><PrimaryButton onClick={() => router.push(destination)}>Discard changes</PrimaryButton><button className="outline-button" onClick={() => setCancelOpen(false)}>Keep writing</button></DialogContent></Dialog>
  </CommunityFrame>;
}

export function ResourceDetails({ circle, resource }: { circle: Circle; resource: CommunityResource }) {
  const { path, preview } = useLearning(), { data, owner, mutate } = useCommunity();
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [menu, setMenu] = useState(false);
  const saved = data.resource_bookmarks?.some(b => b.resource_id === resource.id && b.user_id === owner), author = resource.user_id === owner;
  async function save() { if (busy) return; setBusy(true); setError(""); try { await mutate({ action: "resource-bookmark", circle_id: circle.id, resource_id: resource.id, saved: !saved }); } catch(e) { setError(e instanceof Error ? e.message : "Your bookmark could not be saved."); } finally { setBusy(false); } }
  async function file() { setBusy(true); setError(""); try { await openResourceFile(resource, preview); } catch(e) { setError(e instanceof Error ? e.message : "This file could not be opened."); } finally { setBusy(false); } }
  return <CommunityFrame title="Community / Resource details" kind="resource-details"><Back href={path(`/community/${circle.id}/resources`)} />
    <header className="resource-details-heading"><h1>{resource.title}</h1><div className="resource-detail-actions">{author && <Link className="outline-button" href={path(`/community/${circle.id}/resources/${resource.id}/edit`)}><ResourceIcon name="pencil" screen="28-resource-details" />Edit {typeLabel(resource.kind).toLowerCase()}</Link>}<div className="resource-row-options"><button className="outline-button" aria-label="Resource options" aria-expanded={menu} onClick={() => setMenu(!menu)}><ResourceIcon name="ellipsis" screen="28-resource-details" /></button>{menu && <div><Link href={path(`/community/${circle.id}/resources`)}>Back to resources</Link><button onClick={() => setMenu(false)}>Close</button></div>}</div></div></header>
    <div className="resource-details-meta"><span className="resource-detail-type"><ResourceIcon name="file-text" screen="28-resource-details" />{typeLabel(resource.kind)}</span><div className="resource-details-author"><Avatar /><div><strong>{author ? "You" : "Member"}</strong><p>Shared with {circle.name}</p></div></div></div>
    <div className="resource-detail-grid"><article className="resource-note-card circle-panel">{resource.kind === "note" ? <PostContent body={resource.content} note /> : <div className="resource-nonnote-body">{resource.description && <p>{resource.description}</p>}{resource.kind === "link" && safePostURL(resource.content) ? <a className="outline-button" href={safePostURL(resource.content)} target="_blank" rel="noopener noreferrer">Open link<ResourceIcon name="external-link" /></a> : resource.kind === "file" ? <><p>{resource.file_name}</p><button className="outline-button" disabled={busy} onClick={() => void file()}>View file<ResourceIcon name="file-text" /></button></> : <p>Link unavailable.</p>}</div>}<footer><HelpfulButton resourceId={resource.id} authorId={resource.user_id} circleId={circle.id}/><button onClick={() => void save()} aria-pressed={!!saved} disabled={busy}><ResourceIcon name="bookmark" screen="28-resource-details" />{saved ? "Saved" : "Save"}</button></footer><ErrorMessage>{error}</ErrorMessage></article><aside className="resource-details-context"><h2>Resource details</h2><div><ResourceIcon name="file-text" screen="28-resource-details" /><p>Type<br />{typeLabel(resource.kind)}</p></div><div><Avatar /><p>Added by<br />{author ? "You" : "Member"}</p></div><Link href={path(`/community/${circle.id}`)}><ResourceIcon name="users" screen="28-resource-details" />View study group</Link></aside></div>
  </CommunityFrame>;
}
