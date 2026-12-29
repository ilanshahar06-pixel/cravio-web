# Pending database rollout

Migrations written but not yet run on the live database, in the order to run them
(Supabase → SQL editor, one file at a time, oldest first). Every file is safe to run twice.
Until a file runs, the feature it powers shows a friendly "coming soon" / "opens soon" state:
no crashes, no database errors on screen.

| # | File | Feature | Before it runs, the app… |
|---|---|---|---|
| 1 | `20261225090000_weekly_challenges.sql` | Weekly Challenges | shows this week's built-in theme, "Challenges open very soon", no entries |
| 2 | `20261225091000_creator_marketplace.sql` | Marketplace | shows "The marketplace opens very soon" |
| 3 | `20261226100000_ai_usage_limits.sql` | Daily AI limits | limits per minute in memory only |
| 4 | `20261226101000_private_project_columns.sql` | Private project columns | still works (public pages read through the server) |
| 5 | `20261226120000_content_reports.sql` | Reports | offers the support email instead of saving a report |
| 6 | `20261226130000_challenge_withdraw_window.sql` | Audit fix for #1 | (needs #1) |
| 7 | `20261226140000_arcade_social.sql` | Arcade comments, Top Scores, Like / Remix alerts | shows "Shared comments and top scores are coming soon"; the bell shows only new-creation alerts |
| 8 | `20261228100000_support_and_staff.sql` | Support tickets, staff accounts (Support / Moderator), audit log | `/support` shows the email fallback instead of the ticket form; `/staff` says the database update is needed (needs #5) |
| 9 | `20261228110000_staff_roles_3_4_5.sql` | Roles Community / Billing / Admin, capped compensation credits, verified creators, hidden challenge entries | Drawer tabs for Challenges, Creators and Billing say the database update is needed; the weekly summary shows its empty state (needs #8) |
| 10 | `20261229100000_creation_cloud_state.sql` | Cloud Save inside creations (`window.cravioCloud`: private per person, or one shared save the owner turns on) | every creation keeps its saves on the device it runs on; the owner's "Shared cloud save" switches in the Share window say the update is needed |
| 11 | `20261229110000_score_challenges.sql` | "Challenge a friend" score links (`/c/<code>`) | the button answers "Challenges are coming soon"; `/c/<code>` shows the same |

## Audit of #1 and #2 (2026-12-26)

**Weekly Challenges (`20261225090000`)**
- RLS on all three tables; reads are public, writes are owner-only (`user_id = auth.uid()` /
  `voter_id = auth.uid()`), challenges are written only by the server.
- Triggers refuse self-votes, votes after voting closes, entries that are not the entrant's own
  published creation, and entries after the challenge ends. One vote per person per entry (primary key).
- Who voted for whom stays private (people read only their own votes; the server counts with the
  service role, in pages, so counts are complete).
- **Fixed in #6:** an entry could be withdrawn after the week ended, changing final standings.
- App side: every server function returns typed codes (`notReady`, `self`, `duplicate`, …); a missing
  table returns the empty "not active yet" view.

**Marketplace (`20261225091000`)**
- RLS on both tables; published listings are public, sellers manage only their own; entitlements are
  written only by the server.
- Paid listings need `creator_profiles.verified` (checked by a trigger and again on the server);
  `verified` cannot be changed by users (they have read-only access to `creator_profiles`).
- Single full price in USD (`price_cents` 0–50,000), no discount or coupon columns.
- App side: missing tables give `{ ready: false }` and the "opens soon" state; errors are codes only.

## After #7: what it adds
- `arcade_comments`: public read; insert as yourself (only `game_key`, `body`); delete your own;
  1–500 characters; at most 10 comments per 10 minutes.
- `arcade_game_scores`: public read; insert as yourself (only `game_key`, `score`), score 0–1,000,000,000;
  at most 60 per hour.
- `creation_remixes`: server-only record of remixes (feeds Remix alerts).
- `creator_activity`: Like / Remix alerts for the creation's owner only (read and mark read); filled by
  triggers on `creation_likes` and `creation_remixes`; never for your own actions; no emails stored.

## After #8: what it adds
- `user_roles` role check widened to `admin`, `moderator`, `support` (nothing else).
- `has_staff_role`, `is_support`, `is_moderator`, `is_staff_admin`, and `is_staff` (now: any active staff).
  A disabled `staff_profiles` row switches all of that person's roles off.
- `content_reports` read/update policies now use `is_moderator` (moderators and admins only).
- `staff_profiles`: one row per staff member (own account, own password); written only by the server.
- `support_tickets` (code `CRV-1001`, `CRV-1002`, …) and `support_messages`: people read their own;
  support staff read all; every write goes through the server.
- `staff_audit_logs`: append-only (a trigger blocks update/delete); readable only by admins.
- `staff_find_user_by_email`: server-only lookup used when the owner adds a staff member.

Then open `/staff` signed in as the owner → Staff → Add staff member (their email, a staff
username, a role). Someone without an account gets an invite email to set their own password.

## After #9: what it adds
- Role check on `user_roles` and `staff_profiles` widened to the five roles: `admin`, `moderator`,
  `support`, `community_manager`, `billing`. The owner (super-admin email) stays separate from `admin`.
- `has_staff_role` now needs BOTH a `user_roles` row AND an active `staff_profiles` row, so a role
  row inserted by hand no longer gives access on its own: add staff from `/staff` instead.
- `is_admin`, `is_community_manager`, `is_billing` (SECURITY DEFINER, `search_path = public`);
  `is_staff` covers all five roles.
- Billing staff can read `support_tickets` / `support_messages` with `category = 'billing'` only.
- `billing_compensation_caps` (default 50 credits a day per staff member, set by the owner) and
  `billing_compensation_grants` (append-only). `grant_compensation_credits` (server only) locks the
  cap row, checks today's total and adds the credits in one transaction, so two grants at once
  can't pass the cap.
- `creator_profiles.verified` / `verified_at` (only the server can change them) and
  `challenge_entries.hidden` (hidden entries leave the public list and can't be voted on).

The "Disable now" button also deletes that person's `user_roles` rows; enabling them again puts
back the role saved on their staff profile.

## After #10: what it adds
- `creation_cloud_settings` (one row per creation: `shared_publish`, `shared_link`; only the owner
  reads it, only the server writes it). Shared saves stay off until the owner turns them on.
- `creation_cloud_state` (`project_id`, `scope` private|shared, `owner_id`, `key`, JSONB `value`).
  Values up to 16 KB, keys up to 200 characters, at most 200 keys per creation and person (or per
  shared save). People read only their own private rows; the creation's owner reads its shared rows.
- `creation_cloud_rate` and `cloud_state_put` (SECURITY DEFINER, server only): 120 writes a minute
  per person, the key cap checked under a lock.
- Nothing is written directly from the browser: every read and write goes through the server,
  which checks sign-in, the owner's switches, and that the page is published / the link is shared.

## After #11: what it adds
- `score_challenges` (8-letter code, a catalog game or a published creation, the challenger's public
  name, the score to beat, 7-day expiry) and `score_challenge_attempts` (name, score, `beat_target`).
- Anyone can read them (names and scores only: no emails; user-id columns are not granted to
  the public). Writes go through the server only; triggers cap 30 new challenges and 60 attempts an
  hour per person, refuse expired challenges and your own, and work out `beat_target` themselves.

## Check after running
```sql
select tablename, rowsecurity from pg_tables
where schemaname = 'public' and tablename in
('arcade_challenges','challenge_entries','challenge_votes','marketplace_listings','marketplace_entitlements',
 'ai_usage_daily','content_reports','arcade_comments','arcade_game_scores','creation_remixes','creator_activity',
 'staff_profiles','support_tickets','support_messages','staff_audit_logs',
 'billing_compensation_caps','billing_compensation_grants',
 'creation_cloud_settings','creation_cloud_state','creation_cloud_rate',
 'score_challenges','score_challenge_attempts');
```
Every row should show `rowsecurity = true`.
