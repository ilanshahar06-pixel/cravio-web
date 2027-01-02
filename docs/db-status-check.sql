-- Which database updates (migrations) the live site already has, and which are missing.
-- READ ONLY: it changes nothing and deletes nothing. Paste it into Supabase → SQL Editor → Run.
-- Every row says "ok" or "MISSING". Run the MISSING files, oldest first (by the number in the
-- file name), from supabase/migrations/. Every file is safe to run twice and never deletes data.

select file, feature, case when present then 'ok' else 'MISSING' end as status
from (values
  ('20261219140000_hall_of_fame.sql', 'Views counter (weekly plays), likes, Hall of Fame',
     to_regclass('public.creation_plays') is not null),
  ('20261222120000_teaser_mode.sql', 'Pre-launch teaser pages',
     to_regclass('public.teaser_signups') is not null),
  ('20261223120000_arcade_game_likes.sql', 'Arcade likes',
     to_regclass('public.arcade_game_likes') is not null),
  ('20261225090000_weekly_challenges.sql', 'Weekly Challenge',
     to_regclass('public.arcade_challenges') is not null),
  ('20261225091000_creator_marketplace.sql', 'Marketplace',
     to_regclass('public.marketplace_listings') is not null),
  ('20261226100000_ai_usage_limits.sql', 'Daily AI limits',
     to_regclass('public.ai_usage_daily') is not null),
  ('20261226101000_private_project_columns.sql', 'Private project columns',
     not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'projects' and policyname = 'Public can view published')),
  ('20261226120000_content_reports.sql', 'Reports',
     to_regclass('public.content_reports') is not null),
  ('20261226130000_challenge_withdraw_window.sql', 'Weekly Challenge: withdraw window',
     exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'challenge_entries' and policyname = 'withdraw own entry' and qual like '%ends_at%')),
  ('20261226140000_arcade_social.sql', 'Arcade comments, likes, Like / Remix alerts',
     to_regclass('public.arcade_comments') is not null and to_regclass('public.creator_activity') is not null
     and to_regclass('public.creation_likes') is not null),
  ('20261228100000_support_and_staff.sql', 'Support tickets, staff',
     to_regclass('public.support_tickets') is not null),
  ('20261228110000_staff_roles_3_4_5.sql', 'Staff roles, verified creators',
     to_regclass('public.billing_compensation_caps') is not null),
  ('20261229100000_creation_cloud_state.sql', 'Cloud Save in creations',
     to_regclass('public.creation_cloud_settings') is not null),
  ('20261229110000_score_challenges.sql', 'Challenge a friend',
     to_regclass('public.score_challenges') is not null),
  ('20261230100000_moderation_status.sql', 'Safety review before publishing',
     exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'projects' and column_name = 'moderation_status')),
  ('20261230110000_staff_usernames.sql', 'Staff usernames',
     to_regclass('public.staff_login_attempts') is not null),
  ('20261230120000_creation_daily_stats.sql', 'Creator Stats and daily views',
     to_regclass('public.creation_daily_stats') is not null),
  ('20261230130000_creator_collections.sql', 'Collections, Featured Picks',
     -- Also MISSING when an older copy ran, which let browsers write: run the file again.
     to_regclass('public.creator_collections') is not null
     and not exists (select 1 from information_schema.role_table_grants where table_schema = 'public'
       and table_name in ('creator_collections', 'creator_collection_items') and grantee in ('anon', 'authenticated') and privilege_type = 'INSERT')),
  ('20261230140000_creator_feedback.sql', 'Feedback to creators',
     -- Also MISSING when an older copy ran, without this rule: run the file again.
     to_regclass('public.creator_feedback') is not null
     and exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'content_reports' and policyname = 'feedback reports come from the server')),
  ('20270101120000_chat_uploads_bucket.sql', 'Large PDFs (4–50MB)',
     exists (select 1 from storage.buckets where id = 'chat-uploads' and public = false)
     and exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'chat_uploads_insert_own'))
) as t(file, feature, present)
order by file;
