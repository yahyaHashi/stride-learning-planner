"use client";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState, useMemo, useSyncExternalStore, type CSSProperties } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Dashboard, useLearningActions } from "@/components/dashboard/dashboard";
import { useLearning } from "@/components/learning/provider";
import { Icon, PrimaryButton, ErrorMessage } from "@/components/learning/primitives";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { elapsedTime, pauseTimer, finishTimer, timerText, parseTimer, type StudyTimer } from "@/lib/learning/timer";

const eventName = "stride-study-change";
const subscribe = (fn: () => void) => {
  window.addEventListener("storage", fn);
  window.addEventListener(eventName, fn);
  return () => { window.removeEventListener("storage", fn); window.removeEventListener(eventName, fn); };
};
function StudyIcon({ name }: { name: string }) {
  const screen = ["pause", "square", "pencil"].includes(name) ? "11-active-study-session" : name === "clock" || name === "calendar-days" ? "12-session-summary" : "10-study-session";
  return <Icon name={name} screen={screen} />;
}
export function StudyScreen({ courseId }: { courseId: string }) {
  return <Suspense fallback={<div className="loading-screen">Opening your study session…</div>}><StudyContent courseId={courseId} /></Suspense>;
}
function StudyContent({ courseId }: { courseId: string }) {
  const { data, path, preview } = useLearning();
  const course = data.courses.find(c => c.id === courseId);
  const key = `stride-study-v1:${preview ? "preview" : data.account_id ?? courseId}`;
  const snapshot = useCallback(() => { try { return localStorage.getItem(key) ?? ""; } catch { return ""; } }, [key]);
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const timer = useMemo(() => parseTimer(raw), [raw]);
  const write = useCallback((value: StudyTimer | null) => {
    try {
      if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key);
      window.dispatchEvent(new Event(eventName));
    } catch { throw new Error("Browser storage is unavailable. Allow local storage to keep your timer safe."); }
  }, [key]);
  if (!course || course.archived_at) return <Dashboard variant="study" section="My Courses / Study session"><main className="study-page study-unavailable"><h1>Course unavailable.</h1><p>Choose an active course to start a study session.</p><Link className="primary-button" href={path("/courses")}>Back to My Courses</Link></main></Dashboard>;
  if (timer && timer.courseId !== courseId && data.courses.some(c => c.id === timer.courseId)) return <Dashboard variant="study" section="My Courses / Study session"><main className="study-page study-unavailable"><h1>A session is already open.</h1><p>Return to your current session before starting another.</p><Link className="primary-button" href={path(`/study/${timer.courseId}`)}>Return to session</Link></main></Dashboard>;
  return <Dashboard variant="study" section={`My Courses / ${timer?.courseId === courseId && timer.status === "summary" ? "Session summary" : "Study session"}`}><StudyWorkspace key={courseId} courseId={courseId} timer={timer?.courseId === courseId ? timer : null} write={write} /></Dashboard>;
}
function StudyWorkspace({ courseId, timer, write }: { courseId: string; timer: StudyTimer | null; write: (value: StudyTimer | null) => void }) {
  const { data, path, mutate } = useLearning();
  const actions = useLearningActions();
  const router = useRouter();
  const search = useSearchParams();
  const planned = data.sessions.find(s => s.id === search.get("session") && s.course_id === courseId && !s.completed_at);
  const course = data.courses.find(c => c.id === courseId)!;
  const [minutes, setMinutes] = useState(planned?.planned_minutes ?? 30);
  const [topic, setTopic] = useState(planned?.topic ?? "");
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [leave, setLeave] = useState<string | null>(null);
  const [discard, setDiscard] = useState(false);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const elapsed = timer ? elapsedTime(timer, now || timer.startedAt || 0) : 0;
  const summary = timer?.status === "summary";
  const saved = timer ? data.sessions.find(s => s.id === timer.id && s.completed_at) : undefined;
  const active = !!timer && !summary;
  const screen = summary ? "12-session-summary" : active ? "11-active-study-session" : "10-study-session";
  const actualMinutes = Math.floor(elapsed / 60000);
  function update(value: StudyTimer | null) {
    setError("");
    try { write(value); } catch (e) { setError(e instanceof Error ? e.message : "Could not save the timer."); }
  }
  useEffect(() => {
    if (timer?.status !== "running") return;
    function tick() {
      const current = Date.now();
      setNow(current);
      if (timer && elapsedTime(timer, current) >= timer.plannedMinutes * 60000) {
        try { write(finishTimer(timer, current)); } catch { setError("The timer ended, but browser storage is unavailable. Try ending the session again."); }
      }
    }
    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [timer, write]);
  useEffect(() => {
    if (!timer || saved) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    const click = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest("a");
      if (!anchor || anchor.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      const destination = new URL(anchor.href, location.href);
      if (destination.origin !== location.origin || destination.href === location.href) return;
      event.preventDefault(); event.stopPropagation(); setLeave(destination.pathname + destination.search);
    };
    document.addEventListener("click", click, true);
    window.addEventListener("beforeunload", unload);
    return () => { document.removeEventListener("click", click, true); window.removeEventListener("beforeunload", unload); };
  }, [timer, saved]);
  async function save(nextPath?: string) {
    if (!timer || saving.current) return;
    if (saved) { if (nextPath) { update(null); router.push(nextPath); } return; }
    if (actualMinutes < 1) { setError("Study for at least one full minute before saving, or discard this session."); return; }
    saving.current = true; setBusy(true); setError("");
    try {
      await mutate({ action: "complete-session", id: timer.id, course_id: courseId, topic: timer.topic.trim() || "Study session", minutes: actualMinutes, planned_minutes: timer.plannedMinutes, units: timer.completedUnits ?? 0, reflection: timer.reflection });
      if (nextPath) { write(null); router.push(nextPath); }
    } catch (e) { setError(e instanceof Error ? e.message : "Your session could not be saved. Try again."); }
    finally { saving.current = false; setBusy(false); }
  }
  function start() {
    update({ id: planned?.id ?? crypto.randomUUID(), courseId, topic: topic.trim(), plannedMinutes: minutes, elapsedMs: 0, startedAt: Date.now(), status: "running", reflection: "" });
    setNow(Date.now());
  }
  function setCompletedUnits(value: string) {
    if (!timer) return;
    const units = Number(value);
    if (!Number.isInteger(units) || units < 0 || units > 10000) {
      setError("Enter a whole number of completed units, starting from 0.");
      return;
    }
    update({ ...timer, completedUnits: units });
  }
  const courseStrip = <section className="study-course"><Image src={`/assets/screens/${screen}/ui/code-course-thumbnail.svg`} alt="" width={72} height={68} unoptimized /><div><h2 title={course.title}>{course.title}</h2><span>{course.platform}</span></div>{course.url ? <a href={course.url} target="_blank" rel="noopener noreferrer">Open course <StudyIcon name="external-link" /></a> : <button className="text-link" onClick={() => actions("link", courseId)}>Add course link <StudyIcon name="external-link" /></button>}</section>;
  return <main className={`study-page ${summary ? "study-summary" : active ? "study-active" : "study-ready"}`}>
    {summary ? <section className="study-summary-hero"><div><h1>A moment for your learning.</h1><p>Your session has ended. Take a breath.</p></div><Image src="/assets/screens/12-session-summary/spark-session-finished.png" width={1536} height={1024} alt="" unoptimized loading="eager" /></section> : <><Link className="study-back text-link" href={path(`/courses/${courseId}`)}><StudyIcon name="arrow-left" />Back to course</Link><header className="study-heading"><h1>{active ? "You’re in your learning zone." : "Time to focus."}</h1><p>{active ? "Stay curious. Keep going." : "Make space for your next discovery."}</p></header></>}
    {courseStrip}
    {summary && timer ? <>
      <section className="study-summary-stats" aria-label="Session time summary">{[{ label: "Session time", value: saved?.actual_minutes ?? actualMinutes, note: "Time on the session timer", icon: "clock" }, { label: "Planned time", value: timer.plannedMinutes, note: "Your session target", icon: "calendar-days" }].map(stat => <div className="study-card" key={stat.label}><span className={`study-stat-icon study-stat-${stat.icon}`}><StudyIcon name={stat.icon} /></span><div><p>{stat.label}</p><strong>{stat.label === "Session time" && !saved && actualMinutes < 1 && elapsed > 0 ? `${Math.floor(elapsed / 1000)} sec` : `${stat.value} min`}</strong><p>{stat.note}</p></div></div>)}</section>
      <div className="study-summary-columns"><section className="study-card study-reflection"><header><h2>Keep a thought from today</h2><span>Optional</span></header><label htmlFor="study-reflection">What would you like to remember?</label><textarea id="study-reflection" placeholder="An idea, a question, or something to practise next…" maxLength={2000} value={timer.reflection} disabled={!!saved || busy} onChange={e => update({ ...timer, reflection: e.target.value })} />{course.total_units !== null && <div className="study-completed-units"><label htmlFor="study-completed-units">Units completed in this session<input id="study-completed-units" type="number" min={0} max={course.total_units} step={1} value={saved?.completed_units ?? timer.completedUnits ?? 0} disabled={!!saved || busy} onChange={event => setCompletedUnits(event.target.value)} /></label><small>Count only whole units completed. Leave 0 if you’re still working on one.</small></div>}<div className="study-save-actions">{saved ? <Link href={path(`/courses/${courseId}`)} className="primary-button" onClick={() => update(null)}>Back to course</Link> : <><PrimaryButton onClick={() => void save()} disabled={busy}>{busy ? "Saving…" : "Save session"}</PrimaryButton><button className="text-link" onClick={() => setDiscard(true)} disabled={busy}>Discard session</button></>}</div><p className="study-quiet" role={saved ? "status" : undefined}>{saved ? "Session saved. Your learning record is up to date." : actualMinutes < 1 ? "Sessions under one minute cannot be saved." : "Your reflection is optional."}</p><ErrorMessage>{error}</ErrorMessage></section><aside className="study-card study-next"><h2>What’s next?</h2><p>Return to your course or make time for another session.</p><button className="outline-button" disabled={busy} onClick={() => saved ? void save(path(`/planner/new?course=${courseId}`)) : setLeave(path(`/planner/new?course=${courseId}`))}><StudyIcon name="calendar-days" />Plan next session</button></aside></div>
    </> : <div className="study-columns"><section className="study-card study-timer-panel"><p className="study-timer-label">Study session</p>{active && <span className="study-state">{timer?.status === "paused" ? "Paused" : "In progress"}</span>}<div className={`study-clock ${(timer?.plannedMinutes ?? minutes) >= 100 ? "study-clock-wide" : ""}`} role="timer" aria-label={active ? "Time remaining" : "Session duration"} style={{ "--timer-progress": `${timer ? elapsed / (timer.plannedMinutes * 60000) * 100 : 0}%` } as CSSProperties}><Image src="/assets/screens/10-study-session/ui/timer-ready.svg" width={320} height={320} alt="" unoptimized /><div className="study-clock-progress" aria-hidden="true" /><div><strong>{timerText((timer?.plannedMinutes ?? minutes) * 60000 - elapsed)}</strong><span>{active ? "Time remaining" : "Ready to begin"}</span></div></div>{active && timer ? <><div className="study-time-facts"><span><b>{Math.floor(elapsed / 60000)} min</b> elapsed</span><span><b>{timer.plannedMinutes} min</b> planned</span></div><div className="study-timer-actions"><PrimaryButton onClick={() => { setNow(Date.now()); update(timer.status === "running" ? pauseTimer(timer, Date.now()) : { ...timer, startedAt: Date.now(), status: "running" }); }}><StudyIcon name={timer.status === "running" ? "pause" : "play"} />{timer.status === "running" ? "Pause" : "Resume"}</PrimaryButton><button className="outline-button" onClick={() => { setNow(Date.now()); update(finishTimer(timer, Date.now())); }}><StudyIcon name="square" />End session</button></div><p className="study-quiet">Take a break whenever you need.</p></> : <><fieldset className="study-duration"><legend>Session length</legend><div>{[...new Set([15, 30, 45, 60, minutes])].sort((a,b) => a-b).map(duration => <label key={duration}><input type="radio" name="study-duration" value={duration} checked={minutes === duration} onChange={() => setMinutes(duration)} />{duration} min</label>)}</div></fieldset><PrimaryButton onClick={start}><StudyIcon name="play" />Start session</PrimaryButton><p className="study-quiet">Open your course when you’re ready.</p></>}<ErrorMessage>{error}</ErrorMessage></section><div className="study-side"><section className="study-card study-focus"><h2>Your focus for today</h2><label htmlFor="study-intention">{active ? "Session intention" : "What would you like to work on?"}</label>{active && !editing ? <><p className="study-intention-value">{timer?.topic || "Explore your course"}</p><button className="text-link" onClick={() => setEditing(true)}><StudyIcon name="pencil" />Edit intention</button></> : <><input id="study-intention" maxLength={200} placeholder="e.g. Practise Python basics" value={active ? timer?.topic ?? "" : topic} onChange={e => active && timer ? update({ ...timer, topic: e.target.value }) : setTopic(e.target.value)} />{editing ? <button className="text-link" onClick={() => setEditing(false)}>Done</button> : <p className="study-quiet">A simple intention can help you focus.</p>}</>}</section><aside className="study-support"><div className="study-support-art"><Image src={`/assets/screens/${screen}/${active ? "spark-reading-open" : "spark-book"}.png`} alt="" fill sizes="295px" unoptimized loading="eager" /></div><h2>{active ? "Let curiosity keep you company." : "One session. A fresh discovery."}</h2><p>{active ? "One idea at a time." : "Keep your course open and settle into learning."}</p></aside></div></div>}
    <Dialog open={!!leave || discard} onOpenChange={open => { if (!open && !busy) { setLeave(null); setDiscard(false); } }}><DialogContent className="learning-dialog dashboard-dialog"><DialogTitle>{discard ? "Discard this session?" : summary ? "Save your session before leaving?" : "Your timer is still open."}</DialogTitle><DialogDescription>{discard ? "The timer and reflection will be removed. A planned session stays in your planner." : summary ? "Save your time and optional reflection, or discard the session." : "You can return to this timer. It keeps running until you pause or end it."}</DialogDescription><ErrorMessage>{error}</ErrorMessage><div className="study-leave-actions">{discard ? <PrimaryButton onClick={() => { update(null); router.push(path(`/courses/${courseId}`)); }}>Confirm discard</PrimaryButton> : summary ? <PrimaryButton disabled={busy} onClick={() => void save(leave!)}>{busy ? "Saving…" : "Save and continue"}</PrimaryButton> : <PrimaryButton onClick={() => { const destination = leave!; setLeave(null); router.push(destination); }}>Leave timer open</PrimaryButton>}{summary && !discard && <button className="text-link" disabled={busy} onClick={() => { const destination = leave!; update(null); setLeave(null); router.push(destination); }}>Discard and continue</button>}<button className="outline-button" disabled={busy} onClick={() => { setLeave(null); setDiscard(false); }}>Stay here</button></div></DialogContent></Dialog>
  </main>;
}
