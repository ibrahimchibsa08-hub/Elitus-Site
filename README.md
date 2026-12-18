# ELITUS · The Digital Campus

One Class. One Community. One Academic Home. A free, installable web app (PWA) for one MBBS and Dentistry class.
React + Vite + Tailwind · Supabase (Auth, Postgres + RLS, Storage, Realtime, Edge Functions) · Three.js · Vercel.

## Features
Home dashboard · Academics (uploads with admin approval, offline copies) · Community · Study Space (tasks, reminders, Pomodoro)
Class Life (announcements, events/RSVP, polls, birthdays) · AI Tutor (streaming, voice in/out) · Quiz Centre (daily, practice, timed, leaderboard)
Anatomy Lab (heart & anterior mediastinum; more regions when `.glb` models are added) · Admin dashboard · Installable, offline-ready, low-data mode.

## 1. Run locally
```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev                 # http://localhost:5173
```
`.env` needs only the public values (safe in the browser):
```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```
**Never** put the service role key or the NVIDIA key in `.env` or any frontend file.

## 2. Supabase setup (new project)
1. Create a project at supabase.com.
2. **Database:** run the files in `supabase/migrations/` in order (0001 → 0004) in the SQL Editor, or `supabase db push` with the CLI.
3. **Authentication → Sign In / Providers → Email:** turn **Confirm email OFF** (students log in with matric numbers; accounts are created by the `register` function).
4. **Edge Functions:** deploy the three folders in `supabase/functions/` (CLI: `supabase functions deploy register --no-verify-jwt`, same for `tutor` and `admin-reset-password`). Each checks the caller itself.
5. **Secrets** (Edge Functions → Secrets): `NVIDIA_API_KEY` (from build.nvidia.com). Optional: `AI_MODEL`, `AI_BASE_URL`, `AI_DAILY_LIMIT` (default 40 messages per student per day).
6. **First class code and admin** (SQL Editor):
```sql
insert into invite_codes (code, max_uses) values ('YOUR-CODE', 250);
```
Sign up in the app with that code, then promote yourself:
```sql
update profiles set role = 'admin', status = 'approved' where matric_no = 'CLS/25/MBB/00000';
```
After that, use **Admin** in the app: approve students, set countdown dates, timetable, class codes, quiz questions, moderation.

Matric format is enforced in the database and `register` function: `CLS/25/MBB/00000` (MBBS) or `CLS/25/DEN/00000` (Dentistry).

## 3. Deploy to Vercel
1. Push this folder to GitHub, import it in Vercel (framework: Vite, build `npm run build`, output `dist`).
2. Add the two `VITE_` environment variables.
3. Deploy. `vercel.json` handles page routing, security headers and the service worker cache rules.
4. Open the site on a phone → browser menu → **Install app** (iPhone: Share → Add to Home Screen). Settings also has an install button.

## 4. Security model
- Row Level Security is on every table. Students read only approved class content plus their own private rows (AI chats, study records, quiz attempts, private documents).
- Quiz answers live in `quiz_keys` (staff only); grading happens in the `submit_quiz` function.
- Uploads: file type and size limits are enforced by the storage buckets; resources need approval before the class can see them.
- Secrets exist only as Supabase secrets. The browser holds the public key only.

## 5. Offline and PWA
- App shell cached by `public/sw.js`; Supabase, AI and other origins are never cached.
- Academics: tap the download icon to save a file for offline reading (listed on the Offline screen).
- Drafts (community post, tutor message) persist locally. New tasks created offline are queued and sent when you reconnect.
- Not available offline: AI Tutor, Community feed, quizzes, uploads.

## 6. Still needs configuration or content
- **NVIDIA API key** (AI Tutor). Without it the tutor says it isn't configured. DeepSeek was not available on the original key; the tutor uses the first available model and switches if you set `AI_MODEL`.
- **Phone push notifications:** reminders alert only while the app is open. Background push needs a push service (VAPID keys + a sender function), not built yet.
- **3D anatomy:** only the schematic heart region is included. Add licensed models per `docs/ANATOMY_ASSETS.md` and `public/models/README.md` (Z-Anatomy is CC BY-SA 4.0: keep the credit).
- **Class content:** graduation/exam dates, timetable, quiz questions, class photos.
- Custom domain, if wanted (Vercel).

## 7. Manual test checklist
Register (valid and invalid code/matric) · login/logout · pending → approve → onboarding · admin-only pages as a student (should redirect) ·
upload → approve → download · post/comment/report/hide · task, reminder, Pomodoro · quiz attempt + review + leaderboard · AI tutor stream + daily limit ·
private data (AI chats, scores) invisible to a second account · mobile nav · dark/light · install + airplane-mode test.
