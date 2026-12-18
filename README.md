# QueueCare — Real-Time Clinic Queue & Appointment Manager

**QueueCare** is a full-stack **MERN** (`MongoDB`, `Express.js`, `React`, `Node.js`) web application built to solve waiting-room congestion, double-booking conflicts, and opaque wait times in clinics and local service centers.

## Key Engineering Highlights (Interview Talking Points)

1. **Atomic Token Allocation (Concurrency Safe):**
   - Uses a dedicated `Counter` collection with `findOneAndUpdate(..., { $inc: { seq: 1 } }, { upsert: true, new: true })` per `(doctorId, dateKey)` so concurrent walk-in requests never receive duplicate token numbers.
2. **Database-Level Anti-Double-Booking:**
   - Enforces a partial unique compound index on `{ doctorId, dateKey, slotTime }` for active statuses (`waiting`, `in_consultation`), guaranteeing `409 Conflict` even if two patients submit the same slot at the exact same millisecond.
3. **Strict Queue State Machine:**
   - Enforces valid transitions (`waiting → in_consultation | skipped | cancelled`, `in_consultation → completed | skipped`, `skipped → waiting | cancelled`) and prevents two patients from entering `in_consultation` simultaneously for the same doctor.
4. **Real-Time Live Board (`Socket.io`):**
   - Rooms scoped by `doctor:<doctorId>` push instant queue updates to patients and waiting-room displays without page reloads.
5. **Dynamic Wait-Time Estimation & Daily Analytics:**
   - MongoDB Aggregation Pipelines calculate rolling average consultation duration from today's completed visits, plus hourly load and per-doctor throughput.
6. **Production-Minded Security:**
   - JWT Access + Refresh tokens (HTTP-only cookie + silent Axios refresh interceptor), `bcryptjs` password hashing, Role-Based Access Control (`patient`, `staff`, `admin`), `Zod` schema validation, `helmet`, and rate limiting.

---

## Project Structure

```text
queuecare/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Navbar, DoctorSelector, LiveQueueBoard
│       ├── context/         # AuthContext with silent refresh
│       ├── hooks/           # useDoctorBoard (API + Socket.io sync)
│       ├── pages/           # HomePage, AuthPage, Patient/Staff/Admin dashboards
│       └── services/        # Axios interceptors & Socket.io client
└── server/                  # Express + Mongoose + Socket.io backend
    ├── src/
    │   ├── config/          # Env & MongoDB connection
    │   ├── controllers/     # auth, doctors, queue, analytics
    │   ├── middleware/      # JWT auth, RBAC, Zod validate, error handler
    │   ├── models/          # User, Doctor, Counter, QueueEntry
    │   ├── routes/          # REST endpoints
    │   ├── services/        # Business logic & MongoDB aggregations
    │   ├── sockets/         # Socket.io room broadcaster
    │   └── validators/      # Zod request schemas
    └── tests/               # Vitest + Supertest + mongodb-memory-server
```

---

## Local Setup

### 1. Prerequisites
- Node.js 18+
- MongoDB (local `mongodb://127.0.0.1:27017/queuecare` or MongoDB Atlas URI)

### 2. Backend Setup
```bash
cd server
npm install
# Configure server/.env if needed (defaults to local MongoDB)
npm run seed
npm run dev
```

### 3. Frontend Setup
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

### 4. Demo Accounts (Password: `Demo@123`)
- **Admin:** `admin@queuecare.demo`
- **Staff / Reception:** `staff@queuecare.demo`
- **Patient:** `patient@queuecare.demo`

### 5. Run Automated API Tests
```bash
cd server
npm test
```
