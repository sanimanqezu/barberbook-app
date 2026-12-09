# 💈 BarberBook — Barbershop Booking Manager

A full-stack web application for managing a barbershop's clients and their appointments — built to demonstrate a complete, deployable booking system.

> **Stack:** MongoDB · Express.js · React · Node.js — written end-to-end in **TypeScript**, styled with **Tailwind CSS**, data fetched with **Axios**.

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6) ![License](https://img.shields.io/badge/license-MIT-green)

---

## ✨ Features

- **Clients** — full CRUD: add, search, edit, delete (deleting a client also removes their appointments).
- **Appointments** — book against a client (barber, service, date/time), mark **Completed** / **Cancelled**, filter by status, delete.
- **Dashboard** — live counts: total clients, today's appointments, booked, completed.
- **Validation** — server-side validation with clear error messages surfaced in the UI.
- **REST API** — clean, documented Express endpoints consumed via Axios.

---

## 🗂️ Project structure

```
barberbook/
├── server/            # Express + TypeScript + Mongoose REST API
│   └── src/
│       ├── models/        # Client, Appointment (Mongoose schemas)
│       ├── controllers/   # request handlers
│       ├── routes/        # Express routers
│       ├── config/        # DB connection
│       ├── seed.ts        # sample data
│       └── index.ts       # app entry
└── client/            # React + Vite + TypeScript + Tailwind + Axios
    └── src/
        ├── components/    # Dashboard, Clients, Appointments
        ├── api.ts         # Axios API client
        ├── types.ts       # shared types
        └── App.tsx
```

---

## 🚀 Run locally

### Prerequisites
- Node.js 18+
- A MongoDB database — either local (Docker) or a free MongoDB Atlas cluster.

### 1. Start MongoDB (Docker, quickest)
```bash
docker run -d --name barberbook-mongo -p 27017:27017 mongo:7
```

### 2. Start the API
```bash
cd server
cp .env.example .env     # defaults to mongodb://localhost:27017/barberbook
npm install
npm run seed             # (optional) load sample clients & appointments
npm run dev              # API on http://localhost:5000
```

### 3. Start the frontend
```bash
cd client
npm install
npm run dev              # app on http://localhost:5173
```
Vite proxies `/api` to the API on port 5000, so no extra config is needed for local dev.

---

## 📡 API reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/clients?search=` | List / search clients |
| GET | `/api/clients/:id` | Get one client |
| POST | `/api/clients` | Create client |
| PUT | `/api/clients/:id` | Update client |
| DELETE | `/api/clients/:id` | Delete client (+ their appointments) |
| GET | `/api/appointments?status=` | List / filter appointments |
| POST | `/api/appointments` | Book appointment |
| PUT | `/api/appointments/:id` | Update (e.g. status) |
| DELETE | `/api/appointments/:id` | Delete appointment |
| GET | `/api/appointments/stats` | Dashboard counts |

Example client body:
```json
{ "fullName": "Thabo Mokoena", "phone": "082 123 4567", "preferredService": "Fade", "notes": "Likes a low fade" }
```

Example appointment body:
```json
{ "client": "<clientId>", "barber": "Musa", "service": "Fade", "date": "2027-01-10T14:30" }
```

---

## ☁️ Deployment

**Database — MongoDB Atlas (free M0):** create a cluster, a database user, allow network access, and copy the connection string.

**API — Render (Web Service):**
- Root directory: `server`
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment variable: `MONGODB_URI` = your Atlas connection string

**Frontend — Vercel:**
- Root directory: `client`
- Framework preset: Vite
- Environment variable: `VITE_API_URL` = your Render API URL (e.g. `https://barberbook-api.onrender.com`)

---

## 🧰 Tech notes

- **TypeScript** on both client and server (strict mode).
- **Mongoose 9** schemas with validation, enums, timestamps, and a populated reference between appointments and clients.
- **Axios** instance with a configurable base URL (`VITE_API_URL`) for dev vs. production.
- **Tailwind CSS** with a small component layer (`.input`, `.btn-primary`, …).

---

## 📄 License

MIT © Sanele Khanyile
