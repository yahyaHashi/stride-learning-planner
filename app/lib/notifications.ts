export type NotificationItem = {
  id: string;
  kind: "planned" | "group" | "replies" | "weekly";
  title: string;
  body: string;
  href: string;
  created_at: string;
  read_at: string | null;
};

export type NotificationInbox = {
  notifications: NotificationItem[];
  unread_count: number;
};

export const notificationsUpdatedEvent = "stride-notifications-updated";

export async function loadNotifications(): Promise<NotificationInbox> {
  const response = await fetch("/api/notifications", { cache: "no-store" });
  if (!response.ok) throw new Error("Notifications could not be loaded. Please try again.");
  return await response.json() as NotificationInbox;
}

export async function markNotificationsRead(input: { id: string } | { all: true }) {
  const response = await fetch("/api/notifications", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Could not mark the notification as read.");
  window.dispatchEvent(new Event(notificationsUpdatedEvent));
}
