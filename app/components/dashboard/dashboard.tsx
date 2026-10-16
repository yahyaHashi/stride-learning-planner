'use client';
import { learningXP } from "@/lib/rankings/model";
import Image from 'next/image';
import Link from 'next/link';
import { createContext, useContext, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useLearning } from '@/components/learning/provider';
import { Icon, Logo, PrimaryButton, ErrorMessage } from '@/components/learning/primitives';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { zonedTimestamp } from '@/lib/learning/planner';
import { dayInZone, shiftDay } from '@/lib/learning';
import { topics, targets } from '@/lib/learning/model';
import { postJSON } from '@/lib/http-client';
import { ProfileAvatar } from '@/components/account/profile-avatar';
import { ProfileMenu } from '@/components/account/profile-menu';
import { NotificationBell } from '@/components/dashboard/notification-bell';
import { CourseFormFields } from '@/components/courses/course-form-fields';
function Artwork({ file, className }: { file: string; className?: string }) {
  return <Image src={`/assets/screens/07-new-user-dashboard/ui/${file}.svg`} width={64} height={64} alt="" className={className} unoptimized />;
}
type Panel = 'course' | 'courses' | 'plan' | 'planner' | 'log' | 'goal' | 'link' | 'community' | 'account' | 'edit-course' | 'course-options' | 'archive-course' | null;
const sidebarStorageKey = 'stride-sidebar-collapsed';
const sidebarWidthStorageKey = 'stride-sidebar-width';
const sidebarChangeEvent = 'stride-sidebar-change';
let sidebarFallback = false;
let sidebarWidthFallback: number | null = null;
function getSidebarCollapsed() {
  try { return window.localStorage.getItem(sidebarStorageKey) === 'true'; }
  catch { return sidebarFallback; }
}
function getSidebarWidth() {
  let stored = sidebarWidthFallback;
  try {
    if (stored === null) stored = Number(window.localStorage.getItem(sidebarWidthStorageKey));
    if (!Number.isFinite(stored) || stored < 150 || stored > 500) return null;
    const { min, max } = sidebarWidthBounds();
    return Math.round(Math.max(min, Math.min(max, stored)));
  } catch { return null; }
}
function subscribeToSidebar(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === sidebarWidthStorageKey) sidebarWidthFallback = null;
    if (event.key === sidebarStorageKey || event.key === sidebarWidthStorageKey) listener();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(sidebarChangeEvent, listener);
  window.addEventListener('resize', listener);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(sidebarChangeEvent, listener);
    window.removeEventListener('resize', listener);
  };
}
function sidebarWidthBounds() {
  const scale = Math.min(window.innerWidth / 1536, window.innerHeight / 1024);
  const min = Math.max(180, Math.min(230, Math.round(230 * scale)));
  return { min, max: Math.max(min, Math.min(350, Math.round(window.innerWidth * .22))) };
}
function setSidebarWidth(width: number, persist = false) {
  const { min, max } = sidebarWidthBounds();
  const next = Math.round(Math.max(min, Math.min(max, width)));
  sidebarWidthFallback = next;
  if (persist) {
    try { window.localStorage.setItem(sidebarWidthStorageKey, String(next)); } catch { /* Keep resizing available without storage. */ }
  }
  window.dispatchEvent(new Event(sidebarChangeEvent));
}
const ActionContext = createContext<(panel: Panel, courseId?: string) => void>(() => {});
export function useLearningActions() { return useContext(ActionContext); }
export function Dashboard({ children, section = 'Dashboard', variant }: { children?: ReactNode; section?: string; variant?: 'study' | 'community' }) {
  const { data, preview, path, mutate } = useLearning();
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [recordId, setRecordId] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [sidebarMotion, setSidebarMotion] = useState(false);
  const sidebarCollapsed = useSyncExternalStore(subscribeToSidebar, getSidebarCollapsed, () => false);
  const sidebarWidth = useSyncExternalStore(subscribeToSidebar, getSidebarWidth, () => null);
  function updateSidebarCollapsed(next: boolean) {
    setSidebarMotion(true);
    sidebarFallback = next;
    try { window.localStorage.setItem(sidebarStorageKey, String(next)); } catch { /* Keep the current page usable without storage. */ }
    window.dispatchEvent(new Event(sidebarChangeEvent));
  }
  function toggleSidebar() { updateSidebarCollapsed(!sidebarCollapsed); }
  function beginSidebarResize(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    setSidebarMotion(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = 'true';
    event.currentTarget.dataset.startedCollapsed = String(sidebarCollapsed);
    event.currentTarget.dataset.hadCustomWidth = String(sidebarWidth !== null);
    event.currentTarget.dataset.startWidth = String(event.currentTarget.parentElement?.getBoundingClientRect().width ?? 0);
  }
  function moveSidebarResize(event: PointerEvent<HTMLDivElement>) {
    const handle = event.currentTarget;
    if (!handle.hasPointerCapture(event.pointerId)) return;
    const snapX = Math.max(110, Math.round(window.innerWidth * .075));
    if (getSidebarCollapsed()) {
      if (event.clientX < snapX + 24) return;
      updateSidebarCollapsed(false);
    } else if (event.clientX <= snapX) {
      if (handle.dataset.startedCollapsed !== 'true' && handle.dataset.hadCustomWidth === 'true') setSidebarWidth(Number(handle.dataset.startWidth), true);
      else {
        sidebarWidthFallback = null;
        window.dispatchEvent(new Event(sidebarChangeEvent));
      }
      updateSidebarCollapsed(true);
      return;
    }
    setSidebarWidth(event.clientX);
  }
  function endSidebarResize(event: PointerEvent<HTMLDivElement>) {
    const handle = event.currentTarget;
    if (!handle.hasPointerCapture(event.pointerId)) return;
    const finishedCollapsed = getSidebarCollapsed();
    delete handle.dataset.dragging;
    delete handle.dataset.startedCollapsed;
    delete handle.dataset.hadCustomWidth;
    delete handle.dataset.startWidth;
    if (!finishedCollapsed) setSidebarWidth(event.type === 'pointercancel' ? handle.parentElement?.getBoundingClientRect().width ?? event.clientX : event.clientX, true);
    handle.releasePointerCapture(event.pointerId);
  }
  function keySidebarResize(event: KeyboardEvent<HTMLDivElement>) {
    if (sidebarCollapsed && event.key === 'ArrowLeft') return;
    const { min, max } = sidebarWidthBounds();
    const current = sidebarCollapsed ? min : sidebarWidth ?? event.currentTarget.parentElement?.getBoundingClientRect().width ?? min;
    const next = event.key === 'ArrowLeft' ? current - 16 : event.key === 'ArrowRight' ? sidebarCollapsed ? min : current + 16 : event.key === 'Home' ? min : event.key === 'End' ? max : null;
    if (next === null) return;
    event.preventDefault();
    setSidebarMotion(true);
    if (!sidebarCollapsed && event.key === 'ArrowLeft' && next < min) {
      updateSidebarCollapsed(true);
      return;
    }
    if (sidebarCollapsed) updateSidebarCollapsed(false);
    setSidebarWidth(next, true);
  }
  const activeCourses = data.courses.filter(c => !c.archived_at);
  const course = selectedCourseId ? data.courses.find(c => c.id === selectedCourseId) : activeCourses[0], target = data.profile.daily_goal_minutes;
  const completed = data.sessions.filter(s => s.completed_at), today = dayInZone(data.profile.timezone);
  const todayMinutes = completed.filter(s => s.completed_date === today).reduce((sum,s) => sum+s.actual_minutes,0);
  const learned = new Set(completed.map(s => s.completed_date)), rest = new Set(data.rests.map(r => r.date));
  let cursor = learned.has(today) || rest.has(today) ? today : shiftDay(today,-1), streak = 0;
  for (let n = 0; n <= learned.size + rest.size; n++) { if (learned.has(cursor)) streak++; else if (!rest.has(cursor)) break; cursor = shiftDay(cursor,-1); }
  const xp = learningXP(data).total;
  const courseSessions = completed.filter(s => s.course_id === course?.id), units = courseSessions.reduce((sum,s) => sum+s.completed_units,0);
  const percentage = course?.total_units ? Math.min(100,Math.round(units/course.total_units*100)) : null;
  const interests = topics.filter(topic => data.profile.interests.includes(topic.id)).slice(0,2), suggestions = interests.length ? interests : topics.slice(0,2);
  const planned = data.sessions.filter(s => !s.completed_at);
  function open(value: Panel, courseId?: string) { setSelectedCourseId(courseId ?? null); setError(''); setRecordId(crypto.randomUUID()); setPanel(value); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return; setError(''); setBusy(true);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (panel === 'course' || panel === 'edit-course') {
        values.platform = values.platform_choice === '__other__' ? String(values.platform ?? '').trim() : values.platform_choice;
        values.title = String(values.title ?? '').trim();
        if (!values.title) { document.getElementById('course-title')?.focus(); throw new Error('Enter a course name.'); }
        if (!values.platform) { document.getElementById('course-platform-other')?.focus(); throw new Error('Enter the platform name.'); }
        const url = String(values.url ?? '').trim();
        if (url && (!URL.canParse(url) || !/^https?:\/\//i.test(url))) { document.getElementById('course-url')?.focus(); throw new Error('Enter a full course link starting with https:// or http://.'); }
        values.url = url;
      }
      let input: Record<string,unknown>;
      if (panel === 'edit-course') input = { action: 'edit-course', course_id: course?.id, title: values.title, platform: values.platform, url: values.url, field:values.field||null, total_units: values.total_units ? Number(values.total_units) : null };
      else if (panel === 'course') input = { action: 'course', title: values.title, platform: values.platform, url: values.url, field:values.field||null };
      else if (panel === 'goal') input = { action: 'goal', minutes: Number(values.minutes) };
      else if (panel === 'link') input = { action: 'link', course_id: course?.id, url: values.url };
      else if (panel === 'plan') { const [date, time] = String(values.scheduled_at).split('T'); const stamp = zonedTimestamp(date, time, data.profile.timezone); input = { action: 'plan', course_id: values.course_id, topic: values.topic, scheduled_at: stamp, minutes: Number(values.minutes) }; }
      else input = { action: 'log', id: recordId, course_id: values.course_id, topic: values.topic, minutes: Number(values.minutes), units: Number(values.units) };
      await mutate(input); setPanel(null);
    } catch (e) { setError(e instanceof Error && 'issues' in e ? 'Check the form fields and try again.' : e instanceof Error ? e.message : 'Please try again.'); } finally { setBusy(false); }
  }
  async function logout() { setBusy(true); try { if (!preview) await postJSON('/api/auth/sign-out',{}); router.push(path('/log-in')); router.refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); } finally { setBusy(false); } }
  const titles = { course:'Add a course', courses:'My courses', plan:'Plan a session', planner:'Your planned sessions', log:'Log your learning', goal:'Set your daily target', link:'Add your course link', community:'Explore community', account:'Your account', 'edit-course':'Edit course', 'course-options':'Course options', 'archive-course':course?.archived_at ? 'Restore course' : 'Archive course' };
  return <ActionContext.Provider value={open}><div className={`dashboard-shell ${children ? variant ? `${variant}-shell` : section.startsWith("Planner") ? "planner-shell" : "" : "dashboard-home"}${sidebarCollapsed ? ' sidebar-collapsed' : ''}${sidebarWidth !== null ? ' sidebar-resized' : ''}${sidebarMotion ? ' sidebar-motion' : ''}`} style={sidebarWidth !== null ? { '--sidebar-custom-width': `${sidebarWidth}px` } as CSSProperties : undefined}><aside id="stride-dashboard-sidebar" className="dashboard-sidebar"><div className="sidebar-top"><Logo href={path('/dashboard')} /><button type="button" className="sidebar-toggle" onClick={toggleSidebar} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!sidebarCollapsed} aria-controls="stride-dashboard-navigation" title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{sidebarCollapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}</button></div><nav id="stride-dashboard-navigation" aria-label="Main navigation"><Link className={`nav-item ${section === "Dashboard" ? "active" : ""}`} aria-current={section === "Dashboard" ? "page" : undefined} aria-label="Dashboard" title={sidebarCollapsed ? 'Dashboard' : undefined} href={path("/dashboard")}><Icon name="house" /><span className="nav-label">Dashboard</span></Link><Link className={`nav-item ${section.startsWith("My Courses") ? "active" : ""}`} aria-current={section.startsWith("My Courses") ? "page" : undefined} aria-label="My Courses" title={sidebarCollapsed ? 'My Courses' : undefined} href={path("/courses")}><Icon name="book-open" /><span className="nav-label">My Courses</span></Link><Link className={`nav-item ${section.startsWith("Planner") ? "active" : ""}`} aria-current={section.startsWith("Planner") ? "page" : undefined} aria-label="Planner" title={sidebarCollapsed ? 'Planner' : undefined} href={path("/planner")}><Icon name="calendar-days" /><span className="nav-label">Planner</span></Link><Link className={`nav-item ${section.startsWith("Community") ? "active" : ""}`} aria-current={section.startsWith("Community") ? "page" : undefined} aria-label="Community" title={sidebarCollapsed ? 'Community' : undefined} href={path("/community")}><Icon name="users" /><span className="nav-label">Community</span></Link><Link className={`nav-item ${section.startsWith("Rankings") ? "active" : ""}`} aria-current={section.startsWith("Rankings") ? "page" : undefined} aria-label="Rankings" title={sidebarCollapsed ? 'Rankings' : undefined} href={path("/rankings")}><Icon name="trophy" /><span className="nav-label">Rankings</span></Link></nav><div className="sidebar-bottom"><Link className={`nav-item ${section.startsWith("Settings") ? "active" : ""}`} aria-current={section.startsWith("Settings") ? "page" : undefined} aria-label="Settings" title={sidebarCollapsed ? 'Settings' : undefined} href={path('/settings')}><Icon name="settings" /><span className="nav-label">Settings</span></Link><Link className={`nav-item account-button ${section.startsWith("Your account") ? "active" : ""}`} aria-current={section.startsWith("Your account") ? "page" : undefined} aria-label="Your account" title={sidebarCollapsed ? 'Your account' : undefined} href={path('/account')}><ProfileAvatar size={64} className="neutral-avatar" /><span className="nav-label">Your account</span></Link></div><div className="sidebar-resize-handle" role="separator" tabIndex={0} aria-label={sidebarCollapsed ? "Expand and resize sidebar" : "Resize sidebar"} aria-orientation="vertical" aria-controls="stride-dashboard-main" aria-valuemin={68} aria-valuemax={350} aria-valuenow={sidebarCollapsed ? 78 : sidebarWidth ?? 267} onPointerDown={beginSidebarResize} onPointerMove={moveSidebarResize} onPointerUp={endSidebarResize} onPointerCancel={endSidebarResize} onKeyDown={keySidebarResize} title="Drag to resize sidebar" /></aside>
    <div id="stride-dashboard-main" className="dashboard-main"><header className="dashboard-header"><Logo className="mobile-header-brand" href={path('/dashboard')} /><span className="dashboard-section-label">{section.startsWith("Community / ") ? <><Link href={path("/community")}>Community</Link><span className="community-breadcrumb-divider"> / </span>{section.slice(12)}</> : section.startsWith("Rankings / ") ? <><Link href={path("/rankings")}>Rankings</Link><span className="community-breadcrumb-divider"> / </span>{section.slice(11)}</> : section.startsWith("Your account / ") ? <><Link href={path("/account")}>Your account</Link><span className="community-breadcrumb-divider"> / </span>{section.slice(15)}</> : section.startsWith("Settings / ") ? <><Link href={path("/settings")}>Settings</Link><span className="community-breadcrumb-divider"> / </span>{section.slice(11)}</> : section}</span><div><NotificationBell /><ProfileMenu /></div></header>{children ?? <main className="dashboard-content">
      <section className="welcome-panel"><div><h1>Welcome to Stride.</h1><p>Your learning journey starts today.</p><span>You’re ready. Choose your first learning session.</span></div><Image src="/assets/screens/07-new-user-dashboard/spark-dashboard.png" width={1774} height={887} alt="Spark welcomes you to Stride" unoptimized loading="eager" /></section>
      <section className="progress-summaries" aria-label="Learning progress"><div><Artwork file="level-badge" className="stat-icon" /><span><strong>Level 1</strong><small>Your starting point</small></span></div><div><Artwork file="xp-spark" className="stat-icon" /><span><strong>{xp} XP</strong><small>{xp ? 'From your earned awards' : 'Daily targets earn XP'}</small></span></div><div><Artwork file="streak-flame" className="stat-icon" /><span><strong>{streak ? `${streak} day${streak === 1 ? '' : 's'} streak` : 'No streak yet'}</strong><small>{streak ? 'Keep your learning habit going' : 'Complete your first study day'}</small></span></div></section>
      <div className="dashboard-middle"><section className="dashboard-card course-card"><div className="card-heading"><h2>My course</h2><Link className="text-link" href={path("/courses")}>View all <Icon name="arrow-right" /></Link></div>{course ? <><div className="course-overview"><Artwork file="code-course-thumbnail" className="course-thumbnail" /><div><h3 title={course.title}>{course.title}</h3><p>{course.platform}</p><span className="course-status">{courseSessions.length ? 'In progress' : 'Not started'}</span></div></div><div className="course-progress"><span>{percentage !== null ? `${percentage}% logged` : courseSessions.length ? `${courseSessions.reduce((sum,s) => sum+s.actual_minutes,0)} minutes logged` : '0% logged'}</span><div className="progress-track" role="progressbar" aria-label="Course progress" aria-valuenow={percentage ?? 0} aria-valuemin={0} aria-valuemax={100}><div style={{ width:`${percentage ?? 0}%` }} /></div></div><div className="course-actions">{course.url ? <a className="primary-button" href={course.url} target="_blank" rel="noopener noreferrer"><Icon name="external-link" />Start learning</a> : <PrimaryButton onClick={() => open('link')}><Icon name="external-link" />Add course link</PrimaryButton>}<p className="platform-note">{course.url ? `Opens your course on ${course.platform}.` : 'Add a link to return to your course.'}</p><button className="text-link" onClick={() => open('log')}>Log progress</button></div></> : <div className="empty-course"><Icon name="book-open" /><h3>Your next chapter starts here.</h3><p>Add a course from Coursera or any other platform.</p><PrimaryButton onClick={() => open('course')}>Add a course</PrimaryButton></div>}</section>
      <section className="dashboard-card daily-goal-card"><div className="goal-heading"><h2>Today’s learning goal</h2><button className="goal-edit" aria-label="Adjust target" title="Adjust target" onClick={() => open('goal')}><Icon name="settings" /></button></div>{target ? <><div className="goal-summary" role="progressbar" aria-label="Daily learning goal" aria-valuenow={Math.min(todayMinutes,target)} aria-valuemin={0} aria-valuemax={target}><div className="goal-ring" aria-hidden="true" style={{ background:`conic-gradient(var(--stride-orange) ${Math.min(100,todayMinutes/target*100)}%, #e7e7f1 0)` }}><span aria-hidden="true" /></div><div><strong><span className="goal-value">{todayMinutes}</span><span className="goal-denominator"> / {target} min</span></strong><p>Your daily target: {target} minutes.</p></div></div><button className="outline-button" onClick={() => open(course ? 'plan' : 'course')}><Icon name="calendar-days" />Plan a session</button></> : <div className="empty-goal"><p>A little time makes room for progress.</p><PrimaryButton onClick={() => open('goal')}>Set a learning target</PrimaryButton></div>}</section></div>
      <section className="dashboard-card community-card"><div><h2>Learn with others</h2><p>Find people who share your interests.</p></div>{suggestions.map(topic => <div className="community-suggestion" key={topic.id}><span className={`community-icon ${topic.id === 'design' ? 'community-icon-design' : ''}`}>{topic.id === 'design' ? <Icon name="palette" /> : <Artwork file="community-users" />}</span><div><h3>{topic.label} learners</h3><p>{topic.id === 'design' ? 'Share ideas and keep learning' : 'Explore skills together'}</p><Link className="text-link" href={path(`/community${topic.id === "technology" ? "?field=Computer%20Science" : ""}`)}>Find study groups <Icon name="arrow-right" /></Link></div></div>)}</section>
    </main>}</div>
    <Dialog open={panel !== null} onOpenChange={isOpen => { if (!isOpen) setPanel(null); }}><DialogContent className={`learning-dialog${!children || section.startsWith("Planner") ? " dashboard-dialog" : ""}${panel === 'course' || panel === 'edit-course' ? " course-entry-dialog" : ""}`}><DialogTitle>{panel && titles[panel]}</DialogTitle><DialogDescription>{panel === 'course' ? 'Keep the course you’re learning in one place.' : panel === 'edit-course' ? 'Update the details of your course.' : panel === 'log' ? 'Record the minutes you actually studied and the units you completed.' : panel === 'community' ? 'Discover public study groups that share your interests.' : 'Make Stride fit your learning routine.'}</DialogDescription>
      {(panel === 'course' || panel === 'edit-course' || panel === 'goal' || panel === 'link' || panel === 'plan' || panel === 'log') && <form onSubmit={submit} noValidate>
        {(panel === 'course' || panel === 'edit-course') && <CourseFormFields key={`${panel}-${course?.id ?? 'new'}`} course={panel === 'edit-course' ? course : undefined} />}
        {panel === 'link' && <div className="field"><label htmlFor="course-url">Course link</label><input id="course-url" name="url" type="url" defaultValue={course?.url ?? ''} placeholder="https://…" required maxLength={2000} /></div>}
        {panel === 'edit-course' && <div className="field"><label htmlFor="course-total">Total units (optional)</label><input id="course-total" name="total_units" type="number" min="1" max="10000" defaultValue={course?.total_units ?? ''} /><p className="field-help">Enter the course total if you want to track a percentage.</p></div>}
        {panel === 'goal' && <div className="field"><label htmlFor="daily-target">Daily learning time</label><select name="minutes" id="daily-target" defaultValue={target ?? 30}>{targets.map(t => <option value={t.minutes} key={t.minutes}>{t.minutes} minutes</option>)}</select></div>}
        {(panel === 'plan' || panel === 'log') && <><div className="field"><label htmlFor="session-course">Course</label><select id="session-course" name="course_id" defaultValue={course?.id}>{data.courses.map(c => <option value={c.id} key={c.id}>{c.title}</option>)}</select></div><div className="field"><label htmlFor="session-topic">What will you study?</label><input id="session-topic" name="topic" placeholder="e.g. Variables and expressions" required maxLength={200} /></div>{panel === 'plan' && <div className="field"><label htmlFor="session-time">Date and time</label><input id="session-time" name="scheduled_at" type="datetime-local" required /><p className="field-help">Times shown in {data.profile.timezone}.</p></div>}<div className="field"><label htmlFor="session-minutes">{panel === 'log' ? 'Actual minutes studied' : 'Planned minutes'}</label><input id="session-minutes" name="minutes" type="number" min="1" max="480" required defaultValue={target ?? ""} /></div>{panel === 'log' && <div className="field"><label htmlFor="session-units">Units completed</label><input id="session-units" name="units" type="number" min="0" max="10000" required defaultValue={0} /><p className="field-help">Use 0 if you studied without completing a unit.</p></div>}</>}
        <ErrorMessage>{error}</ErrorMessage>{panel === 'course' || panel === 'edit-course' ? <footer className="course-form-actions"><button type="button" disabled={busy} onClick={() => setPanel(null)}>Cancel</button><PrimaryButton disabled={busy}>{busy ? 'Saving…' : panel === 'course' ? 'Add course' : 'Save changes'}</PrimaryButton></footer> : <PrimaryButton disabled={busy}>{busy ? 'Saving…' : panel === 'plan' ? 'Save session' : panel === 'log' ? 'Save learning' : 'Save'}</PrimaryButton>}
      </form>}
      {panel === 'course-options' && course && <div className="course-option-actions"><PrimaryButton onClick={() => open('edit-course', course.id)}>Edit course</PrimaryButton><button className="outline-button" onClick={() => open('archive-course', course.id)}>{course.archived_at ? 'Restore course' : 'Archive course'}</button></div>}
      {panel === 'archive-course' && course && <><p>{course.archived_at ? 'Return this course to your active list.' : 'Move this course to Archived. Your study history stays saved, and you can restore it later.'}</p><ErrorMessage>{error}</ErrorMessage><PrimaryButton disabled={busy} onClick={async () => { if (busy) return; setBusy(true); setError(''); try { await mutate({ action: 'archive-course', course_id: course.id, archived: !course.archived_at }); setPanel(null); } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); } finally { setBusy(false); } }}>{busy ? 'Saving…' : course.archived_at ? 'Restore course' : 'Archive course'}</PrimaryButton></>}
      {panel === 'courses' && <><ul className="saved-list">{data.courses.map(c => <li key={c.id}><strong>{c.title}</strong><span>{c.platform}</span>{c.url && <a className="text-link" href={c.url} target="_blank" rel="noopener noreferrer">Open course ↗</a>}</li>)}</ul>{!data.courses.length && <p>No courses added yet.</p>}<PrimaryButton onClick={() => open('course')}>Add a course</PrimaryButton></>}
      {panel === 'planner' && <><ul className="saved-list">{planned.map(s => <li key={s.id}><strong>{s.topic}</strong><span>{new Intl.DateTimeFormat('en',{dateStyle:'medium',timeStyle:'short',timeZone:data.profile.timezone}).format(new Date(s.scheduled_at))} · {s.planned_minutes} min</span></li>)}</ul>{!planned.length && <p>No sessions planned yet.</p>}<PrimaryButton onClick={() => open(course ? 'plan' : 'course')}>Plan a session</PrimaryButton></>}
      {panel === 'account' && <><p>{preview ? 'Browser preview' : data.profile.display_name}</p><p>Learning timezone: {data.profile.timezone}</p><ErrorMessage>{error}</ErrorMessage><PrimaryButton onClick={() => void logout()} disabled={busy}>Log out</PrimaryButton></>}
    </DialogContent></Dialog>
  </div></ActionContext.Provider>;
}
