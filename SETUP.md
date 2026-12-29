# OX+ NEWS — setup guide

## Important
OX+ NEWS uses its own Supabase project. Do not use the Global Market Rwanda database. Never put a Supabase service_role or secret key in the website.

## 1. Connect Supabase
1. Create a new Supabase project for OX+ NEWS.
2. Open SQL Editor and run the complete `supabase/schema.sql` file.
3. In Project Settings → API, copy the Project URL and the anon/public key.
4. Open `app.js` in GitHub and replace `YOUR_SUPABASE_PROJECT_URL` and `YOUR_SUPABASE_ANON_PUBLIC_KEY` with those two values.
5. In the Supabase SQL Editor, add the two approved administrator email addresses to the private allowlist (replace the sample placeholders with the exact addresses supplied by the owner):
   ```sql
   insert into public.admin_email_allowlist(email)
   values (lower('FIRST_ADMIN_EMAIL'), lower('SECOND_ADMIN_EMAIL'))
   on conflict (email) do nothing;
   ```
6. In Supabase Authentication → Users, create an account for each allowlisted email and set a strong password. The database trigger automatically grants Admin access when either account is created. If either account already existed, re-run the schema SQL after adding the email allowlist so the backfill can authorize it.
7. Keep public sign-ups disabled. Never share passwords or the service_role/secret key.

## 2. Publish a news story
Open the private newsroom page at `/admin.html`. Sign in with one of the two approved administrator accounts. Enter a headline, category, short summary and full article text. Select multiple photos and/or videos in the media upload field; more than four files can be selected for one article. You may also provide an external cover image or video URL. Tick Breaking News when appropriate, then publish or save as draft.

## 3. Public features
The home page includes breaking news, category filters, news search, latest stories, most-read stories, photo/video gallery, and newsletter subscriptions. Readers can share a story and submit comments for admin moderation. No public admin button or reader account is needed.

## 4. Deployment
Changes pushed to the connected GitHub repository should trigger the configured Cloudflare deployment automatically. Check the Cloudflare deployment status after each commit.
