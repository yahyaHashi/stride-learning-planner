"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const isLocalHost = () => ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
const isServer = () => false;

export function LocalInviteNotice() {
  const localOnly = useSyncExternalStore(subscribe, isLocalHost, isServer);

  if (!localOnly) return null;
  return <p className="community-local-invite-note" role="note">This link works only on this computer until Stride has a public web address.</p>;
}
