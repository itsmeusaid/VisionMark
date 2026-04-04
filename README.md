# VisionMark v2.0 — React + FastAPI

**Facial Recognition Attendance System**
*Anjuman Islam Abdul Razzaq Kalsekar Polytechnic*

---

## Architecture

```
┌─────────────────────────────────┐     ┌─────────────────────────────────┐
│     FRONTEND (React + Vite)     │────▶│     BACKEND (FastAPI + Python)  │
│                                 │     │                                 │
│  • Home + 3D Spline Robot       │     │  • /api/camera/feed  (MJPEG)   │
│  • Teacher Dashboard            │     │  • /api/attendance/* (Sheets)   │
│  • Student Stats                │     │  • /api/admin/*     (Config)    │
│  • Admin Panel                  │     │  • /api/camera/*    (OpenCV)    │
│  • Glassmorphic Dark Theme      │     │  • Face Recognition (dlib)      │
│  • Spotlight + shadcn/ui        │     │  • Google Drive Sync            │
└─────────────────────────────────┘     └─────────────────────────────────┘
         :3000                                    :8000
```

## Quick Start

### 1. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Linux/Mac
# venv\Scripts\activate         # Windows

pip install -r requirements.txt

# Place your service_account.json in backend/
# Place student_faces/ folder in backend/

uvicorn main:app --host 0.0.0.0 --port 8000
```

### 2. Frontend

```bash
cd frontend

npm install
npm run dev       # → http://localhost:3000
```

Vite proxies `/api/*` requests to the FastAPI backend at `:8000`.

---

## Pages

| Route       | Description                                             |
|-------------|---------------------------------------------------------|
| `/`         | Home — 3D Spline robot, spotlight, college heading      |
| `/teacher`  | Login → Dashboard with live camera + attendance save    |
| `/student`  | Public stats viewer with subject filter                 |
| `/admin`    | Admin login → Manage subjects, sync Drive photos        |

---

## API Endpoints

| Method | Endpoint                   | Description                          |
|--------|----------------------------|--------------------------------------|
| GET    | `/api/health`              | Server health + face count           |
| GET    | `/api/subjects`            | List subject names (public)          |
| POST   | `/api/login`               | Teacher login                        |
| POST   | `/api/admin/login`         | Admin login                          |
| GET    | `/api/admin/subjects`      | All subjects with passwords          |
| POST   | `/api/admin/subjects`      | Add subject                          |
| DELETE | `/api/admin/subjects`      | Remove subject + cloud sheet         |
| POST   | `/api/admin/sync-drive`    | Sync photos from Google Drive        |
| POST   | `/api/camera/start`        | Start camera + face recognition      |
| POST   | `/api/camera/stop`         | Stop camera                          |
| GET    | `/api/camera/status`       | Current scan status + detected names |
| GET    | `/api/camera/feed`         | MJPEG video stream                   |
| GET    | `/api/camera/snapshot`     | Single base64 frame                  |
| POST   | `/api/attendance/save`     | Save detected students to sheet      |
| GET    | `/api/attendance/stats`    | Get stats for a subject              |
| POST   | `/api/attendance/clear`    | Clear all data for a subject         |

---

## Component Structure (shadcn-style)

```
src/
├── components/
│   ├── ui/
│   │   ├── Card.jsx          # Glassmorphic card
│   │   ├── Button.jsx        # Styled button variants
│   │   └── Spotlight.jsx     # Mouse-tracking spotlight
│   └── SideNav.jsx           # Glassmorphic side navigation
├── pages/
│   ├── Home.jsx              # Hero + 3D robot + nav cards
│   ├── TeacherPortal.jsx     # Login + camera dashboard
│   ├── StudentStats.jsx      # Public stats viewer
│   └── AdminPanel.jsx        # Subject management
├── lib/
│   ├── api.js                # API client layer
│   └── utils.js              # cn() utility
└── index.css                 # Tailwind + custom styles
```

---

## Customization

**Spline 3D Scene**: Change `SPLINE_SCENE_URL` in `Home.jsx` to use your own Spline scene.

**Google Sheets ID**: Update `SHEET_ID` in `backend/main.py`.

**Theme Colors**: Edit `tailwind.config.js` → `colors.accent` and `colors.surface`.

---

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Framer Motion, Lucide Icons, Spline 3D
- **Backend**: FastAPI, OpenCV, face_recognition (dlib), gspread, Google APIs
- **Data**: Google Sheets (attendance), Google Drive (photo sync)
