alter table public.profiles
  add column if not exists preferred_study_days smallint[] not null default '{}',
  add column if not exists preferred_study_time time,
  add column if not exists notification_preferences jsonb not null default '{}'::jsonb;

alter table public.profiles
  add constraint preferred_study_days_valid check (
    array_length(preferred_study_days, 1) is null or
    (preferred_study_days <@ array[0,1,2,3,4,5,6]::smallint[] and cardinality(preferred_study_days) <= 7)
  ),
  add constraint notification_preferences_object check (jsonb_typeof(notification_preferences) = 'object');
