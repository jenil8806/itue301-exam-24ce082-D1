# MediSlot — Clinic Appointment Booking System

**Course:** ITUE301: Advanced Web Development Frameworks (Set B)  
**Institute:** CSPIT, CHARUSAT University  
**Academic Year:** 2026–27  

---

## 1. Project Introduction

**MediSlot** is a full-stack MERN (MongoDB, Express.js, React, Node.js) web platform designed for a multi-speciality clinic to replace manual phone-register booking. It prevents double-booking of doctor time slots, lets patients book and track appointments (in-person or video), enforces role-based access control for patients and doctors, accelerates frequently read doctor listings with in-memory caching (`node-cache`), and dispatches asynchronous SMS reminders via a custom Node.js `EventEmitter` without blocking API responses.

---

## 2. Features

- **JWT Authentication & Role-Based Access Control (RBAC):** Secure password hashing with `bcrypt`, 1-hour JWT tokens containing `{ id, role }`, forced `patient` role on public registration, and route-level protection via `authGuard` and `authorize(...roles)`.
- **Smart Appointment Booking:** Live fee calculation (`in-person` = 100%, `video` = 80% rounded to nearest rupee), server-side fee enforcement, midnight-UTC date normalization, and slot-clash prevention (`409 Conflict`).
- **Patient Dashboard (`MyAppointmentsPage`):** Client-side combined filtering by status and visit type without extra API calls, presentational `AppointmentCard` with colour-coded status badges, `DD/MM/YYYY` formatting, and in-place cancellation.
- **Lazy-Loaded Doctor Panel:** Code-split with `React.lazy()` and `Suspense` (`"Loading doctor tools…"`) so the `DoctorPanel` chunk only downloads when a doctor visits `/doctor`.
- **In-Memory Caching (`node-cache`):** `GET /api/v1/doctors` cached for 60 seconds with `X-Cache: MISS | HIT` headers and automatic invalidation on `PATCH /api/v1/doctors/:id`.
- **Event-Driven Background Processing:** Custom `EventEmitter` emits `appointment-booked` after saving an appointment; a registered listener simulates a 2-second SMS reminder asynchronously while the API returns `201 Created` immediately.

---

## 3. Technology Stack

- **Frontend:** React 18 (Vite), React Router DOM v6, Context API (`useContext`, `useState`), `React.lazy` & `Suspense`, Fetch API, responsive CSS.
- **Backend:** Node.js, Express.js, MongoDB with Mongoose, `bcrypt`, `jsonwebtoken`, `node-cache`, Node.js `events` (`EventEmitter`), `dotenv`, `cors`.

---

## 4. Folder Structure

```text
medislot/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── MyAppointmentsPage.jsx
│   │   │   └── DoctorPanel.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Doctor.js
│   │   └── Appointment.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   └── appointmentController.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── doctorRoutes.js
│   │   └── appointmentRoutes.js
│   ├── middleware/
│   │   ├── requestLogger.js
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── validateAppointment.js
│   │   └── errorHandler.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── seed/
│   │   └── seedDoctors.js
│   ├── .env.example
│   ├── server.js
│   └── package.json
├── report/
│   └── REPORT_GUIDE.md
├── .gitignore
└── README.md
```

---

## 5. MongoDB Installation and Setup

1. Install **MongoDB Community Server** (and optionally **MongoDB Compass**) or use a MongoDB Atlas cluster.
2. Ensure the local MongoDB service is running on `127.0.0.1:27017`.
3. Set `MONGO_URI=mongodb://127.0.0.1:27017/medislot` in `backend/.env`.

---

## 6. Environment Variables

Copy the `.env.example` files to `.env` (never commit real `.env` files):

**`backend/.env.example`:**
```env
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=replace_with_a_strong_random_secret
PORT=5000
```

**`frontend/.env.example`:**
```env
VITE_API_URL=http://localhost:5000
```

---

## 7. Backend Installation and Start Commands

```bash
cd backend
npm install
npm run seed      # Seeds 4 doctors (1 unavailable) + demo accounts
node server.js    # Or: npm start
```

---

## 8. Frontend Installation and Start Commands

```bash
cd frontend
npm install
npm run dev       # Starts Vite dev server at http://localhost:5173
```

To create a production build:
```bash
cd frontend
npm run build
```

---

## 9. Doctor Seed Instructions

Run `npm run seed` inside `backend/`. This executes `seed/seedDoctors.js`, which inserts 4 doctors into the `doctors` collection (including `Dr. Neha Patel` with `isAvailable: false`) if the collection is empty.

---

## 10. Demo Account Creation Instructions

`npm run seed` also creates ready-to-use accounts in the `users` collection:
- **Patient:** `patient@medislot.com` / `Patient@123` (`role: "patient"`)
- **Doctor:** `doctor@medislot.com` / `Doctor@123` (`role: "doctor"`)
- **Admin:** `admin@medislot.com` / `Admin@123` (`role: "admin"`)

> **Note:** Public `POST /api/v1/auth/register` always forces `role: "patient"` and ignores any client-supplied role. Separate portal registration endpoints (`POST /api/v1/auth/register-doctor` and `POST /api/v1/auth/register-admin`) power the Doctor Portal (`/doctor-login`) and Admin Portal (`/admin-login`).

---

