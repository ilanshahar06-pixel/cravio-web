# Cravio launch checklist

Everything here is done by hand in a dashboard (Supabase, Google Cloud, Stripe, Lovable).
Nothing in this list is applied automatically by the code. Never paste keys into chat or code:
add them as secrets in the Lovable/Supabase project settings.

## 1. Database migrations (in this order)

Run each file from `supabase/migrations/` in the Supabase SQL editor, oldest first. Files that
already ran are safe to skip. The app works without the newest ones: the features show an
"opens soon" state until their tables exist.

| Order | File | What it adds |
|---|---|---|
| 1 | `20261225090000_weekly_challenges.sql` | Weekly Challenges (entries, votes, no self-votes) |
| 2 | `20261225091000_creator_marketplace.sql` | Marketplace listings and library |
| 3 | `20261226100000_ai_usage_limits.sql` | Daily AI limits (`ai_usage_daily`, `bump_ai_usage`) |
| 4 | `20261226101000_private_project_columns.sql` | Removes direct public reads of `projects` (all public pages read through the server) |
| 5 | `20261226120000_content_reports.sql` | Reports (`content_reports`, `user_roles`, `is_staff`) |
| 6 | `20261226130000_challenge_withdraw_window.sql` | Entries can't be withdrawn after a week ends |
| 7 | `20261226140000_arcade_social.sql` | Arcade comments, Top Scores, Like / Remix alerts |
| 8 | `20261228100000_support_and_staff.sql` | Support tickets, staff accounts (Support / Moderator), audit log |
| 9 | `20261228110000_staff_roles_3_4_5.sql` | Roles Community / Billing / Admin, compensation caps, verified creators |
| 10 | `20261229100000_creation_cloud_state.sql` | Cloud Save inside creations (private + owner-enabled shared) |
| 11 | `20261229110000_score_challenges.sql` | "Challenge a friend" score links |
| 12 | `20261230100000_moderation_status.sql` | AI safety review before public publish, moderation status, "Hide & revoke verified badge" |
| 13 | `20261230110000_staff_usernames.sql` | Staff by username + temporary password, forced change, sign-in lockout |
| 14 | `20261230120000_creation_daily_stats.sql` | Creator Stats (opens, plays, remixes; no personal data) |
| 15 | `20261230130000_creator_collections.sql` | Creator Collections and Featured Picks |
| 16 | `20261230140000_creator_feedback.sql` | "Send feedback to creator" and the feedback inbox |
| 17 | any later file in the folder (by date) | see `docs/pending-db-rollout.md` |

The owner (super-admin email) needs no role row: that account always has full access.

After steps 8 and 9, the owner manages staff from `/staff` (also linked from the admin drawer):
add each person by their own email and pick Support, Moderator, Community, Billing or Admin.
Access needs BOTH the role and an active staff profile, so a `user_roles` row inserted by hand
does nothing on its own. "Disable now" cuts a person off on their very next request. Only the
owner can add, edit or disable admins, and only the owner sets each billing member's daily
compensation cap (drawer → Billing; default 50 credits a day). Never share the owner's email or
password. Every staff action is in the audit log.

## 2. Auth

### Google OAuth
1. Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID (Web application).
2. Authorized JavaScript origins: your site origin (e.g. `https://cravio-web.lovable.app` and your custom domain).
3. Authorized redirect URI: the callback URL shown in Supabase → Authentication → Providers → Google.
4. OAuth consent screen: app name "Cravio", support email `supportcravio@gmail.com`,
   links to `/privacy` and `/terms`. Publish the consent screen (not "Testing").
5. Paste the Client ID and Secret into Supabase → Authentication → Providers → Google and enable it.

### Redirect URLs (Supabase → Authentication → URL Configuration)
- Site URL: your main origin.
- Redirect URLs: add `https://<your-origin>/**` (covers `/projects`, `/reset-password` and any
  page people are sent back to after signing in), for each origin you serve.

