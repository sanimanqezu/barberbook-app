# Deploying BarberBook

Three free pieces: **MongoDB Atlas** (database), **Render** (API), **Vercel** (frontend).
A fresh database auto-seeds the service menu, two barbers, and a few sample bookings,
so the live site shows a working queue the moment it boots.

---

## 1. Database - MongoDB Atlas (free M0)

1. Create a free cluster at <https://www.mongodb.com/atlas>.
2. **Database Access** -> add a user (username + password).
3. **Network Access** -> allow `0.0.0.0/0` (anywhere), so Render can connect.
4. **Connect -> Drivers** -> copy the connection string. It looks like:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxx.mongodb.net/barberbook?retryWrites=true&w=majority`
   (add `/barberbook` before the `?` so it uses a named database).

---

## 2. API - Render (free web service)

Secrets come from the private **portfolio-secrets** vault, so you set just ONE env var here.

1. Push is already done: repo is <https://github.com/sanimanqezu/barberbook-app>.
2. In the vault (`portfolio-secrets`), put BarberBook's real values in and distribute them:
   ```bash
   cp secrets/barberbook.env.example secrets/barberbook.env   # fill in MONGODB_URI, AUTH_SECRET, MANAGER_KEY, APP_BASE_URL...
   npm run seal
   npm run distribute barberbook        # copies the encrypted file to barberflow/server/secrets.env.age
   ```
   Then commit & push `server/secrets.env.age` in this repo (it's encrypted - safe to commit).
3. In Render: **New -> Blueprint** -> pick `barberbook-app`. It reads `render.yaml`.
4. Set the one env var the blueprint asks for:

   | Key | Value |
   |-----|-------|
   | `AGE_KEY` | the full contents of your vault's `age-key.txt` |

   The start step runs `load-secrets.sh`, which decrypts `secrets.env.age` into a `.env` with
   everything else (`MONGODB_URI`, `AUTH_SECRET`, `MANAGER_KEY`, `APP_BASE_URL`, `INTEGRATION_*`).

5. Deploy. When it's live, note the URL, e.g. `https://barberbook-api.onrender.com`.
   Opening it should return `{"status":"ok","service":"BarberBook API", ...}`.

> Don't have the vault set up yet? If `AGE_KEY` is unset, `load-secrets.sh` skips and the app
> uses plain host env vars instead - so you can still set `MONGODB_URI` etc. by hand in the
> dashboard as a fallback.

> Free Render services sleep after ~15 min idle (cold start on the next hit).
> Add the API URL to UptimeRobot to keep it warm, like the other portfolio apps.

---

## 3. Frontend - Vercel

1. In Vercel: **Add New -> Project** -> import `barberbook-app`.
2. **Root Directory: `client`** (important). Framework auto-detects as Vite; `vercel.json` handles the rest.
3. Add one env var:

   | Key | Value |
   |-----|-------|
   | `VITE_API_URL` | your Render URL from step 2, e.g. `https://barberbook-api.onrender.com` |

4. Deploy. Copy the Vercel URL and paste it back into Render's `APP_BASE_URL`, then redeploy the API.

---

## Try it live

- **Customer:** open the Vercel URL and book a chair (deposit is simulated unless integrations are wired).
- **Manager deck:** go to `/manager` -> Manager tab -> enter your `MANAGER_KEY`.
- **Barber portal:** `/manager` -> Barber tab -> `musa@barberbook.local` / PIN `00001`.

## Emails + payments (portfolio-api bridge, with auto-fallback)

To send **real** Brevo confirmation emails + Paystack deposits, set two more env vars on Render:

| Key | Value |
|-----|-------|
| `INTEGRATION_URL` | your portfolio-api, e.g. `https://portfolio-api.onrender.com` |
| `INTEGRATION_API_KEY` | the shared bridge key |

**Resilience:** if portfolio-api is down, slow (8s timeout) or errors, every email/payment call
**automatically falls back to simulated mode** - the customer still books, the deposit is treated
as paid, and the email logs to the server console instead. So wiring the bridge never makes the app
fragile. Options:

- Leave both **unset** -> fully simulated (no portfolio-api needed).
- Set both -> real Brevo + Paystack, auto-falling back when portfolio-api is unavailable.
- Add `INTEGRATION_STRICT=true` -> surface bridge errors instead of falling back (not recommended for a live demo).

## Notes

- **CORS** is open, so no extra config is needed between Vercel and Render.
- Change `MANAGER_KEY` and `AUTH_SECRET` away from the repo defaults before sharing the link.
