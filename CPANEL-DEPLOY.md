# Deploy Alpha Vibes on Bahari Host (cPanel + MySQL)

App is configured for cPanel Node.js hosting: standalone build, Linux DB engines bundled,
images self-served, uploads saved to disk, **MySQL** database.

You upload one folder (`deploy-cpanel`) and run it as a Node.js app. ~30–45 min.

---

## 1. Create the MySQL database (cPanel → MySQL Databases)
1. **Create New Database** → name e.g. `alphavibes_db` (cPanel makes it `cpuser_alphavibes_db`).
2. **Add New User** → e.g. `alphavibes_user` + strong password.
3. **Add User To Database** → select the user + db → **ALL PRIVILEGES**.
4. Write down the full names: DB `cpuser_alphavibes_db`, user `cpuser_alphavibes_user`, password.

Your connection string (used below):
`mysql://cpuser_alphavibes_user:PASSWORD@localhost:3306/cpuser_alphavibes_db`

## 2. Create tables + load data (from your PC, once)
cPanel → **Remote MySQL** → add your current IP (so you can reach it from home).
Then on your PC, set `.env`:
```
DATABASE_URL="mysql://cpuser_alphavibes_user:PASSWORD@SERVER_IP:3306/cpuser_alphavibes_db"
```
(SERVER_IP = your hosting server's IP.) Run:
```bash
npx prisma db push      # creates all tables
npm run db:seed         # loads Alpha Vibes catalog + settings
```
> Creates the store data. Login: `admin@alphavibes.com` / `admin123`.

## 3. Build + package the upload folder (from your PC)
```bash
npm run build
npm run package:cpanel      # creates ./deploy-cpanel
```
Zip the **contents** of `deploy-cpanel` into `alphavibes.zip`.

## 4. Upload
cPanel → **File Manager** → create a folder e.g. `alphavibes` (NOT inside public_html) →
upload `alphavibes.zip` there → **Extract**. You should see `server.js`, `.next/`, `public/`,
`node_modules/` in that folder.

## 5. Create the Node.js app (cPanel → Setup Node.js App)
- **Create Application**
  - Node version: **20** (or 18)
  - Application mode: **Production**
  - Application root: `alphavibes` (the folder from step 4)
  - Application URL: your domain (`alphavibes.online`)
  - Application startup file: **`server.js`**
- **Environment variables** (add these):
  | Name | Value |
  |---|---|
  | `DATABASE_URL` | `mysql://cpuser_alphavibes_user:PASSWORD@localhost:3306/cpuser_alphavibes_db` |
  | `AUTH_SECRET` | long random string (run `openssl rand -hex 32`) |
  | `NODE_ENV` | `production` |
  | `HOSTNAME` | `0.0.0.0` |
- Click **Create**, then **Restart**.
- Skip "Run NPM Install" — dependencies are already bundled.

## 6. Domain + SSL
- Point `alphavibes.online` to this hosting: in **Namecheap**, set the domain's **nameservers**
  to the ones Bahari Host gave you (or add an **A record** → your server IP). Add the domain
  in cPanel if needed.
- cPanel → **SSL/TLS Status** → run **AutoSSL** (free HTTPS).
- Visit **https://alphavibes.online** 🎉

---

## Updating later
Rebuild on your PC (`npm run build && npm run package:cpanel`), re-upload `deploy-cpanel`,
then **Restart** the Node.js app in cPanel.

## Notes
- **Change the admin password** once live (demo one is public).
- Product photos the client uploads in the admin save to `public/uploads` on the server disk (persistent).
- If the app won't start: cPanel → Node.js App → check **logs**; make sure startup file is `server.js`
  and `DATABASE_URL` is correct. SSH may need to be enabled by support (Shell Access on request).
