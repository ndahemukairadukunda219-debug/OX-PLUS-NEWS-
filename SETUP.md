# OX+ NEWS setup guide

## 1. Create a separate Supabase project
Create a NEW project only for OX+ NEWS. Do not use the Global Market Rwanda Supabase project.

## 2. Create the database
Open Supabase → SQL Editor → New query. Paste and run all contents of `supabase/schema.sql`.

## 3. Create the Admin login
1. In Supabase, open Authentication → Users.
2. Add the Admin user with an email and strong password.
3. Copy that user's UUID.
4. Open Table Editor → `admin_users` → Insert row.
5. Put the copied UUID in `user_id`.

Only users whose UUID is in `admin_users` can use the editorial dashboard. Do not create public reader accounts. Disable public sign-ups in Supabase Authentication settings after creating the Admin account.

## 4. Connect the frontend
Open `app.js` and replace:
- `YOUR_SUPABASE_PROJECT_URL` with the Project URL from Supabase → Project Settings → API.
- `YOUR_SUPABASE_ANON_PUBLIC_KEY` with the publishable/anon public key from the same page.

Never put a Supabase service_role or secret key in browser code or GitHub.

## 5. Deploy with Cloudflare Pages
1. Open Cloudflare Dashboard → Workers & Pages.
2. Choose Create application → Pages → Connect to Git.
3. Select GitHub repository `OX-PLUS-NEWS-`.
4. Use the production branch `main`.
5. Framework preset: None. Build command: leave empty. Build output directory: `/` (root).
6. Deploy. Cloudflare will provide the public website URL.

## 6. Before public launch
- Add CAPTCHA or another anti-spam control to the comment form.
- Publish editorial, privacy and corrections policies and a real newsroom contact address.
- Test Admin login, article publishing, public reading and comment moderation.
- Keep the Admin password private and enable strong account security.

## Current status
The website source files and database schema are in GitHub. Supabase is not connected and Cloudflare Pages deployment has not yet been completed. The public website is therefore not live yet.