## 11. REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash, `role` forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password, issue 1-hour JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | List doctors with fees (`node-cache` 60s TTL, `X-Cache` header) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Book an appointment (slot clash check, server fee, async reminder) |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments (newest first, populated doctor) |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel a `booked` appointment (`403` if not owner) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Move status forward (`booked → checked-in → in-consultation → completed`) |

---

## 12. Richardson Maturity Model Level

This API reaches **Richardson Maturity Model Level 2**. It organizes resources under noun-based URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

---

## 13. Lazy-Loading Bundle-Size Measurements

Measured with `npm run build` (`vite v5.4.21`) before and after wrapping `DoctorPanel` in `React.lazy()` + `Suspense`:

| Build State | Main JS Bundle | Separate Lazy Chunk | Notes |
|---|---|---|---|
| Before Lazy Loading | `dist/assets/index-BpLQJlKY.js` — **182.91 kB** (gzip: `58.39 kB`) | None (43 modules bundled together) | `DoctorPanel` included in initial bundle |
| After Lazy Loading | `dist/assets/index-X7SUTMp3.js` — **200.79 kB** (gzip: `61.28 kB`) | `dist/assets/DoctorPanel-DUb8t9O-.js` — **8.79 kB** (gzip: `2.58 kB`) | `DoctorPanel` split into separate on-demand chunk (47 modules) |

### How to Inspect in DevTools (Slow 3G)
1. Run `npm run preview` (or `npm run dev`) in `frontend/`.
2. Open Chrome DevTools → **Network** tab → set throttling to **Slow 3G** and check **Disable cache**.
3. Log in as a patient and visit `/my-appointments` — verify `DoctorPanel-*.js` is **not** downloaded.
4. Log in as a doctor and navigate to `/doctor` — observe `"Loading doctor tools…"` briefly and verify `DoctorPanel-*.js` downloads on demand.

---

## 14. Cache MISS / HIT Response-Time Measurements

Measured against `GET http://127.0.0.1:5000/api/v1/doctors` (with `PATCH /api/v1/doctors/:id` invalidating `doctors:all` between MISS runs):

| Test | Response Time (ms) |
|---|---|
| MISS 1 | `71.55 ms` |
| MISS 2 | `1.80 ms` |
| MISS 3 | `2.95 ms` |
| **MISS Average** | **`25.43 ms`** |
| HIT 1 | `2.53 ms` |
| HIT 2 | `1.26 ms` |
| HIT 3 | `0.91 ms` |
| **HIT Average** | **`1.57 ms`** |

**Interpretation:** Cache HITs are roughly **16× faster** on average (`1.57 ms` vs `25.43 ms`) because `node-cache` serves the pre-serialized doctor list directly from Node.js RAM without incurring MongoDB query parsing, network round-trip, or document hydration overhead.

---

## 15. Scaling Analysis (3 Backend Instances Behind a Load Balancer)

When running three MediSlot backend instances behind a load balancer, in-memory `node-cache` becomes inconsistent across instances (invalidating `doctors:all` on Instance A leaves stale data on Instances B and C), in-process `EventEmitter` events stay local to the emitting instance, and simultaneous booking requests on two instances can pass the `findOne` clash check before either writes, causing double-booked slots. To keep the API tier **stateless** and horizontally scalable, replace `node-cache` with a shared **Redis** cache, replace the in-process `EventEmitter` with a distributed **message broker** (e.g., RabbitMQ, Redis Streams, or BullMQ) for background reminder workers, and prevent slot race conditions at the database layer using a **MongoDB unique partial index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` (`partialFilterExpression: { status: { $ne: 'cancelled' } }`) or **multi-document ACID transactions**.

---

## 16. Screenshot Checklist for `[ROLL_NO]_SetB_Report.pdf`

1. `MyAppointmentsPage` showing `AppointmentCard`s with status badges and both filters.
2. Postman showing `POST /api/v1/appointments` returning `201 Created`.
3. Postman showing `409 Conflict` response for a double-booked slot.
4. Terminal `npm run build` output showing the separate `DoctorPanel` chunk.
5. Browser DevTools Network tab under **Slow 3G** showing `DoctorPanel` chunk loads only on `/doctor`.
6. Postman response headers showing `X-Cache: MISS` and `X-Cache: HIT`.
7. Backend console log showing `[POST] [/api/v1/appointments] [201]` logged before `[REMINDER] done`.
8. MongoDB Compass / Atlas showing a saved `Appointment` document.

---

## 17. GitHub Submission Instructions

1. Create a **public** GitHub repository named exactly:
   `itue301-exam-[roll-number]-[batch]` (e.g., `itue301-exam-24it045-A`).
2. Verify `.env` files are ignored (`.gitignore` is configured) and `.env.example` files are included.
3. Push `/frontend`, `/backend`, `/report`, and `README.md`:
   ```bash
   git init
   git add .
   git commit -m "Complete MediSlot ITUE301 Set B implementation"
   git branch -M main
   git remote add origin https://github.com/<your-username>/itue301-exam-<roll-number>-<batch>.git
   git push -u origin main
   ```
4. Copy the final commit SHA (`git rev-parse HEAD`) and submit both the GitHub repo link + SHA and `[ROLL_NO]_SetB_Report.pdf` via the faculty Google Form.
