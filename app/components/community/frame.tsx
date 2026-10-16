"use client";
import { Dashboard } from "@/components/dashboard/dashboard";
import type { ReactNode } from "react";
export function CommunityFrame({ title, kind, children }: { title: string; kind: string; children: ReactNode }) {
  return <Dashboard variant="community" section={title}><main className={`community-page community-${kind}`}>{children}</main></Dashboard>;
}
