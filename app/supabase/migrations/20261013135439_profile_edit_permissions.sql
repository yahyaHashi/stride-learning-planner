-- User-authored profile fields added after the initial column grants.
-- Ownership is still enforced by own_profile_update RLS; setup completion remains RPC-only.
grant update(bio, interests, preferred_study_days, preferred_study_time, notification_preferences)
  on public.profiles to authenticated;
