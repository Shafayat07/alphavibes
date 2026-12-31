# Deploy Alpha Vibes on Vercel (free, no card)

Stack after migration: **Next.js on Vercel** + **Neon** (free Postgres) + **Vercel Blob**
(free image storage). Cost: **৳0/month** (only the domain costs money). Time: ~30–45 min.

> The 6 tank photos, cover and logo are committed in `public/` and deploy automatically.
> New photos the client uploads later go to Vercel Blob.

---

## Step 1 — Create the free database (Neon)
1. Go to **neon.tech** → sign up with GitHub (no card).
2. **Create a project** → region **AWS ap-southeast-1 (Singapore)** (closest to BD).
3. Copy the **connection string** — it looks like:
   `postgresql://user:pass@ep-xxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`
   Keep it handy (this is your `DATABASE_URL`).
   > 💡 Neon shows a **"Pooled connection"** toggle — use the **pooled** string (host has
   > `-pooler`) for Vercel; it handles serverless connections much better. The same string
   > works for `prisma db push` in Step 2.

## Step 2 — Create the database tables + seed data
Do this **once** from your PC (it talks to Neon over the internet):
```bash
# in the project folder, put the Neon URL in .env:
#   DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require"
npx prisma db push      # creates all tables in Neon
npm run db:seed         # loads Alpha Vibes catalog (products, settings, etc.)
```
> The seed points products at the committed photos (`/products/*.png`, `/brand/*.webp`),
> so images show up once deployed. Login created: `admin@alphavibes.com` / `admin123`.

## Step 3 — Put the code on GitHub
```bash
cd "D:\Shoe website"
git init
git add .
git commit -m "Alpha Vibes store"
# create a new PRIVATE repo on github.com, then:
git branch -M main
git remote add origin https://github.com/YOUR_USER/alphavibes.git
git push -u origin main
```
(Secrets are safe — `.env` is git-ignored.)

## Step 4 — Import to Vercel
1. Go to **vercel.com** → sign up with GitHub (no card).
2. **Add New → Project →** import your `alphavibes` repo. Framework auto-detects **Next.js**.
3. Before deploying, open **Environment Variables** and add:
   | Name | Value |
   |---|---|
   | `DATABASE_URL` | your Neon connection string |
   | `AUTH_SECRET` | a long random string — run `openssl rand -hex 32` |
   | `NEXT_PUBLIC_SITE_NAME` | `ALPHA VIBES` |
   | `NEXT_PUBLIC_CURRENCY` | `৳` |
4. Click **Deploy**. In ~2 min you get a live URL like `alphavibes.vercel.app`. ✅

## Step 5 — Turn on image uploads (Vercel Blob)
So the client can add/replace product photos from the admin:
1. In your Vercel project → **Storage → Create Database → Blob** → create it.
2. Vercel automatically adds the `BLOB_READ_WRITE_TOKEN` env var to the project.
3. **Redeploy** (Deployments → ⋯ → Redeploy) so it picks up the token.
   Now Admin → Products → upload photos works, saved to the cloud.

## Step 6 — Connect your domain `alphavibes.online`
1. In Vercel: **Project → Settings → Domains → Add** `alphavibes.online` (and `www.alphavibes.online`).
   Vercel shows the exact DNS records to create.
2. In **Namecheap → Domain List → Manage → Advanced DNS**, delete the default parking
   records and add what Vercel showed (typically):
   | Type | Host | Value |
   |---|---|---|
   | A | `@` | `76.76.21.21` |
   | CNAME | `www` | `cname.vercel-dns.com` |
   (Set TTL = Automatic.)
3. Wait 5–30 min. Vercel issues **free HTTPS** automatically.
   Your store is live at **https://alphavibes.online** 🎉

---

## After it's live
- **Change the admin password** (it's publicly reachable with the demo one).
- To update the site later: just `git push` — Vercel auto-deploys.
- Free-tier limits are generous (plenty for a new store). Note: Vercel's free **Hobby**
  plan is officially non-commercial; if the store grows, upgrade to Pro, or move to the
  Oracle VPS (`DEPLOY.md`) to stay fully free.

## Local development after this migration
Local dev now uses Postgres too. Put your Neon `DATABASE_URL` in `.env` and run `npm run dev`
as usual. (Uploads locally fall back to the `public/` folder when no Blob token is set.)
