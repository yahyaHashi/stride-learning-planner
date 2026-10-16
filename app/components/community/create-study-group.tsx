"use client";
import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLearning } from "@/components/learning/provider";
import { Icon, PrimaryButton, ErrorMessage } from "@/components/learning/primitives";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { communityMutationSchema } from "@/lib/validation/community";
import { fields } from "@/lib/community/model";
import { CommunityFrame } from "./frame";
import { useCommunity } from "./provider";

const emptyDraft = { name: "", topic: "", program_type: "course" as "course" | "certificate", program_name: "", program_url: "", description: "", visibility: "private" as "private" | "public" };
type Draft = typeof emptyDraft;
export function CreateStudyGroup() {
  const { path, data: learning, preview } = useLearning(), { mutate } = useCommunity(), router = useRouter();
  const [draft, setDraft] = useState<Draft>(emptyDraft), [errors, setErrors] = useState<Record<string, string>>({}), [error, setError] = useState(""), [busy, setBusy] = useState(false), [discard, setDiscard] = useState(false), [selectedCourse, setSelectedCourse] = useState("");
  const [id] = useState(() => crypto.randomUUID()), form = useRef<HTMLFormElement>(null), submitting = useRef(false);
  const courses = learning.courses.filter(course => !course.archived_at), dirty = JSON.stringify(draft) !== JSON.stringify(emptyDraft);
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(current => ({ ...current, [key]: value }));
    setErrors(current => { const next = { ...current }; delete next[key]; return next; });
    setError("");
  }
  function chooseCourse(value: string) {
    setSelectedCourse(value);
    const course = courses.find(item => item.id === value);
    if (course) { setDraft(current => ({ ...current, program_type: "course", program_name: course.title, program_url: course.url ?? "" })); setErrors(current => { const next = { ...current }; delete next.program_name; delete next.program_url; return next; }); }
  }
  function cancel() { if (busy) return; if (dirty) setDiscard(true); else router.push(path("/community")); }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    const parsed = communityMutationSchema.safeParse({ action: "create", id, ...draft });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) { const field = String(issue.path[0]); next[field] ??= field === "topic" ? "Choose the field your group will study." : issue.message; }
      setErrors(next); setError("Check the highlighted fields before creating your group.");
      form.current?.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`)?.focus(); return;
    }
    submitting.current = true; setBusy(true); setError(""); setErrors({});
    try { await mutate(parsed.data); router.push(path(`/community/${id}/invite`)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Your group could not be created. Your details are still here; try again."); submitting.current = false; setBusy(false); }
  }
  function fieldError(key: keyof Draft) { return errors[key] ? <span className="group-create-error" id={`create-${key}-error`}>{errors[key]}</span> : null; }
  function fieldState(key: keyof Draft) { return { "aria-invalid": !!errors[key], "aria-describedby": errors[key] ? `create-${key}-error` : undefined }; }
  return <CommunityFrame title="Community / Create a study group" kind="create group-create-flow">
    <div className="community-creation-grid">
      <section className="community-create-main">
        <button type="button" className="community-back" disabled={busy} onClick={cancel}><Icon name="arrow-left" screen="18-create-community" />Back to Community</button>
        <header className="community-page-heading"><h1>Create a study group</h1><p>Choose a shared goal and who can join. You can invite friends next.</p></header>
        <form ref={form} className="circle-panel community-create-form" noValidate onSubmit={submit} aria-busy={busy}>
          <p className="group-create-required">All fields are required unless marked optional.</p>
          <div className="group-create-field"><label htmlFor="create-name">Group name</label><input id="create-name" name="name" autoComplete="off" value={draft.name} onChange={event => update("name", event.target.value)} placeholder="e.g. Somali Python Study Group" maxLength={80} disabled={busy} required {...fieldState("name")} />{fieldError("name")}</div>
          <div className="group-create-field"><label htmlFor="create-topic">Field</label><select id="create-topic" name="topic" value={draft.topic} onChange={event => update("topic", event.target.value)} disabled={busy} required {...fieldState("topic")}><option value="" disabled>Choose a field</option>{fields.map(field => <option key={field}>{field}</option>)}</select>{fieldError("topic")}</div>
          <fieldset disabled={busy}><legend>What will you study together?</legend><div className="community-program-options">{(["course", "certificate"] as const).map(type => <label key={type}><input type="radio" name="program_type" value={type} checked={draft.program_type === type} onChange={() => { update("program_type", type); if(type === "certificate")setSelectedCourse(""); }} /><span><strong>{type === "course" ? "Course" : "Professional certificate"}</strong><small>{type === "course" ? "One course, from any platform." : "A program with several courses."}</small></span></label>)}</div></fieldset>
          {courses.length > 0 && draft.program_type === "course" && <div className="group-create-field group-create-saved-course"><label htmlFor="create-saved-course">Use a saved course <span>(optional)</span></label><select id="create-saved-course" value={selectedCourse} onChange={event => chooseCourse(event.target.value)} disabled={busy}><option value="">Enter a course below</option>{courses.map(course => <option value={course.id} key={course.id}>{course.title} · {course.platform}</option>)}</select><small>This copies the name and link. Your personal progress stays in My Courses.</small></div>}
          <div className="group-create-field"><label htmlFor="create-program-name">Course or certificate name</label><input id="create-program-name" name="program_name" value={draft.program_name} onChange={event => { update("program_name", event.target.value); setSelectedCourse(""); }} placeholder={draft.program_type === "course" ? "e.g. Python for Everybody" : "e.g. Google Data Analytics Certificate"} maxLength={200} disabled={busy} required {...fieldState("program_name")} />{fieldError("program_name")}</div>
          <div className="group-create-field"><label htmlFor="create-program-url">Learning link <span>(optional)</span></label><input id="create-program-url" name="program_url" type="url" value={draft.program_url} onChange={event => update("program_url", event.target.value)} placeholder="https://…" maxLength={2000} disabled={busy} {...fieldState("program_url")} /><small>Link to the course or certificate so members can find it.</small>{fieldError("program_url")}</div>
          <div className="group-create-field"><label htmlFor="create-description">About your study group <span>(optional)</span></label><textarea id="create-description" name="description" value={draft.description} onChange={event => update("description", event.target.value)} placeholder="Who is this group for, and what will you work on together?" maxLength={400} disabled={busy} {...fieldState("description")} />{fieldError("description")}</div>
          <fieldset disabled={busy}><legend>Who can join?</legend><div className="community-program-options group-create-access">{(["private", "public"] as const).map(visibility => <label key={visibility}><input type="radio" name="visibility" value={visibility} checked={draft.visibility === visibility} onChange={() => update("visibility", visibility)} /><span><strong>{visibility === "private" ? "Private" : "Public"}</strong><small>{visibility === "private" ? "Only people with an invitation can join." : "Listed in Discover groups. Anyone signed in can join."}</small></span></label>)}</div><p className="group-create-access-help">You can change this later in Group settings.</p></fieldset>
          <ErrorMessage>{error}</ErrorMessage>
          <div className="community-form-actions"><PrimaryButton disabled={busy}>{busy ? "Creating your group…" : "Create study group"}<Icon name="arrow-right" screen="18-create-community" /></PrimaryButton><button type="button" className="group-create-cancel" disabled={busy} onClick={cancel}>Cancel</button></div>
          <small>Next: invite friends or go straight to your group.</small>
        </form>
      </section>
      <aside className="community-create-side"><section className="community-art-panel"><Image src="/assets/screens/18-create-community/sparks-learning-together.png" width={1536} height={1024} alt="Three Spark learners studying together with laptops and books" unoptimized priority /><h2>A shared goal.<br />A shared journey.</h2></section><section className="group-create-expectations"><h2>What happens next?</h2><p>You’ll be the group owner and its first member.</p><ul><li>Invite learning partners when you’re ready.</li><li>Start a discussion or share a useful resource.</li><li>Plan group sessions around your shared goal.</li></ul><p className="group-create-personal">Group activity stays separate from your personal courses, progress and streak.</p>{preview && <p className="group-create-preview">Browser preview: your group is saved on this browser. Invitations and shared online activity require connected accounts.</p>}</section></aside>
    </div>
    <Dialog open={discard} onOpenChange={setDiscard}><DialogContent className="learning-dialog community-dialog"><DialogTitle>Discard this group draft?</DialogTitle><DialogDescription>Your group has not been created. The details you entered will be lost.</DialogDescription><PrimaryButton onClick={() => router.push(path("/community"))}>Discard draft</PrimaryButton><button className="outline-button" onClick={() => setDiscard(false)}>Keep editing</button></DialogContent></Dialog>
  </CommunityFrame>;
}
