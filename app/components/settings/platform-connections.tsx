'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useLearning } from '@/components/learning/provider';
import type { ConnectionSummary } from '@/lib/integrations/model';
import styles from './platform-connections.module.css';

const platforms = [
  { id: 'coursera', name: 'Coursera', status: 'Access required', detail: 'Automatic progress needs approved Coursera access and module completion data.' },
  { id: 'udemy', name: 'Udemy', status: 'Access required', detail: 'Business integration access needs approval. Personal course progress is logged by you.' },
  { id: 'openai-academy', name: 'OpenAI Academy', status: 'Manual tracking', detail: 'Add a course link and log your learning in Stride.' },
  { id: 'claude-academy', name: 'Claude Academy', status: 'Manual tracking', detail: 'Add a course link and log your learning in Stride.' },
  { id: 'youtube', name: 'YouTube', status: 'Manual tracking', detail: 'Save videos or playlists as course links. Playback tracking is not connected.' },
];
const labels: Record<ConnectionSummary['status'], string> = { connected: 'Connected', paused: 'Paused', error: 'Sync needs attention', disconnected: 'Disconnected' };

export function PlatformConnections({ connections = [] }: { connections?: ConnectionSummary[] }) {
  const { path, preview } = useLearning();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function disconnect(id: string) {
    setBusy(id); setMessage(''); setError('');
    try {
      if (preview) throw new Error('Platform connections are only available in your signed-in account.');
      const response = await fetch('/api/integrations', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      if (!response.ok) throw new Error('Could not disconnect. Refresh and try again.');
      setMessage('Sync stopped. Saved learning records are kept. You can also revoke access in your platform account.');
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not disconnect. Please try again.'); }
    finally { setBusy(null); }
  }

  return <div className={styles.content}>
    <header className={styles.intro}><h2>Your learning, with a clear source.</h2><p>Keep courses from different platforms together and understand where your progress comes from.</p></header>
    <section className={styles.current} aria-labelledby="current-tracking-heading">
      <span className={styles.source}>Logged by you</span>
      <h3 id="current-tracking-heading">You’re in control of your progress.</h3>
      <p>For now, log the time you studied and the units you completed after each session. Opening a course link does not sync its progress.</p>
      <Link href={path('/courses')}>Go to My Courses <span aria-hidden="true">→</span></Link>
    </section>
    <section aria-labelledby="platform-status-heading" className={styles.platforms}>
      <div className={styles.sectionHeading}><h3 id="platform-status-heading">Learning platforms</h3><p>Automatic sync is not available yet. You can keep tracking any course manually.</p></div>
      <ul>{platforms.map(platform => {
        const connection = connections.find(item => item.provider === platform.id);
        return <li key={platform.id}>
          <div className={styles.provider}><h4>{platform.name}</h4><span className={styles.status}>{connection ? labels[connection.status] : platform.status}</span></div>
          <div className={styles.description}><p>{platform.detail}</p>{connection?.last_synced_at && <small>Last sync: {new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(connection.last_synced_at))} UTC</small>}</div>
          {connection && connection.status !== 'disconnected' && <button type="button" disabled={busy !== null} onClick={() => void disconnect(connection.id)}>{busy === connection.id ? 'Disconnecting…' : 'Disconnect'}</button>}
        </li>;
      })}</ul>
      {message && <p role="status" className={styles.notice}>{message}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </section>
    <section className={styles.evidence} aria-labelledby="module-evidence-heading"><h3 id="module-evidence-heading">What counts as a completed module?</h3><p>A study topic or course percentage does not identify a whole module. Automatic module credit needs a specific module and a completion record from the learning platform.</p><p>With automatic sync, each confirmed module earns <strong>5 XP once</strong>. Your saved study history stays available. The current XP rules are explained in Rankings.</p></section>
  </div>;
}
