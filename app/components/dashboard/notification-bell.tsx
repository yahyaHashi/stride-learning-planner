"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLearning } from "@/components/learning/provider";
import { Icon } from "@/components/learning/primitives";
import { loadNotifications, notificationsUpdatedEvent } from "@/lib/notifications";

export function NotificationBell() {
  const { path, preview } = useLearning();
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (preview) return;
    let active = true;
    const refresh = () => { if (document.visibilityState !== "hidden") void loadNotifications().then(inbox => { if (active) setUnread(inbox.unread_count); }).catch(() => {}); };
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener(notificationsUpdatedEvent, refresh);
    return () => { active = false; window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); window.removeEventListener(notificationsUpdatedEvent, refresh); };
  }, [preview]);
  return <Link className="dashboard-notification-bell" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} href={path("/notifications")}><Icon name="bell" />{unread > 0 && <span className="dashboard-notification-count" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}</Link>;
}
