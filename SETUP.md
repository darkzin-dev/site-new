# Setup (about 10 minutes)

## 1. Supabase project
1. Create a project at supabase.com.
2. **SQL Editor** → paste and run `supabase/migrations/0001_init.sql` (tables, RLS, storage buckets/policies, and your existing content as seed data).
3. **Authentication → Providers → Email**: keep Email on, **turn OFF "Allow new users to sign up"** (no public registration). Optionally enable "Confirm email" and MFA.
4. **Authentication → Users → Add user → Create new user**: enter YOUR email and password (tick "Auto Confirm User"). Nothing is hardcoded anywhere.
5. **SQL Editor** → run `supabase/admin_bootstrap.sql` after replacing the email. This is the only way to become an admin; being signed in is not enough.

## 2. Connect the site
**Project Settings → API**: copy the Project URL and the `anon` / publishable key into `js/config.js`.
Never use the `service_role` key (the admin page refuses to run if it detects one).

## 3. Deploy
Push the folder to GitHub → **Settings → Pages** → deploy from branch. Admin: `/admin/login/`.
If the site is a project page (user.github.io/repo/), change `<base href="/">` in `404.html` to `/repo/`.

## 4. First use
- Fill in each project's **Main destination URL** (the original export had `#`).
- Upload your profile picture and banner in Profile / Banner (or place `assets/pfp.jpg` and `assets/header_loop.gif` as fallbacks).