### Email
- Keep "Confirm email" on. Customize the confirmation and reset emails with the Cravio name.
- Sign in with Apple is intentionally not offered.

## 3. Payments (Stripe)

### Secrets (Lovable → Project settings → Secrets)
| Name | Value |
|---|---|
| `STRIPE_SECRET_KEY` | `sk_live_…` (use `sk_test_…` for a dry run) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` from the webhook below |
| `STRIPE_PRICE_STARTER_MONTHLY` … `STRIPE_PRICE_MAX_YEARLY` | optional: `price_…` ids for fixed Stripe prices (8 in total: STARTER, CREATOR, STUDIO, MAX × MONTHLY, YEARLY). Without them, checkout uses the prices in the app. |
| `CRAVIO_PAYMENTS_DEMO` | leave **unset** in production (only `"1"` enables free demo plans, and only without a Stripe key) |

### Webhook
Stripe Dashboard → Developers → Webhooks → Add endpoint:
- URL: `https://<your-origin>/api/public/stripe-webhook`
- Events: `checkout.session.completed`, `customer.subscription.created`,
  `customer.subscription.updated`, `customer.subscription.deleted`.
- Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.

### Customer portal
Stripe Dashboard → Settings → Billing → Customer portal: turn on, allow cancel and payment-method
updates, and set the return URL to your origin. Settings → Usage → "Manage subscription" opens it.

## 4. Other secrets (optional features)
`BRAVE_SEARCH_API_KEY` or `TAVILY_API_KEY` (advisory web search), `PEXELS_API_KEY` (stock media),
`FIGMA_ACCESS_TOKEN` (Figma import), `SUPER_ADMIN_EMAIL_HASHES` (SHA-256 of admin emails, comma
separated), `PUBLIC_SITE_URL` (your main origin).

## 5. End-to-end smoke test (after Publish)

1. **Sign up** with a new email → confirmation email arrives → link opens Projects.
2. **Sign out, open `/build/<some id>`** → sent to sign-in → after signing in, you land back on that page.
3. **Google sign-in** works and returns to the app (no error page).
4. **Forgot password** → email → `/reset-password` → new password works.
5. **Build** something, **publish** it, open `/p/<slug>` while signed out.
6. **Report** the published page (flag icon) → row appears in `content_reports`.
7. **Checkout** with a Stripe test card (`4242 4242 4242 4242`) → success page confirms the plan →
   Settings → Usage shows "Pro Monthly" (or "Pro Yearly").
8. **Manage subscription** → portal opens → cancel → plan stays until the period ends.
9. **Cancel page:** start checkout and press back → "No charge" page with a way back.
10. **Arcade:** Weekly Challenge banner loads; submit a published creation; voting for your own entry is refused.
11. **Arcade details:** post a comment, finish a game while signed in → you appear in Top Scores;
    like someone's creation from another account → they get a Like alert.
12. **Marketplace:** opens (or shows "opens very soon" before step 1.2 ran).
13. **Languages:** switch to Hebrew and Arabic (right-to-left) and check the home, auth and settings pages on a phone.
14. **Delete account** (test user) → subscription is cancelled in Stripe first.

### Automatic check of the public screens

`npm run test:e2e` opens `/`, `/arcade`, `/marketplace`, `/support` and `/auth` on a phone (390×844) and a
desktop (1280×800) and fails on page errors, serious console errors, sideways scrolling or a missing main
content. It starts `vite dev` by itself; to check a live site instead:
`E2E_BASE_URL=https://your-site npm run test:e2e`. Needs Playwright with Chromium
(`npm i -D playwright && npx playwright install chromium` once). Screenshots of failures go to the system
temp folder, never into the repo.

## 6. Known notes
- An old admin email is still visible in the git history of an early migration (the current file
  only holds hashes). Rotating the email or treating it as public is enough; rewriting history is not
  recommended (it would break the Lovable project history).
- Pay-as-you-go overage is switched off (`PAYG_LIVE = false`) until metered billing exists.
