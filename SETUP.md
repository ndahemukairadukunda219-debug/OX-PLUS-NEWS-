# OX+ NEWS — setup guide

## Important
OX+ NEWS uses its own Supabase project. Do not use the Global Market Rwanda database. Never put a Supabase service_role or secret key in the website.

## 1. Connect Supabase
1. Create a new Supabase project for OX+ NEWS.
2. Open SQL Editor and run the complete `supabase/schema.sql` file.
3. In Project Settings → API, copy the Project URL and the anon/public key.
4. Open `app.js` in GitHub and replace `YOUR_SUPABASE_PROJECT_URL` and `YOUR_SUPABASE_ANON_PUBLIC_KEY` with those two values.
5. In Supabase Authentication, create the two administrator users using the two email addresses supplied by the owner. Set a strong password for each user. Do not enable public sign-ups.
6. For each user, copy their Auth user UUID and add both UUIDs to the SQL Editor using:
   `insert into public.admin_users(user_id) values ('FIRST_ADMIN_UUID'),('SECOND_ADMIN_UUID');`
   Replace the placeholders with the real UUIDs. Do not use email addresses in this SQL; it requires Auth UUIDs.
7. In Supabase Storage, create a bucket named `news-media` and set it to Public. The SQL file includes policies for administrators to upload and the public to view media. If Supabase reports a policy already exists when rerunning SQL, skip the duplicate policy statement.

## 2. Publish a news story
Open the private newsroom page at `/admin.html`. Sign in with one of the two approved administrator accounts. Enter a headline, category, short summary and full article text. Select multiple photos and/or videos in the media upload field; more than four files can be selected for one article. You may also provide an external cover image or video URL. Tick Breaking News when appropriate, then publish or save as draft.

## 3. Public features
The home page includes breaking news, category filters, news search, latest stories, most-read stories, photo/video gallery, and newsletter subscriptions. Readers can share a story and submit comments for admin moderation. No public admin button or reader account is needed.

## 4. Deployment
Changes pushed to the connected GitHub repository should trigger the configured Cloudflare deployment automatically. Check the Cloudflare deployment status after each commit.
