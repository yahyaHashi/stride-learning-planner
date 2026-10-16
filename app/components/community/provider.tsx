"use client";
import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  useMemo,
  type ReactNode,
} from "react";
import { useLearning } from "@/components/learning/provider";
import {
  communityKey,
  previewCommunity,
  emptyCommunity,
  previewOwner,
  type CommunityData,
} from "@/lib/community/model";
import {
  communityDataSchema,
  communityMutationSchema,
} from "@/lib/validation/community";
import { postJSON } from "@/lib/http-client";
const CommunityContext = createContext<{
  data: CommunityData;
  owner: string;
  mutate: (input: unknown) => Promise<Record<string, unknown>>;
} | null>(null);
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("stride-community-change", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("stride-community-change", listener);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(communityKey);
  } catch {
    return null;
  }
}
export function CommunityProvider({
  children,
  initial = emptyCommunity,
}: {
  children: ReactNode;
  initial?: CommunityData;
}) {
  const learning = useLearning(),
    raw = useSyncExternalStore(subscribe, snapshot, () => null),
    [real, setReal] = useState(initial);
  const local = useMemo(() => {
    try {
      const parsed = communityDataSchema.safeParse(JSON.parse(raw ?? "null"));
      const stored = parsed.success ? parsed.data : previewCommunity;
      return { ...stored, circles: stored.circles.map(circle => {
        const sample = previewCommunity.circles.find(item => item.id === circle.id);
        // Refresh only unchanged sample names; preserve all user-created group names and content.
        const legacyName = sample?.name.replace("Study Group", "Circle");
        return circle.example && sample && circle.name === legacyName ? { ...circle, name: sample.name } : circle;
      }) };
    } catch {
      return previewCommunity;
    }
  }, [raw]);
  const data = learning.preview ? local : real,
    owner = learning.preview ? previewOwner : (learning.data.account_id ?? "");
  async function mutate(value: unknown) {
    const parsed = communityMutationSchema.safeParse(value);
    if (!parsed.success)
      throw new Error(
        parsed.error.issues[0]?.message ?? "Check the form fields.",
      );
    const input = parsed.data;
    if (!learning.preview) {
      const result = await postJSON("/api/community", input);
      const response = await fetch("/api/community");
      const refreshed = await response.json();
      if (!response.ok) throw new Error(refreshed.error);
      setReal(refreshed);
      return result;
    }
    const next = structuredClone(local),
      circle =
        "id" in input ? next.circles.find((c) => c.id === input.id) : undefined;
    if(input.action==='helpful'){
      const source=input.post_id?next.posts.find(p=>p.id===input.post_id):next.resources.find(r=>r.id===input.resource_id);
      if(!source||source.user_id===owner||!next.members.some(m=>m.user_id===owner&&m.circle_id===source.circle_id))throw new Error('Only another group member can mark this helpful.');
      next.helpful??=[];let mark=next.helpful.find(h=>input.post_id?h.post_id===input.post_id:h.resource_id===input.resource_id);
      if(!mark){mark={post_id:input.post_id,resource_id:input.resource_id,count:0,marked:false};next.helpful.push(mark);}
      if(mark.marked!==input.helpful)mark.count=Math.max(0,mark.count+(input.helpful?1:-1));mark.marked=input.helpful;
    } else if (input.action === "create") {
      if (next.circles.some((c) => c.id === input.id)) return { id: input.id };
      next.circles.push({ ...input, owner_id: owner });
      next.members.push({ circle_id: input.id, user_id: owner,joined_at:new Date().toISOString() });
    } else if(input.action==='manage'){
      if(!circle||circle.owner_id!==owner)throw new Error('Only the owner can manage this study group.');
      const {action,id,...payload}=input;void action;void id;Object.assign(circle,payload);
    } else if (input.action === "update") {
      if (!circle || circle.owner_id !== owner)
        throw new Error("Only the owner can manage this study group.");
      Object.assign(circle, {
        name: input.name,
        description: input.description,
        visibility: input.visibility,
      });
    } else if (input.action === "join") {
      if (!circle) throw new Error("Study group unavailable.");
      if (circle.visibility !== "public")
        throw new Error("This study group is private.");
      if (
        !next.members.some(
          (m) => m.circle_id === circle.id && m.user_id === owner,
        )
      )
        next.members.push({ circle_id: circle.id, user_id: owner,joined_at:new Date().toISOString() });
     } else if (input.action==='group-session'||input.action==='edit-group-session'||input.action==='milestone'||input.action==='group-attendance') {
      if(!next.members.some(m=>m.circle_id===input.circle_id&&m.user_id===owner))throw new Error('Join this study group before planning together.');
      if(input.action==='group-attendance'){
        const session=next.group_sessions?.find(s=>s.id===input.session_id&&s.circle_id===input.circle_id);
        if(!session||Date.parse(session.scheduled_at)<=Date.now())throw new Error('This session is unavailable or has already started.');
        if(session.user_id===owner&&!input.attending)throw new Error('The organizer remains an attendee.');
        next.group_attendees=(next.group_attendees??[]).filter(a=>!(a.session_id===input.session_id&&a.user_id===owner));
        if(input.attending)next.group_attendees.push({session_id:input.session_id,user_id:owner});
      }else{
        if(input.resource_id&&!next.resources.some(r=>r.id===input.resource_id&&r.circle_id===input.circle_id))throw new Error('Choose a resource from this study group.');
        const {action,...payload}=input;
        if(action==='milestone'){
          next.milestones??=[];
          const existing=next.milestones.find(m=>m.id===input.id);
          if(existing&&(existing.user_id!==owner||existing.circle_id!==input.circle_id))throw new Error('This milestone identifier is already in use.');
          if(!existing)next.milestones.unshift({...payload,user_id:owner,created_at:new Date().toISOString()} as NonNullable<CommunityData['milestones']>[number]);
        }else if(input.action==='group-session'||input.action==='edit-group-session'){
          next.group_sessions??=[];next.group_attendees??=[];
          const existing=next.group_sessions.find(s=>s.id===input.id);
          if(existing&&(existing.user_id!==owner||existing.circle_id!==input.circle_id))throw new Error('Only the organizer can edit this session.');
          if(input.action==='edit-group-session'&&!existing)throw new Error('Session unavailable.');
          if((!existing||input.scheduled_at!==existing.scheduled_at)&&Date.parse(input.scheduled_at)<=Date.now())throw new Error('Choose a future session time.');
          if(existing&&input.action==='edit-group-session')Object.assign(existing,payload);
          else if(!existing){next.group_sessions.push({...input,user_id:owner,created_at:new Date().toISOString()});next.group_attendees.push({session_id:input.id,user_id:owner});}
        }
      }
    } else if ((input.action === "resource" || input.action === "edit-resource" || input.action === "resource-bookmark")) {
      if (!next.members.some(m => m.circle_id === input.circle_id && m.user_id === owner)) throw new Error("Join this study group before sharing resources.");
      if (input.action === "resource-bookmark") {
        if (!next.resources.some(r => r.id === input.resource_id && r.circle_id === input.circle_id)) throw new Error("Resource unavailable.");
        next.resource_bookmarks = (next.resource_bookmarks ?? []).filter(b => !(b.user_id === owner && b.resource_id === input.resource_id));
        if (input.saved) next.resource_bookmarks.push({resource_id:input.resource_id,user_id:owner});
      } else {
        const existing = next.resources.find(r => r.id === input.id);
        if (existing && (existing.user_id !== owner || existing.circle_id !== input.circle_id || existing.kind !== input.kind)) throw new Error("Only the author can edit this resource.");
        if (input.action === "edit-resource" && !existing) throw new Error("Resource unavailable.");
        if (input.kind === "file" && !input.content.startsWith(`${input.circle_id}/${owner}/${input.id}/`)) throw new Error("Choose a file for this study group.");
        const {action,...resource} = input; void action;
        if (existing && input.action === "edit-resource") Object.assign(existing, resource);
        else if (!existing) next.resources.unshift({...resource,user_id:owner,created_at:new Date().toISOString()});
      }
    } else if (["post", "reply", "edit-post", "bookmark"].includes(input.action) && "circle_id" in input) {
      if (
        !next.members.some(
          (m) => m.circle_id === input.circle_id && m.user_id === owner,
        )
      )
        throw new Error("Join this study group before posting.");
      if (input.action === "bookmark") {
        const post = next.posts.find(p => p.id === input.post_id && p.circle_id === input.circle_id && !p.parent_id);
        if (!post) throw new Error("Post unavailable.");
        next.bookmarks = (next.bookmarks ?? []).filter(b => !(b.user_id === owner && b.post_id === input.post_id));
        if (input.saved) next.bookmarks.push({ post_id: input.post_id, user_id: owner });
      } else if (input.action === "edit-post") {
        const post = next.posts.find(p => p.id === input.id && p.circle_id === input.circle_id && p.user_id === owner && !p.parent_id);
        if (!post) throw new Error("Only the author can edit this post.");
        Object.assign(post, {title:input.title, body:input.body, kind:input.kind});
      } else if (input.action === "post" || input.action === "reply") {
        if (input.action === "reply" && !next.posts.some(p => p.id === input.parent_id && p.circle_id === input.circle_id && !p.parent_id)) throw new Error("Reply to a post in this study group.");
        const existing = next.posts.find(p => p.id === input.id);
        if (existing && (existing.user_id !== owner || existing.circle_id !== input.circle_id || existing.parent_id !== (input.action === "reply" ? input.parent_id : null))) throw new Error("This post identifier is already in use.");
        if (!existing)
        next.posts.unshift({
          id:input.id, circle_id:input.circle_id, body:input.body,
          title:input.action === "post" ? input.title : "",
          kind:input.action === "post" ? input.kind : "discussion",
          user_id: owner,
          parent_id: input.action === "reply" ? input.parent_id : null,
          created_at: new Date().toISOString(),
        });
      }
    } else
      throw new Error(
        "Invite links need a connected account service. This preview stays in this browser.",
      );
    try {
      if (!communityDataSchema.safeParse(next).success) throw new Error("Preview storage limit reached.");
      localStorage.setItem(communityKey, JSON.stringify(next));
      window.dispatchEvent(new Event("stride-community-change"));
    } catch {
      throw new Error(
        "Browser storage is unavailable. Your study group was not saved.",
      );
    }
    return { id: "id" in input ? input.id : "" };
  }
  return (
    <CommunityContext.Provider value={{ data, owner, mutate }}>
      {children}
    </CommunityContext.Provider>
  );
}
export function useCommunity() {
  const value = useContext(CommunityContext);
  if (!value) throw new Error("Community provider is missing.");
  return value;
}
