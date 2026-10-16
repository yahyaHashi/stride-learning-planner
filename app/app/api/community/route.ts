import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { jsonResponse, readMutation, RequestError } from "@/lib/api";
import { communityMutationSchema } from "@/lib/validation/community";
import { loadCommunityData } from "@/lib/community/server";
export async function GET() {
  if (!hasSupabaseConfig())
    return jsonResponse({ error: "Community is not connected yet." }, 503);
  try {
    const client = await createClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user)
      return jsonResponse({ error: "Sign in to explore community." }, 401);
    return jsonResponse(await loadCommunityData());
  } catch {
    return jsonResponse({ error: "Community could not be loaded." }, 503);
  }
}
export async function POST(request: Request) {
  if (!hasSupabaseConfig())
    return jsonResponse({ error: "Community is not connected yet." }, 503);
  try {
    const input = communityMutationSchema.safeParse(
      await readMutation(request, 32768),
    );
    if (!input.success)
      return jsonResponse(
        { error: input.error.issues[0]?.message ?? "Check the form fields." },
        400,
      );
    const client = await createClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user) return jsonResponse({ error: "Sign in to continue." }, 401);
    const value = input.data;
    if(value.action==='helpful'){
      const {error}=await client.rpc('set_contribution_helpful',{p_post:value.post_id??undefined,p_resource:value.resource_id??undefined,p_helpful:value.helpful});
      if(error)throw new RequestError('Only another member of this group can mark the contribution Helpful.',403);
      return jsonResponse({ok:true});
    }
    if (value.action === "create") {
      const { action, ...payload } = value;
      void action;
      const { data, error } = await client
        .from("circles")
        .upsert(
          { ...payload, owner_id: user.id },
          { onConflict: "id", ignoreDuplicates: true },
        )
        .select("id")
        .maybeSingle();
      if (error)
        throw new RequestError(
          "The study group could not be created. Please try again.",
        );
      if (data?.id) return jsonResponse({ id: data.id });
      const existing = await client
        .from("circles")
        .select("id")
        .eq("id", value.id)
        .eq("owner_id", user.id)
        .maybeSingle();
      if (existing.error || !existing.data)
        throw new RequestError("The study group could not be created.", 403);
      return jsonResponse({ id: existing.data.id });
    }
    if(value.action==='manage'){
      const {action,id,...payload}=value;void action;
      const result=await client.from('circles').update(payload).eq('id',id).eq('owner_id',user.id).select('id').maybeSingle();
      if(result.error||!result.data)throw new RequestError('Only the owner can manage this study group.',403);
      return jsonResponse({id:result.data.id});
    }
    if (value.action === "update") {
      const { data, error } = await client
        .from("circles")
        .update({
          name: value.name,
          description: value.description,
          visibility: value.visibility,
        })
        .eq("id", value.id)
        .eq("owner_id", user.id)
        .select("id")
        .maybeSingle();
      if (error || !data)
        throw new RequestError(
          "Only the owner can manage this study group.",
          403,
        );
      return jsonResponse({ id: data.id });
    }
    if(value.action==='group-session'||value.action==='edit-group-session'||value.action==='milestone'){
      const {action,...payload}=value;
      const table=action==='milestone'?'shared_milestones':'group_sessions';
      if(action==='edit-group-session'){
        const result=await client.from('group_sessions').update(payload).eq('id',value.id).eq('circle_id',value.circle_id).eq('user_id',user.id).select('id').maybeSingle();
        if(result.error||!result.data)throw new RequestError('Session could not be updated. Check the time, resource and organizer.',403);
      }else{
        // RLS and the planning trigger validate membership, future time and resource ownership.
        const result=value.action==='group-session'
          ?await client.from('group_sessions').upsert({id:value.id,circle_id:value.circle_id,user_id:user.id,title:value.title,focus:value.focus,scheduled_at:value.scheduled_at,planned_minutes:value.planned_minutes,timezone:value.timezone,meeting_url:value.meeting_url,resource_id:value.resource_id},{onConflict:'id',ignoreDuplicates:true}).select('id').maybeSingle()
          :await client.from('shared_milestones').upsert({id:value.id,circle_id:value.circle_id,user_id:user.id,title:value.title,description:value.action==='milestone'?value.description:'',target_date:value.action==='milestone'?value.target_date:null,resource_id:value.resource_id},{onConflict:'id',ignoreDuplicates:true}).select('id').maybeSingle();
        if(result.error)throw new RequestError('Planning could not be saved. Check your membership, time and linked resource.',403);
        if(!result.data){const existing=await client.from(table).select('user_id,circle_id').eq('id',value.id).maybeSingle();if(existing.data?.user_id!==user.id||existing.data.circle_id!==value.circle_id)throw new RequestError('This planning identifier is already in use.',409);}
      }
      return jsonResponse({id:value.id});
    }
    if(value.action==='group-attendance'){
      const session=await client.from('group_sessions').select('id,user_id,scheduled_at').eq('id',value.session_id).eq('circle_id',value.circle_id).maybeSingle();
      if(!session.data||Date.parse(session.data.scheduled_at)<=Date.now())throw new RequestError('This session is unavailable or has already started.',403);
      if(session.data.user_id===user.id&&!value.attending)throw new RequestError('The organizer remains an attendee.',400);
      const result=value.attending?await client.from('group_attendees').upsert({session_id:value.session_id,user_id:user.id},{onConflict:'session_id,user_id',ignoreDuplicates:true}):await client.from('group_attendees').delete().eq('session_id',value.session_id).eq('user_id',user.id);
      if(result.error)throw new RequestError('Attendance could not be saved.',403);
      return jsonResponse({attending:value.attending});
    }
    if (value.action === "resource" || value.action === "edit-resource") {
      if (value.kind === "file") {
        if (!value.content.startsWith(`${value.circle_id}/${user.id}/${value.id}/`)) throw new RequestError("Choose a file uploaded for this study group.",403);
        const info = await client.storage.from("circle-resources").info(value.content);
        if (info.error || info.data.size !== value.file_size || info.data.contentType !== value.file_type) throw new RequestError("The uploaded file could not be verified.",400);
      }
      const {action,...payload} = value;
      if (action === "edit-resource") {
        const result = await client.from("resources").update(payload).eq("id",value.id).eq("circle_id",value.circle_id).eq("user_id",user.id).eq("kind",value.kind).select("id").maybeSingle();
        if (result.error || !result.data) throw new RequestError("Only the author can edit this resource.",403);
      } else {
        const result = await client.from("resources").upsert({...payload,user_id:user.id},{onConflict:"id",ignoreDuplicates:true}).select("id").maybeSingle();
        if (result.error) throw new RequestError("Resource could not be shared. Check your community membership.",403);
        if (!result.data) {
          const existing = await client.from("resources").select("user_id,circle_id,kind").eq("id",value.id).maybeSingle();
          if (existing.error || existing.data?.user_id !== user.id || existing.data.circle_id !== value.circle_id || existing.data.kind !== value.kind) throw new RequestError("This resource identifier is already in use.",409);
        }
      }
      return jsonResponse({id:value.id});
    }
    if (value.action === "resource-bookmark") {
      const resource = await client.from("resources").select("id").eq("id",value.resource_id).eq("circle_id",value.circle_id).maybeSingle();
      if (resource.error || !resource.data) throw new RequestError("Resource unavailable.",403);
      const result = value.saved ? await client.from("resource_bookmarks").upsert({resource_id:value.resource_id,user_id:user.id},{onConflict:"resource_id,user_id",ignoreDuplicates:true}) : await client.from("resource_bookmarks").delete().eq("resource_id",value.resource_id).eq("user_id",user.id);
      if (result.error) throw new RequestError("Your bookmark could not be saved.");
      return jsonResponse({saved:value.saved});
    }
    if (value.action === "post" || value.action === "reply") {
      const parent = value.action === "reply" ? value.parent_id : null;
      const { data, error } = await client.from("posts").upsert({
        id: value.id, circle_id: value.circle_id, user_id: user.id,
        title: value.action === "post" ? value.title : "",
        body: value.body, kind: value.action === "post" ? value.kind : "discussion", parent_id: parent,
      }, { onConflict: "id", ignoreDuplicates: true }).select("id").maybeSingle();
      if (error) throw new RequestError("Post could not be saved. Check your community membership and thread.",403);
      if (!data) {
        const existing = await client.from("posts").select("id,user_id,circle_id,parent_id").eq("id",value.id).maybeSingle();
        if (existing.error || existing.data?.user_id !== user.id || existing.data.circle_id !== value.circle_id || existing.data.parent_id !== parent) throw new RequestError("This post identifier is already in use.",409);
      }
      return jsonResponse({ id: value.id });
    }
    if (value.action === "edit-post") {
      const {data,error} = await client.from("posts").update({title:value.title,body:value.body,kind:value.kind}).eq("id",value.id).eq("circle_id",value.circle_id).eq("user_id",user.id).is("parent_id",null).select("id").maybeSingle();
      if (error || !data) throw new RequestError("Only the author can edit this post.",403);
      return jsonResponse({id:data.id});
    }
    if (value.action === "bookmark") {
      const post = await client.from("posts").select("id").eq("id",value.post_id).eq("circle_id",value.circle_id).is("parent_id",null).maybeSingle();
      if (post.error || !post.data) throw new RequestError("Post unavailable.",403);
      const result = value.saved ? await client.from("post_bookmarks").upsert({post_id:value.post_id,user_id:user.id},{onConflict:"post_id,user_id",ignoreDuplicates:true}) : await client.from("post_bookmarks").delete().eq("post_id",value.post_id).eq("user_id",user.id);
      if (result.error) throw new RequestError("Your bookmark could not be saved.");
      return jsonResponse({saved:value.saved});
    }
    if (value.action === "join") {
      const { error } = await client.rpc("join_circle", { target: value.id });
      if (error)
        throw new RequestError(
          "This community is unavailable or private.",
          403,
        );
      return jsonResponse({ id: value.id });
    }
    if (value.action === "invite") {
      const { data, error } = await client.rpc("create_circle_invite", {
        target: value.id,
      });
      if (error)
        throw new RequestError(
          "Only the owner can create an invite link.",
          403,
        );
      return jsonResponse({ token: data });
    }
    const { data, error } = await client.rpc("accept_circle_invite", {
      invite_token: value.token,
    });
    if (error)
      throw new RequestError("Invite link is expired or unavailable.", 410);
    return jsonResponse({ id: data });
  } catch (e) {
    return jsonResponse(
      {
        error:
          e instanceof RequestError
            ? e.message
            : "The study group could not be saved.",
      },
      e instanceof RequestError ? e.status : 503,
    );
  }
}
