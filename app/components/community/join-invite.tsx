"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  PrimaryButton,
  ErrorMessage,
  Logo,
} from "@/components/learning/primitives";
import { postJSON } from "@/lib/http-client";
import Link from "next/link";
export function JoinInvite({
  token,
  invite,
}: {
  token: string;
  invite: { name: string; topic: string } | null;
}) {
  const router = useRouter(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function join() {
    setBusy(true);
    try {
      const result = await postJSON("/api/community", {
        action: "accept-invite",
        token,
      });
      router.push(`/community/${result.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      setBusy(false);
    }
  }
  return (
    <main className="invite-landing">
      <Logo href="/dashboard" />
      <section>
        <h1>{invite ? "Learn together." : "Invite unavailable."}</h1>
        <p>
          {invite
            ? `You’re invited to ${invite.name}.`
            : "This invitation has expired or no longer exists."}
        </p>
        {invite && (
          <>
            <p>{invite.topic}</p>
            <ErrorMessage>{error}</ErrorMessage>
            <PrimaryButton disabled={busy} onClick={() => void join()}>
              {busy ? "Joining…" : "Join study group"}
            </PrimaryButton>
          </>
        )}
        <Link href="/community">Back to Community</Link>
      </section>
    </main>
  );
}
