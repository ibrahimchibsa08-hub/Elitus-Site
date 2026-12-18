# The Elitus Medics 25 · Class website
Public site: About, Representatives, Gallery (museum) and Get the App. Reads the same Supabase project as the app.

```bash
npm install
cp .env.example .env    # same VITE_SUPABASE_* values as the app
npm run dev
```
Deploy as a **separate Vercel project**: set "Root Directory" to `site`, add the same env variables. Content is managed in the app:
**Admin → Class website** (gallery uploads, representatives, About text, app link). No code changes needed.
Storage limits on Supabase Free: 1 GB total, 50 MB per file. Photos are shrunk automatically; compress videos before uploading.
