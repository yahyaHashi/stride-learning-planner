'use client';
import { useEffect, useState, useRef, useTransition, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLearning } from '@/components/learning/provider';
import { SplitLayout, Icon, PrimaryButton, ErrorMessage } from '@/components/learning/primitives';
import { topics, goals, targets, steps, nextLearningPath, type Step } from '@/lib/learning/model';
import { onboardingSchema } from '@/lib/validation/onboarding';
import { learningPlatforms } from '@/lib/learning/platforms';

const screens = [
  { screen: '03-onboarding-interests', illustration: 'spark-curiosity', heading: <>What would you like<br />to learn?</>, subtitle: 'Choose the topics that spark your curiosity.', helper: 'Pick one or more. You can change these later.', caption: <>Follow your curiosity.</> },
  { screen: '04-onboarding-goal', illustration: 'spark-goal', heading: <>What’s your<br />learning goal?</>, subtitle: 'Tell us what brings you here.', helper: 'Choose one. You can change it later.', caption: <>Give your curiosity<br />direction.</> },
  { screen: '05-onboarding-study-time', illustration: 'spark-study-clock', heading: 'Make time for learning', subtitle: 'How much time can you set aside?', helper: 'Choose a daily goal that fits your routine.', caption: <>Find your<br />learning rhythm.</> },
  { screen: '06-onboarding-first-course', illustration: 'spark-bookshelf', heading: 'Add your first course', subtitle: 'Bring the course you’re learning into Stride.', helper: 'From Coursera or any other platform.', caption: <>A new chapter<br />starts here.</> },
];
export function OnboardingScreen({ step }: { step: Step }) {
  const index = steps.indexOf(step), definition = screens[index];
  const { data, ready, path, saveOnboarding, skipOnboardingPreferences } = useLearning();
  const router = useRouter();
  const [selectedTopics, setTopics] = useState(data.profile.interests);
  const [goal, setGoal] = useState(data.profile.learning_goal);
  const [minutes, setMinutes] = useState(data.profile.daily_goal_minutes);
  const [platform, setPlatform] = useState('Coursera');
  const [saving, setBusy] = useState(false), [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const [skipping, setSkipping] = useState(false);
  const submitting = useRef(false);
  const busy = saving || pending;
  const navigate = (route: string) => startTransition(() => router.push(path(route)));
  // Mount only once after preview storage is hydrated (the preview route gates children).
  useEffect(() => { if (ready && index > data.profile.onboarding_step) router.replace(path(nextLearningPath(data.profile.onboarding_step))); }, [ready,index,data.profile.onboarding_step,path,router]);
  async function save(input: unknown) {
    if (busy || submitting.current) return;
    setSkipping(false); setError('');
    const result = onboardingSchema.safeParse(input);
    if (!result.success) { setError(result.error.issues[0].message); return; }
    submitting.current = true; setBusy(true);
    try { await saveOnboarding(result.data); navigate(nextLearningPath(index + 1)); } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); } finally { submitting.current = false; setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (index === 0) { void save({ step: 1, interests: selectedTopics }); return; }
    if (index === 1) { void save({ step: 2, learning_goal: goal }); return; }
    if (index === 2) { void save({ step: 3, daily_goal_minutes: minutes }); return; }
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    void save({ step: 4, course: { title: fields.title, platform: platform === 'Other' ? fields.custom_platform : platform, url: fields.url } });
  }
  function radioKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=radio]'));
    const current = buttons.indexOf(event.target as HTMLButtonElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (current + (['ArrowDown','ArrowRight'].includes(event.key) ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next]?.focus(); buttons[next]?.click();
  }
  async function skip() {
    if (busy || submitting.current) return;
    submitting.current = true;
    setError(''); setSkipping(true); setBusy(true);
    try {
      if (index === 3) {
        await saveOnboarding({ step: 4, course: null });
        navigate('/dashboard');
      } else {
        navigate(await skipOnboardingPreferences());
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Please try again.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return <SplitLayout {...definition} homeRoute={path('/sign-up')}>
    {index < 3 && <button className="skip-link" disabled={busy} onClick={() => void skip()}>{busy && skipping ? 'Skipping…' : 'Skip to course'}</button>}
    <div className={`onboarding-content onboarding-${step}`}><p className="step-label">Step {index + 1} of 4</p><h1>{definition.heading}</h1><p className="onboarding-subtitle">{definition.subtitle}</p><p className="onboarding-helper">{definition.helper}</p>
      <form onSubmit={submit} noValidate>
        {index === 0 && <><div className="topic-grid" aria-label="Learning interests">{topics.map(topic => <button type="button" key={topic.id} className={`choice-card ${selectedTopics.includes(topic.id) ? 'selected' : ''}`} aria-pressed={selectedTopics.includes(topic.id)} onClick={() => setTopics(selectedTopics.includes(topic.id) ? selectedTopics.filter(id => id !== topic.id) : [...selectedTopics,topic.id])}><Icon name={topic.icon} screen={definition.screen} /><span>{topic.label}</span><span className="selection-indicator" aria-hidden="true">{selectedTopics.includes(topic.id) && '✓'}</span></button>)}</div><p className="selection-count" aria-live="polite">{selectedTopics.length} {selectedTopics.length === 1 ? 'topic' : 'topics'} selected</p></>}
        {index === 1 && <div className="choice-list" role="radiogroup" onKeyDown={radioKey} aria-label="Learning goal">{goals.map((item,i) => <button type="button" role="radio" tabIndex={goal === item.id || !goal && i === 0 ? 0 : -1} aria-checked={goal === item.id} key={item.id} className={`choice-card ${goal === item.id ? 'selected' : ''}`} onClick={() => setGoal(item.id)}><Icon name={item.icon} screen={item.icon === 'business' ? '03-onboarding-interests' : definition.screen} /><span><strong>{item.label}</strong><small>{item.detail}</small></span><span className="selection-indicator" aria-hidden="true">{goal === item.id && '✓'}</span></button>)}</div>}
        {index === 2 && <><div className="choice-list" role="radiogroup" onKeyDown={radioKey} aria-label="Daily study time">{targets.map((item,i) => <button type="button" role="radio" tabIndex={minutes === item.minutes || !minutes && i === 0 ? 0 : -1} aria-checked={minutes === item.minutes} key={item.minutes} className={`choice-card ${minutes === item.minutes ? 'selected' : ''}`} onClick={() => setMinutes(item.minutes)}><Icon name="clock" screen={definition.screen} /><span><strong>{item.minutes} minutes</strong><small>{item.detail}</small></span><span className="selection-indicator" aria-hidden="true">{minutes === item.minutes && '✓'}</span></button>)}</div><p className="time-reassurance">Start small. You can adjust your goal anytime.</p></>}
        {index === 3 && <div className="course-form"><div className="field"><label htmlFor="title">Course name</label><input id="title" name="title" placeholder="e.g. Introduction to Python" maxLength={200} required /></div><div className="field"><label htmlFor="platform">Learning platform</label><select id="platform" name="platform" value={platform} onChange={e => setPlatform(e.target.value)}>{[...learningPlatforms,'Other'].map(item => <option key={item}>{item}</option>)}</select>{platform === 'Other' && <><label htmlFor="custom_platform" className="sr-only">Platform name</label><input id="custom_platform" name="custom_platform" placeholder="Platform name" maxLength={80} required /></>}</div><div className="field optional-course-link"><label htmlFor="url">Course link <span>(optional)</span></label><input id="url" name="url" type="url" placeholder="Paste your course link" maxLength={2000} /></div><p className="course-note"><Icon name="external-link" screen={definition.screen} />Learn on your platform. Track your progress here.</p></div>}
        <ErrorMessage>{error}</ErrorMessage>
        <PrimaryButton disabled={busy || index === 0 && selectedTopics.length === 0 || index === 1 && !goal || index === 2 && !minutes} type="submit">{busy ? skipping ? 'Please wait…' : 'Saving…' : index === 3 ? 'Add course & finish' : 'Continue'}</PrimaryButton>
      </form>
      {index === 0 ? <p className="onboarding-footer">Your interests help us make Stride feel like you.</p> : <>{index === 3 && <button className="later-link" onClick={() => void skip()} disabled={busy}>{busy && skipping ? 'Opening dashboard…' : 'I’ll add a course later'}</button>}<Link href={path(`/onboarding/${steps[index - 1]}`)} className="back-link">← Back</Link></>}
    </div>
  </SplitLayout>;
}
