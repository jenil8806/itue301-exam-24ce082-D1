# ITUE301 Set B — Final PDF Report & Testing Guide

Save your final report as: **`[ROLL_NO]_SetB_Report.pdf`** (e.g., `24IT045_SetB_Report.pdf`).

---

## Recommended PDF Report Structure

1. **Cover Page:** Course (`ITUE301: Advanced Web Development Frameworks`), Set B (`MediSlot Clinic Appointment Booking System`), Name, Roll No, Batch, Institute (`CSPIT, CHARUSAT`), Academic Year `2026–27`.
2. **Task 1 & 2 (Frontend Architecture, Routing, Lazy Loading):**
   - Brief overview of `AuthContext`, `ProtectedRoute`, `AppointmentCard`, and `BookAppointmentPage` fee derivation.
   - **Screenshot 1:** `MyAppointmentsPage` showing `AppointmentCard`s with colour-coded status badges, `VIDEO` tag, and both Status + Visit Type filters.
   - **Screenshot 4:** Terminal `npm run build` output showing the separate `DoctorPanel-*.js` chunk + Before/After bundle-size table.
   - **Screenshot 5:** Chrome DevTools Network tab (throttled to **Slow 3G**) showing `DoctorPanel-*.js` downloading only when navigating to `/doctor`.
3. **Task 3 & 4 (Express REST API, Middleware, MongoDB Schemas & Business Rules):**
   - Richardson Maturity Model Level 2 justification.
   - **Screenshot 2:** Postman `POST /api/v1/appointments` returning `201 Created` with generated `appointmentNo` and server-calculated `fee`.
   - **Screenshot 3:** Postman `POST /api/v1/appointments` returning `409 Conflict` for a double-booked slot (also include one Mongoose error mapping such as `409` duplicate email or `400` `ValidationError` / `CastError`).
   - **Screenshot 8:** MongoDB Compass showing a saved document in the `appointments` collection (with midnight-UTC `date`, `appointmentNo`, `fee`, `status`).
4. **Task 5 (Caching, EventEmitter & Scaling Analysis):**
   - **Screenshot 6:** Postman response headers for `GET /api/v1/doctors` showing `X-Cache: MISS` and `X-Cache: HIT`, plus the 3-MISS / 3-HIT timing table.
   - **Screenshot 7:** Backend terminal console log showing `[POST] [/api/v1/appointments] [201]` appearing **before** `[REMINDER] done`.
   - 3–5 line Scaling Analysis for 3 backend instances behind a load balancer.

---

## Step-by-Step Instructions to Capture Genuine Screenshots

1. **Start Backend & Frontend:**
   - Terminal 1: `cd backend && npm run seed && node server.js`
   - Terminal 2: `cd frontend && npm run dev`
2. **Postman / Thunder Client Tests (Screenshots 2, 3, 6):**
   - `POST http://localhost:5000/api/v1/auth/login` with `patient@medislot.com` / `Patient@123` → copy `token`.
   - `GET http://localhost:5000/api/v1/doctors` → inspect **Headers** tab for `X-Cache: MISS` (1st call) and `X-Cache: HIT` (2nd call) → capture **Screenshot 6**.
   - `POST http://localhost:5000/api/v1/appointments` with `Authorization: Bearer <token>` and body `{ "doctorId": "<available_id>", "date": "2026-12-15", "timeSlot": "10:00", "visitType": "video" }` → capture `201` response (**Screenshot 2**).
   - Repeat the exact same `POST` → capture `409` response (**Screenshot 3**).
3. **Backend Console Log (Screenshot 7):**
   - Look at Terminal 1 right after the `201` booking. You will see `[REMINDER] start`, `[POST] [/api/v1/appointments] [201]`, and ~2 seconds later `[REMINDER] done` → capture **Screenshot 7**.
4. **Frontend & DevTools Slow 3G (Screenshots 1, 4, 5):**
   - Run `cd frontend && npm run build` → capture **Screenshot 4**.
   - Open `http://localhost:5173`, log in as `patient@medislot.com` / `Patient@123`, book an appointment, go to `/my-appointments`, test both filters → capture **Screenshot 1**.
   - Log out, open DevTools → Network → **Slow 3G**, log in as `doctor@medislot.com` / `Doctor@123` → navigate to `/doctor` and capture `DoctorPanel-*.js` loading in Network tab → capture **Screenshot 5**.
5. **MongoDB Compass (Screenshot 8):**
   - Connect Compass to `mongodb://127.0.0.1:27017/medislot`, open `appointments` collection → capture **Screenshot 8**.
