import "server-only";
import { communityDataSchema } from "@/lib/validation/community";
import { createClient } from "@/lib/supabase/server";
import type { CommunityData } from "./model";
export async function loadCommunityData(): Promise<CommunityData> {
  const client = await createClient();
  const [circles, members, posts, resources, bookmarks, resourceBookmarks, groupSessions, attendees, milestones, helpful] = await Promise.all([
    client
      .from("circles")
      .select(
        "id,owner_id,name,topic,description,visibility,program_type,program_name,program_url",
      )
      .order("created_at", { ascending: false })
      .limit(200),
    client.rpc("community_member_directory").limit(2000),
    client
      .from("posts")
      .select("id,circle_id,user_id,title,body,kind,created_at,parent_id")
      .order("created_at", { ascending: false })
      .limit(2000),
    client
      .from("resources")
      .select("id,circle_id,user_id,title,kind,content,description,created_at,file_name,file_type,file_size")
      .limit(2000),
    client.from("post_bookmarks").select("post_id,user_id").limit(2000),
    client.from("resource_bookmarks").select("resource_id,user_id").limit(2000),
    client.from('group_sessions').select('id,circle_id,user_id,title,focus,scheduled_at,planned_minutes,timezone,meeting_url,resource_id,created_at').order('scheduled_at').limit(2000),
    client.from('group_attendees').select('session_id,user_id').limit(5000),
    client.from('shared_milestones').select('id,circle_id,user_id,title,description,target_date,resource_id,created_at').order('created_at',{ascending:false}).limit(2000),
    client.rpc('contribution_helpful_summary'),
  ]);
  if (circles.error || members.error || posts.error || resources.error || bookmarks.error || resourceBookmarks.error || groupSessions.error || attendees.error || milestones.error || helpful.error)
    throw new Error(
      "Community could not be loaded. Check that the community migration has been applied.",
    );
  return communityDataSchema.parse({
    helpful:helpful.data,group_sessions:groupSessions.data,group_attendees:attendees.data,milestones:milestones.data,
    circles: circles.data,
    members: members.data,
    posts: posts.data,
    resources: resources.data,
    bookmarks: bookmarks.data,
    resource_bookmarks: resourceBookmarks.data,
  });
}
