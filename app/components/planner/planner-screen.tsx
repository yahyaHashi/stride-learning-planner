"use client";
import { sessionXP } from "@/lib/rankings/model";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dashboard,
  useLearningActions,
} from "@/components/dashboard/dashboard";
import { useLearning } from "@/components/learning/provider";
import {
  Icon,
  PrimaryButton,
  ErrorMessage,
} from "@/components/learning/primitives";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  targets,
  type LearningCourse,
  type LearningSession,
} from "@/lib/learning/model";
import { dayInZone, weekStart, shiftDay } from "@/lib/learning";
import {
  zonedFields,
  zonedTimestamp,
  sessionDate,
  sessionTime,
  repeatedSchedule,
  sessionStatus,
  type RepeatFrequency,
} from "@/lib/learning/planner";
const screen = "13-planner";
function PlannerIcon({ name }: { name: string }) {
  return (
    <Icon
      name={name}
      screen={
        name === "hourglass" ||
        name === "notebook-pen" ||
        name === "repeat" ||
        name === "pencil" ||
        name === "external-link" ||
        name === "arrow-left"
          ? "16-planned-session-details"
          : name === "x"
            ? "15-planner-scheduled"
            : name === "clock"
              ? "14-plan-a-session"
              : screen
      }
    />
  );
}
function Support({
  detail = false,
  form = false,
  illustration = true,
}: {
  detail?: boolean;
  form?: boolean;
  illustration?: boolean;
}) {
  return (
    <aside className="planner-support">
      {illustration && <Image
        src="/assets/screens/13-planner/spark-calendar.png"
        width={1536}
        height={1024}
        alt="Spark holding a learning calendar"
        unoptimized
      />}
      <h2>
        {detail
          ? "A plan you can make your own."
          : form
            ? "Give curiosity a place in your day."
            : "A little space for curiosity."}
      </h2>
      {!form && (
        <p>
          {detail
            ? "Change the time whenever you need."
            : "Your plan can change with you."}
        </p>
      )}
    </aside>
  );
}
function CourseIdentity({ course }: { course?: LearningCourse }) {
  return (
    <div className="planner-course">
      <Image
        src="/assets/screens/16-planned-session-details/ui/code-course-thumbnail.svg"
        width={104}
        height={88}
        alt=""
        unoptimized
      />
      <div>
        <h3>{course?.title ?? "Choose a course"}</h3>
        <p>{course?.platform ?? "Your saved course"}</p>
      </div>
    </div>
  );
}
function SessionRows({
  session,
  zone,
}: {
  session: LearningSession;
  zone: string;
}) {
  return (
    <div className="planner-session-rows">
      <p>
        <PlannerIcon name="calendar-days" />
        {sessionDate(session, zone)}
      </p>
      <p>
        <PlannerIcon name="clock" />
        {sessionTime(session, zone)}
      </p>
      <p>
        <PlannerIcon name="hourglass" />
        {session.planned_minutes} minutes
      </p>
      <p>
        <PlannerIcon name="notebook-pen" />
        {session.topic}
      </p>
    </div>
  );
}
export function PlannerScreen() {
  return (
    <Dashboard section="Planner">
      <PlannerWeek />
    </Dashboard>
  );
}
function PlannerWeek() {
  const { data, path } = useLearning(),
    actions = useLearningActions(),
    params = useSearchParams();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const zone = data.profile.timezone,
    today = dayInZone(zone, new Date(now)),
    requested = params.get("date");
  const [start, setStart] = useState(() =>
    weekStart(
      requested &&
        /^\d{4}-\d{2}-\d{2}$/.test(requested) &&
        Number.isFinite(Date.parse(requested))
        ? requested
        : today,
    ),
  );
  const [notice, setNotice] = useState(params.get("saved") === "1");
  const pending = data.sessions
    .filter((s) => !s.completed_at && sessionStatus(s, now) !== "expired")
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  const visible = data.sessions.filter((s) => {
    const day = dayInZone(zone, new Date(s.scheduled_at));
    return day >= start && day < shiftDay(start, 7);
  });
  const next = pending[0];
  const range = `${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${start}T12:00:00Z`))} – ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${shiftDay(start, 6)}T12:00:00Z`))}`;
  return (
    <main className="planner-page planner-week">
      <div className="planner-hero">
        <div>
          <h1>Make room for learning.</h1>
          <p>Plan sessions that fit your week.</p>
        </div>
        <Link className="primary-button" href={path("/planner/new")}>
          <PlannerIcon name="plus" />
          Plan a session
        </Link>
      </div>
      <PlannerTabs />
      <div className="planner-summary">
        <PlannerIcon name="calendar-days" />
        <span>
          <strong>{pending.length}</strong>{" "}
          {pending.length === 1 ? "session" : "sessions"} planned
        </span>
        <span className="planner-target">
          Your daily target:{" "}
          <b>
            {data.profile.daily_goal_minutes
              ? `${data.profile.daily_goal_minutes} minutes`
              : "Not set"}
          </b>
        </span>
        <button className="text-link" onClick={() => actions("goal")}>
          {data.profile.daily_goal_minutes ? "Edit target" : "Set target"}
        </button>
      </div>
      <div className="planner-columns">
        <section className="planner-calendar planner-card">
          {notice && (
            <div className="planner-notice" role="status">
              {Number(params.get("count")) > 1 ? "Sessions scheduled" : "Session scheduled"}
              <button
                aria-label="Dismiss confirmation"
                onClick={() => setNotice(false)}
              >
                <PlannerIcon name="x" />
              </button>
            </div>
          )}
          <div className="planner-calendar-heading">
            <h2>{range}</h2>
            <div>
              <button
                aria-label="Previous week"
                onClick={() => setStart(shiftDay(start, -7))}
              >
                <PlannerIcon name="chevron-left" />
              </button>
              <button onClick={() => setStart(weekStart(today))}>Today</button>
              <button
                aria-label="Next week"
                onClick={() => setStart(shiftDay(start, 7))}
              >
                <PlannerIcon name="chevron-right" />
              </button>
            </div>
            <span className="planner-view">Week</span>
          </div>
          <div className="planner-grid">
            {Array.from({ length: 7 }, (_, i) => {
              const date = shiftDay(start, i),
                sessions = visible.filter(
                  (s) => dayInZone(zone, new Date(s.scheduled_at)) === date,
                );
              return (
                <div
                  key={date}
                  className={`planner-day ${date === today ? "is-today" : ""}`}
                >
                  <Link
                    className="planner-day-heading"
                    href={path(`/planner/new?date=${date}`)}
                    aria-label={`Plan a session on ${date}`}
                  >
                    <span>
                      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
                    </span>
                    <span>{Number(date.slice(-2))}</span>
                    {date === today && <small>Today</small>}
                  </Link>
                  <div className="planner-day-events">
                    {sessions.map((s) => (
                      <Link
                        className={`planner-event planner-event-${sessionStatus(s, now)}`}
                        key={s.id}
                        href={path(`/planner/${s.id}`)}
                      >
                        <span>
                          {new Intl.DateTimeFormat("en-US", {
                            timeZone: zone,
                            hour: "numeric",
                            minute: "2-digit",
                          }).format(new Date(s.scheduled_at))}
                        </span>
                        <strong>
                          {data.courses.find((c) => c.id === s.course_id)
                            ?.title ?? "Course"}
                        </strong>
                        <span>{s.planned_minutes} min{sessionStatus(s, now) === "expired" ? " · Expired" : s.completed_at ? " · Completed" : ""}</span>
                      </Link>
                    ))}
                    <Link
                      className="planner-day-add"
                      aria-label={`Add session on ${date}`}
                      href={path(`/planner/new?date=${date}`)}
                    />
                  </div>
                </div>
              );
            })}
            {!visible.length && (
              <div className="planner-empty">
                <Image
                  src="/assets/screens/13-planner/ui/calendar-state.svg"
                  width={98}
                  height={98}
                  alt=""
                  unoptimized
                />
                <h3>Your week is open.</h3>
                <p>Choose a day to plan your first session.</p>
              </div>
            )}
          </div>
          <footer>
            <span>
              {visible.length
                ? "Select a session to view or edit it."
                : "Select a day to add a session."}
            </span>
            <span>{zone}</span>
          </footer>
        </section>
        <div className="planner-side">
          <section className="planner-up-next planner-card">
            <h2>Up next</h2>
            {next ? (
              <>
                <span className="planner-status">{next && sessionStatus(next, now) === "due" ? "Ready to start" : "Scheduled"}</span>
                <CourseIdentity
                  course={data.courses.find((c) => c.id === next.course_id)}
                />
                <SessionRows session={next} zone={zone} />
                <div className="planner-up-actions">
                  <Link
                    className="outline-button"
                    href={path(`/planner/${next.id}`)}
                  >
                    View session
                  </Link>
                  <Link
                    className="text-link"
                    href={path(`/planner/${next.id}/edit`)}
                  >
                    Edit session
                  </Link>
                </div>
              </>
            ) : (
              <div className="planner-up-empty">
                <Image
                  src="/assets/screens/13-planner/ui/clock-state.svg"
                  width={76}
                  height={76}
                  alt=""
                  unoptimized
                />
                <h3>Nothing scheduled yet</h3>
                <p>
                  Your next planned session
                  <br />
                  will appear here.
                </p>
              </div>
            )}
          </section>
          <Support illustration={false} />
        </div>
      </div>
    </main>
  );
}
export function PlanSessionScreen({ sessionId }: { sessionId?: string }) {
  return (
    <Dashboard
      section={`Planner / ${sessionId ? "Edit session" : "Plan a session"}`}
    >
      <PlanForm sessionId={sessionId} />
    </Dashboard>
  );
}
function PlanForm({ sessionId }: { sessionId?: string }) {
  const { data, path, mutate } = useLearning(),
    router = useRouter(),
    params = useSearchParams();
  const original = data.sessions.find(s => s.id === params.get("reschedule")),
    existing = data.sessions.find((s) => s.id === sessionId),
    courses = data.courses.filter(
      (c) => !c.archived_at || c.id === existing?.course_id,
    ),
    zone = data.profile.timezone;
  const fields = existing
    ? zonedFields(existing.scheduled_at, zone)
    : { date: params.get("date") ?? dayInZone(zone), time: "19:00" };
  const [courseId, setCourseId] = useState(
      existing?.course_id ?? original?.course_id ?? courses.find(c => c.id === params.get("course"))?.id ?? courses[0]?.id ?? "",
    ),
    [date, setDate] = useState(fields.date),
    [time, setTime] = useState(fields.time),
    [minutes, setMinutes] = useState(
      existing?.planned_minutes ?? original?.planned_minutes ?? data.profile.daily_goal_minutes ?? 30,
    ),
    [topic, setTopic] = useState(existing?.topic ?? original?.topic ?? ""),
    [repeat, setRepeat] = useState<"none" | RepeatFrequency>("none"),
    [repeatCount, setRepeatCount] = useState(4),
    [repeatIds] = useState(() => Array.from({ length: 12 }, () => crypto.randomUUID())),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [id] = useState(() => crypto.randomUUID());
  const course = courses.find((c) => c.id === courseId);
  let repeatStamps: string[] = [];
  try { if (repeat !== "none") repeatStamps = repeatedSchedule(zonedTimestamp(date, time, zone), zone, repeat, repeatCount); } catch {}
  let glance: LearningSession | null = null;
  try {
    glance = {
      id: "",
      course_id: courseId,
      topic: topic || "Course study",
      scheduled_at: repeatStamps[0] ?? zonedTimestamp(date, time, zone),
      planned_minutes: minutes,
      completed_at: null,
      actual_minutes: 0,
      completed_units: 0,
      completed_date: null,
    };
  } catch {}
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      if (!course) throw new Error("Add a course before planning a session.");
      const stamp = zonedTimestamp(date, time, zone);
      if (Date.parse(stamp) < Date.now())
        throw new Error("Choose a future date and start time.");
      const common = { course_id: courseId, topic: topic.trim() || "Course study", scheduled_at: stamp, minutes };
      if (!sessionId && repeat !== "none") {
        const occurrences = repeatedSchedule(stamp, zone, repeat, repeatCount);
        await mutate({ action: "plan-series", ...common, frequency: repeat, ids: repeatIds.slice(0, repeatCount) });
        router.push(path(`/planner?date=${zonedFields(occurrences[0], zone).date}&saved=1&count=${repeatCount}`));
      } else {
        await mutate({ action: sessionId ? "edit-plan" : "plan", id: sessionId ?? id, ...common });
        router.push(path(`/planner?date=${date}&saved=1`));
      }
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Your session could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (sessionId && (!existing || existing.completed_at))
    return (
      <main className="planner-page">
        <Link className="text-link" href={path("/planner")}>
          Back to Planner
        </Link>
        <h1>Session unavailable.</h1>
        <p>This session has already been completed or removed.</p>
      </main>
    );
  return (
    <main className="planner-page planner-form-page">
      <Link className="planner-back" href={path("/planner")}>
        <PlannerIcon name="arrow-left" />
        Back to Planner
      </Link>
      <h1>
        {sessionId ? "Edit your learning session." : "Plan your next session."}
      </h1>
      <p className="planner-subtitle">Choose a time that works for you.</p>
      <div className="planner-form-columns">
        <form
          className="planner-form planner-card"
          onSubmit={submit}
          noValidate
        >
          <div className="field">
            <label htmlFor="planner-course">Course</label>
            {courses.length ? (
              <div className="planner-course-select">
                <Image
                  src="/assets/screens/16-planned-session-details/ui/code-course-thumbnail.svg"
                  width={40}
                  height={40}
                  alt=""
                  unoptimized
                />
                <div>
                  <select
                    id="planner-course"
                    disabled={!!sessionId}
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <span>{course?.platform}</span>
                </div>
              </div>
            ) : (
              <Link className="outline-button" href={path("/courses")}>
                Add a course
              </Link>
            )}
          </div>
          <div className="planner-date-row">
            <div className="field">
              <label htmlFor="planner-date">Date</label>
              <input
                type="date"
                id="planner-date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="planner-time">Start time</label>
              <input
                type="time"
                id="planner-time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
              <p className="field-help">Times shown in {zone}</p>
            </div>
          </div>
          <fieldset>
            <legend>Session length</legend>
            <div className="planner-lengths">
              {targets.map((t) => (
                <label
                  key={t.minutes}
                  className={minutes === t.minutes ? "selected" : ""}
                >
                  <input
                    type="radio"
                    name="length"
                    value={t.minutes}
                    checked={minutes === t.minutes}
                    onChange={() => setMinutes(t.minutes)}
                  />
                  {t.minutes} min
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field">
            <label htmlFor="planner-focus">
              Session focus <span>(optional)</span>
            </label>
            <input
              id="planner-focus"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              maxLength={200}
              placeholder="e.g. Practise Python basics"
            />
          </div>
          {!sessionId && <div className="planner-repeat-settings">
            <div className="field">
              <label htmlFor="planner-repeat">Repeat</label>
              <select id="planner-repeat" value={repeat} onChange={event => setRepeat(event.target.value as "none" | RepeatFrequency)}>
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekdays">Every weekday (Mon–Fri)</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
            {repeat !== "none" && <div className="field planner-repeat-count">
              <label htmlFor="planner-repeat-count">Number of sessions</label>
              <select id="planner-repeat-count" value={repeatCount} onChange={event => setRepeatCount(Number(event.target.value))} aria-describedby="planner-repeat-help">
                {Array.from({ length: 11 }, (_, index) => index + 2).map(count => <option key={count} value={count}>{count} sessions</option>)}
              </select>
              <p id="planner-repeat-help" className="field-help">Creates {repeatCount} individual sessions at the same local time. You can edit or cancel each one separately.</p>
              {repeatStamps.length > 0 && <p className="field-help">{new Intl.DateTimeFormat("en-GB", { timeZone: zone, day: "numeric", month: "short" }).format(new Date(repeatStamps[0]))} – {new Intl.DateTimeFormat("en-GB", { timeZone: zone, day: "numeric", month: "short", year: "numeric" }).format(new Date(repeatStamps.at(-1)!))}</p>}
            </div>}
          </div>}
          <ErrorMessage>{error}</ErrorMessage>
          <div className="planner-form-actions">
            <PrimaryButton disabled={busy || !courses.length}>
              {busy
                ? "Saving…"
                : sessionId
                  ? "Save changes"
                  : repeat !== "none" ? `Schedule ${repeatCount} sessions` : "Schedule session"}
            </PrimaryButton>
            <Link className="text-link" href={path("/planner")}>
              Cancel
            </Link>
          </div>
        </form>
        <div className="planner-side">
          <section className="planner-glance planner-card">
            <h2>Your session at a glance</h2>
            <CourseIdentity course={course} />
            {glance ? (
              <SessionRows session={glance} zone={zone} />
            ) : (
              <p>Choose a date and time to preview your session.</p>
            )}
          </section>
          <Support form />
        </div>
      </div>
    </main>
  );
}
export function PlannedSessionScreen({ sessionId }: { sessionId: string }) {
  return (
    <Dashboard section="Planner / Session details">
      <SessionDetails sessionId={sessionId} />
    </Dashboard>
  );
}
function SessionDetails({ sessionId }: { sessionId: string }) {
  const { data, path, mutate } = useLearning(),
    router = useRouter(),
    actions = useLearningActions();
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => { const interval = window.setInterval(() => setClock(Date.now()), 60000); return () => window.clearInterval(interval); }, []);
  const session = data.sessions.find((s) => s.id === sessionId),
    course = data.courses.find((c) => c.id === session?.course_id),
    zone = data.profile.timezone;
  const [cancel, setCancel] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  if (!session)
    return (
      <main className="planner-page">
        <Link className="planner-back" href={path("/planner")}>
          Back to Planner
        </Link>
        <h1>Session unavailable.</h1>
        <p>It may have been cancelled.</p>
      </main>
    );
  const status = sessionStatus(session, clock);
  const past = status === "expired" || status === "completed";
  return (
    <main className="planner-page planner-detail-page">
      <Link className="planner-back" href={path("/planner")}>
        <PlannerIcon name="arrow-left" />
        Back to Planner
      </Link>
      <h1>{past ? "Session summary." : "Your next learning session."}</h1>
      <p className="planner-subtitle">{status === "expired" ? "The planned time has passed. No learning was logged." : status === "completed" ? "Your saved learning record." : "A little time set aside for curiosity."}</p>
      <div className="planner-detail-columns">
        <ScrollArea type="always" className="planner-session-scroll" viewportProps={{ tabIndex: 0, role: "region", "aria-label": "Session details content" }}>
          <section className="planner-details planner-card">
            <span className={`planner-status planner-status-${status}`}>
              {status === "completed" ? "Completed" : status === "expired" ? "Expired" : status === "due" ? "Ready to start" : "Scheduled"}
            </span>
            <CourseIdentity course={course} />
            {past && <SessionOutcome session={session} />}
            {past && <div className="planner-form-actions">{course && !course.archived_at && <Link className="primary-button" href={path(`/planner/new?reschedule=${session.id}`)}>{status === "expired" ? "Plan again" : "Plan next session"}</Link>}<Link className="text-link" href={path("/planner/history")}>View session history</Link></div>}
          <div className="planner-course-links">
            {course?.url ? (
              <a
                className="text-link"
                href={course.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <PlannerIcon name="external-link" />
                Open course on {course.platform}
              </a>
            ) : (
              <button
                className="text-link"
                onClick={() => actions("link", course?.id)}
              >
                Add course link
              </button>
            )}
            {course && !course.archived_at && !past && Date.parse(session.scheduled_at) <= clock && (
              <Link className="text-link" href={path(`/study/${course.id}?session=${session.id}`)}>Start study session</Link>
            )}
            {course && (
              <Link className="text-link" href={path(`/courses/${course.id}`)}>
                View course details
              </Link>
            )}
          </div>
            <dl>
              <div>
                <PlannerIcon name="calendar-days" />
                <dt>Date</dt>
                <dd>{sessionDate(session, zone)}</dd>
              </div>
              <div>
                <PlannerIcon name="clock" />
                <dt>Time</dt>
                <dd>
                  {sessionTime(session, zone)}
                  <small>{zone}</small>
                </dd>
              </div>
              <div>
                <PlannerIcon name="hourglass" />
                <dt>Duration</dt>
                <dd>{session.planned_minutes} minutes</dd>
              </div>
              <div className="planner-focus-row">
                <PlannerIcon name="notebook-pen" />
                <dt>Session focus</dt>
                <dd>{session.topic}</dd>
              </div>
              <div>
                <PlannerIcon name="repeat" />
                <dt>Schedule</dt>
                <dd>Individual session</dd>
              </div>
            </dl>
            {!past && (
              <div className="planner-form-actions">
                <Link
                  className="primary-button"
                  href={path(`/planner/${session.id}/edit`)}
                >
                  <PlannerIcon name="pencil" />
                  Edit session
                </Link>
                <button
                  className="text-link planner-cancel"
                  onClick={() => {
                    setError("");
                    setCancel(true);
                  }}
                >
                  Cancel session
                </button>
              </div>
            )}
          </section>
        </ScrollArea>
        <div className="planner-side">
          <Support detail />
          <section className="planner-week-note planner-card">
            <PlannerIcon name="calendar-days" />
            <div>
              <h2>Part of your week</h2>
              <p>This session is saved in your Planner.</p>
              <Link
                className="text-link"
                href={path(
                  `/planner?date=${dayInZone(zone, new Date(session.scheduled_at))}`,
                )}
              >
                View in Planner <PlannerIcon name="chevron-right" />
              </Link>
            </div>
          </section>
        </div>
      </div>
      <Dialog open={cancel} onOpenChange={setCancel}>
        <DialogContent className="learning-dialog dashboard-dialog">
          <DialogTitle>Cancel this session?</DialogTitle>
          <DialogDescription>
            The planned session will be removed from your Planner. Your
            completed learning stays saved.
          </DialogDescription>
          <ErrorMessage>{error}</ErrorMessage>
          <PrimaryButton
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await mutate({ action: "cancel-plan", id: session.id });
                router.push(path("/planner"));
              } catch (e) {
                setError(e instanceof Error ? e.message : "Try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Cancelling…" : "Confirm cancellation"}
          </PrimaryButton>
          <button className="text-link" onClick={() => setCancel(false)}>
            Keep session
          </button>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function PlannerTabs({ history = false }: { history?: boolean }) {
  const { path } = useLearning();
  return <nav className="planner-tabs" aria-label="Planner views"><Link href={path('/planner')} aria-current={!history ? 'page' : undefined}>Planner</Link><Link href={path('/planner/history')} aria-current={history ? 'page' : undefined}>Session history</Link></nav>;
}
function SessionOutcome({ session }: { session: LearningSession }) {
  const { data } = useLearning();
  const completed = !!session.completed_at;
  return <section className="session-outcome" aria-label="Session outcome"><dl>
    <div><dt>Planned</dt><dd>{session.planned_minutes} min</dd></div>
    <div><dt>Studied</dt><dd>{completed ? session.actual_minutes : 0} min</dd></div>
    <div><dt>Units completed</dt><dd>{completed ? session.completed_units : 0}</dd></div>
    <div><dt>XP earned</dt><dd>{completed ? sessionXP(data,session.id) : 0} XP</dd></div>
  </dl>{completed && <p>Units are logged by you. Module XP requires a platform-confirmed completion.</p>}{completed && <p>Saved {new Intl.DateTimeFormat("en-GB", { timeZone:data.profile.timezone, dateStyle:"medium", timeStyle:"short" }).format(new Date(session.completed_at!))}</p>}{completed && session.reflection && <p>{session.reflection}</p>}{!completed && <p>No progress or XP earned. You can make a new plan whenever you’re ready.</p>}</section>;
}
export function SessionHistoryScreen() {
  const { data, path } = useLearning();
  const [now, setNow] = useState(() => Date.now());
  const [filter, setFilter] = useState('all');
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 30000); return () => window.clearInterval(timer); }, []);
  const records = data.sessions.filter(s => s.completed_at || sessionStatus(s, now) === 'expired').sort((a, b) => Date.parse(b.completed_at ?? b.scheduled_at) - Date.parse(a.completed_at ?? a.scheduled_at));
  const shown = records.filter(s => filter === 'all' || sessionStatus(s, now) === filter);
  const completed = records.filter(s => s.completed_at);
  return <Dashboard section="Planner / Session history"><main className="planner-page planner-history">
    <header className="history-heading"><div><h1>Session history.</h1><p>Your completed sessions and the plans whose time has passed.</p></div><Link className="primary-button" href={path('/planner/new')}>Plan a session</Link></header>
    <PlannerTabs history />
    <section className="history-totals" aria-label="Learning totals"><span><b>{completed.length}</b> completed</span><span><b>{records.length - completed.length}</b> expired</span><span><b>{completed.reduce((sum, s) => sum + s.actual_minutes, 0)}</b> minutes studied</span></section>
    <div className="history-filters" role="group" aria-label="Filter session history">{[['all', 'All'], ['completed', 'Completed'], ['expired', 'Expired']].map(([value, label]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}</div>
    {!shown.length ? <section className="history-empty"><h2>{records.length ? 'No sessions in this view.' : 'Your history starts with your first session.'}</h2><p>Completed sessions appear here after you save them. Unfinished plans appear as expired after their end time.</p></section> : <ol className="history-list">{shown.map(session => {
      const status = sessionStatus(session, now);
      const course = data.courses.find(c => c.id === session.course_id);
      return <li key={session.id}><Link href={path(`/planner/${session.id}`)} className="history-row"><div className="history-row-title"><span className={`planner-status planner-status-${status}`}>{status === 'completed' ? 'Completed' : 'Expired'}</span><h2>{course?.title ?? 'Course'}</h2><p>{session.topic}</p></div><div className="history-row-facts"><span>{sessionDate(session, data.profile.timezone)}</span><span>{sessionTime(session, data.profile.timezone)}</span><span>{session.completed_at ? `${session.actual_minutes} min studied · ${session.completed_units} units` : 'No learning logged · 0 XP'}</span></div><span className="history-summary-link">View summary →</span></Link></li>;
    })}</ol>}
  </main></Dashboard>;
}
