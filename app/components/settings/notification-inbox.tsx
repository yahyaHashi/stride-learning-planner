"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useLearning } from "@/components/learning/provider";
import { loadNotifications, markNotificationsRead, type NotificationItem } from "@/lib/notifications";

export function NotificationInbox() {
  const { path, preview, data } = useLearning();
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(!preview);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    if (preview) return;
    try {
      const inbox = await loadNotifications();
      setItems(inbox.notifications);
      setUnread(inbox.unread_count);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Notifications could not be loaded.");
    } finally { setLoading(false); }
  }, [preview]);

  useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(timer); }, [refresh]);

  async function read(item: NotificationItem) {
    if (busy) return;
    setBusy(true);
    try {
      if (!preview && !item.read_at) await markNotificationsRead({ id: item.id });
      router.push(path(item.href));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Notification could not be opened.");
    } finally { setBusy(false); }
  }

  async function readAll() {
    if (busy || unread === 0) return;
    setBusy(true);
    try { await markNotificationsRead({ all: true }); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Notifications could not be updated."); }
    finally { setBusy(false); }
  }

  const visible = filter === "unread" ? items.filter(item => !item.read_at) : items;
  return <>
    <header className="settings-inbox-title"><div><h1>Notifications</h1><p>Reminders and updates from your learning space.</p></div><Link className="outline-button" href={path("/settings/notifications")}>Notification settings</Link></header>
    <div className="settings-inbox-toolbar"><div className="settings-inbox-tabs"><button type="button" aria-current={filter === "all" ? "page" : undefined} onClick={() => setFilter("all")}>All</button><button type="button" aria-current={filter === "unread" ? "page" : undefined} onClick={() => setFilter("unread")}>Unread{unread > 0 ? ` (${unread})` : ""}</button></div>{unread > 0 && <button type="button" className="settings-mark-all" disabled={busy} onClick={() => void readAll()}>Mark all as read</button>}</div>
    {error && <div role="alert" className="settings-inbox-error">{error} <button type="button" onClick={() => void refresh()}>Try again</button></div>}
    {loading ? <div className="settings-inbox-loading" role="status">Loading notifications…</div> : visible.length ? <ul className="settings-inbox-list">{visible.map(item => <li key={item.id} className={item.read_at ? "is-read" : "is-unread"}><button type="button" onClick={() => void read(item)} disabled={busy}><span className="settings-notice-dot" aria-hidden="true"/><span className="settings-notice-copy"><strong>{item.title}</strong><span>{item.body}</span><small>{new Date(item.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short", timeZone: data.profile.timezone })}</small></span><span className="settings-notice-arrow" aria-hidden="true">→</span></button></li>)}</ul> : <section className="settings-panel settings-inbox-empty"><Image src="/assets/screens/46-notifications-inbox/ui/inbox-state.svg" alt="" width={122} height={122} unoptimized/><h2>{filter === "unread" ? "You're all caught up" : "No notifications yet"}</h2><p>{filter === "unread" ? "Your unread updates will appear here." : "Study reminders and group updates will appear here."}</p></section>}
  </>;
}
