# Deploy Alpha Vibes on a FREE Oracle Cloud VPS

This keeps the app exactly as-is (SQLite database + local photo uploads), always online,
at **৳0/month**. One-time setup, ~45–60 minutes.

Helper files already in the repo: `ecosystem.config.js`, `deploy/nginx.conf`,
`deploy/backup.sh`, `.env.production.example`.

---

## Part 1 — Create the free server (Oracle Cloud "Always Free")

1. Go to **cloud.oracle.com** → **Sign up**. Needs a card for verification (NOT charged).
   Pick your home region (e.g. **Singapore** or **India – Mumbai** for best speed to Bangladesh).
2. In the console: **Menu → Compute → Instances → Create Instance**.
   - **Image:** Canonical **Ubuntu 22.04** (or 24.04).
   - **Shape:** click *Change shape* →
     - **Ampere (ARM):** `VM.Standard.A1.Flex` — set **2 OCPU / 12 GB RAM** (always-free), **or**
     - **AMD:** `VM.Standard.E2.1.Micro` (always-free, smaller — fine for a small store).
     - If ARM says "out of capacity", try another region/availability domain, or use the AMD micro.
   - **SSH keys:** choose *Generate a key pair* and **download the private key** (keep it safe).
   - Click **Create**. Note the **Public IP address** shown after a minute.

3. **Open the firewall — this is the #1 gotcha (two layers):**
   - **a) Oracle security list:** Instance → *Subnet* → *Security List* → **Add Ingress Rules**:
     - Source `0.0.0.0/0`, TCP, Destination port **80**
     - Source `0.0.0.0/0`, TCP, Destination port **443**
   - **b) Ubuntu's own iptables** (Oracle images block ports by default) — run on the server later:
     ```bash
     sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
     sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
     sudo netfilter-persistent save
     ```

---

## Part 2 — Connect and install the basics

SSH in (from your PC's terminal / PowerShell):
```bash
ssh -i /path/to/your-key.key ubuntu@YOUR_PUBLIC_IP
```

Install Node 20, git, nginx, sqlite, certbot:
```bash
sudo apt update && sudo apt -y upgrade
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs git nginx sqlite3 certbot python3-certbot-nginx
sudo npm install -g pm2
node -v    # should print v20.x
```
Then run the iptables commands from Part 1(b).

---

## Part 3 — Get the project onto the server

**Option A — via GitHub (recommended):** push the project to a private GitHub repo from your PC,
then on the server:
```bash
cd ~
git clone https://github.com/YOUR_USER/alphavibes.git alphavibes
cd alphavibes
```

**Option B — upload directly from your PC** (no GitHub). From your PC terminal:
```bash
# zip the project WITHOUT node_modules/.next, then copy it up:
scp -i /path/to/key.key alphavibes.zip ubuntu@YOUR_PUBLIC_IP:~/
# then on the server:  unzip alphavibes.zip -d alphavibes && cd alphavibes
```

> Tip: to bring your CURRENT data (products, the 6 photos, orders), also copy
> `prisma/dev.db` and the `public/uploads` + `public/brand` folders up to the server.
> If you start fresh instead, run `npm run db:push && npm run db:seed` on the server.

---

## Part 4 — Configure, build, and run

```bash
cd ~/alphavibes
cp .env.production.example .env
# edit .env — set a real AUTH_SECRET:
openssl rand -hex 32          # copy the output
nano .env                     # paste it into AUTH_SECRET, save (Ctrl+O, Enter, Ctrl+X)

npm install
npx prisma generate
# if you did NOT copy an existing dev.db:
#   npx prisma db push && npm run db:seed
npm run build                 # builds the production app  (see note below if this errors)

pm2 start ecosystem.config.js
pm2 save
pm2 startup                   # run the command it prints, so it survives reboots
```
The app is now running on `127.0.0.1:3000`. Check: `curl -I http://localhost:3000` → `200`.

> **Build note:** if `npm run build` fails on a font error (a Next 16 quirk), ping me —
> I'll fix it (self-host the font) so the build is clean. Everything else above is unaffected.

---

## Part 5 — Put it on your domain with free HTTPS

1. **DNS:** at your domain registrar, add an **A record**:
   `@  →  YOUR_PUBLIC_IP` and `www  →  YOUR_PUBLIC_IP`. (Wait a few minutes to propagate.)
2. **Nginx:** 
   ```bash
   sudo cp ~/alphavibes/deploy/nginx.conf /etc/nginx/sites-available/alphavibes
   sudo nano /etc/nginx/sites-available/alphavibes   # replace alphavibes.com with YOUR domain
   sudo ln -s /etc/nginx/sites-available/alphavibes /etc/nginx/sites-enabled/
   sudo rm -f /etc/nginx/sites-enabled/default
   sudo nginx -t && sudo systemctl reload nginx
   ```
   Visit `http://yourdomain.com` — the store should load.
3. **Free SSL (HTTPS):**
   ```bash
   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
   ```
   Certbot auto-renews. Your site is now `https://yourdomain.com`. 🎉

---

## Part 6 — Nightly backups (do this!)

```bash
chmod +x ~/alphavibes/deploy/backup.sh
crontab -e
# add this line (backs up db + photos every night at 2am, keeps last 14):
0 2 * * * /home/ubuntu/alphavibes/deploy/backup.sh
```
Backups land in `~/alphavibes-backups`. Download them to your PC occasionally with `scp`.

---

## Updating the site later
```bash
cd ~/alphavibes
git pull            # (or re-upload changed files)
npm install
npm run build
pm2 restart alphavibes
```

## Handy commands
| Do this | Command |
|---|---|
| See logs | `pm2 logs alphavibes` |
| Restart | `pm2 restart alphavibes` |
| Status | `pm2 status` |
| Reload nginx | `sudo systemctl reload nginx` |

---

**Admin login after deploy:** `admin@alphavibes.com` / `admin123` →
**change this password immediately** once it's public (Admin → the account, or reseed with a new one).
