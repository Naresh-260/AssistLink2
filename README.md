# 🟠 AssistLink — Care Platform

AI-powered PWA connecting persons with disabilities to caregivers.

---

## 📁 Project Structure

```
AssistLink/
├── backend/   → Node.js + Express + Supabase + Claude AI
└── frontend/  → React + Vite
```

---

## ⚡ Quick Start

### Step 1 — Set up Backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and fill in your values:
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-key
ANTHROPIC_API_KEY=        ← leave blank for now
JWT_SECRET=any-long-random-string
FRONTEND_URL=http://localhost:5173
```

Start the backend:
```bash
npm run dev
```

✅ Backend running at http://localhost:3001

---

### Step 2 — Set up Frontend

```bash
cd frontend
npm install
cp .env.example .env
```

Open `.env` and fill in:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=http://localhost:3001/api
```

Start the frontend:
```bash
npm run dev
```

✅ Frontend running at http://localhost:5173

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |
| GET  | /api/auth/me | Get current user |
| GET  | /api/caregivers | List caregivers |
| POST | /api/bookings | Create booking |
| GET  | /api/bookings/my | My bookings |
| POST | /api/ai/chat | AI assistant |
| POST | /api/ai/match | AI caregiver match |
| POST | /api/emergency | SOS alert |

---

## 🤖 Enable Claude AI

1. Get your key at console.anthropic.com
2. Add to `backend/.env`:
   ```
   ANTHROPIC_API_KEY=sk-ant-api03-...
   ```
3. Restart backend — AI features activate automatically

---

## 📱 Convert to APK (After Website is Done)

```bash
cd frontend
npm run build
npm install @capacitor/core @capacitor/cli
npx cap init
npx cap add android
npx cap sync
npx cap open android
```

Then in Android Studio: Build → Generate Signed APK
