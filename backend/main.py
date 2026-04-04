"""
VisionMark Backend — FastAPI
Migrated from NiceGUI main.py
All Google Sheets, Face Recognition, Drive Sync, and Camera endpoints.
"""

import sys
import os
import cv2
import face_recognition
import numpy as np
import gspread
from google.oauth2.service_account import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseDownload
import io
import base64
import datetime
import threading
import time
import pandas as pd
import re
import json
import gc
from PIL import Image
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel
from typing import Optional

# ╔══════════════════════════════════════════════════════════╗
# ║                    CONFIGURATION                        ║
# ╚══════════════════════════════════════════════════════════╝

SHEET_NAME = "Attendance_Data"
SHEET_ID = "1VdkFMPasGFSPIhlwbpLbsQMhLhHpxSvftMRLJ4dV5lo"
FACES_DIR = "student_faces"
CONFIG_FILE = "config.json"
DRIVE_FOLDER_NAME = "Student_photo"
CREDENTIALS_FILE = "service_account.json"

SCOPES = [
    "https://spreadsheets.google.com/feeds",
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/spreadsheets",
]

MAX_FACE_IMAGE_PIXELS = 800

# ╔══════════════════════════════════════════════════════════╗
# ║                    GLOBAL STATE                         ║
# ╚══════════════════════════════════════════════════════════╝

video_capture = None
is_capturing = False
current_subject: Optional[str] = None
known_encodings: list = []
known_names: list = []
detected_in_session: set = set()
student_stats_cache: dict = {}
faces_ready = False

current_frame_bytes: Optional[bytes] = None
current_status_text = "Status: Idle"
current_status_color = "gray"
frame_lock = threading.Lock()
camera_lock = threading.Lock()
camera_thread: Optional[threading.Thread] = None

# ╔══════════════════════════════════════════════════════════╗
# ║                  CONFIG MANAGER                         ║
# ╚══════════════════════════════════════════════════════════╝

DEFAULT_CONFIG = {
    "admin_password": "admin",
    "subjects": {"Mathematics": "math123", "Physics": "phy456"},
}


def load_config() -> dict:
    if not os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE, "w") as f:
            json.dump(DEFAULT_CONFIG, f, indent=4)
        return DEFAULT_CONFIG.copy()
    try:
        with open(CONFIG_FILE, "r") as f:
            return json.load(f)
    except Exception:
        return DEFAULT_CONFIG.copy()


def save_config(new_config: dict) -> bool:
    try:
        with open(CONFIG_FILE, "w") as f:
            json.dump(new_config, f, indent=4)
        return True
    except Exception as e:
        print(f"[ERROR] Config save failed: {e}")
        return False


app_config = load_config()

# ╔══════════════════════════════════════════════════════════╗
# ║                  GOOGLE AUTH                            ║
# ╚══════════════════════════════════════════════════════════╝


def get_google_credentials():
    try:
        return Credentials.from_service_account_file(CREDENTIALS_FILE, scopes=SCOPES)
    except Exception as e:
        print(f"[ERROR] Failed to load credentials: {e}")
        return None


def connect_to_sheets():
    try:
        creds = get_google_credentials()
        if not creds:
            return None
        client = gspread.authorize(creds)
        return client.open_by_key(SHEET_ID)
    except Exception as e:
        print(f"[ERROR] Sheets connection failed: {e}")
        return None


# ╔══════════════════════════════════════════════════════════╗
# ║               GOOGLE DRIVE SYNC                         ║
# ╚══════════════════════════════════════════════════════════╝


def sync_photos_from_drive() -> dict:
    """Sync student photos from Google Drive → local student_faces/."""
    print("[INFO] Starting Google Drive photo sync...")
    service = None
    try:
        creds = get_google_credentials()
        if not creds:
            return {"success": False, "error": "No credentials"}

        service = build("drive", "v3", credentials=creds)
        os.makedirs(FACES_DIR, exist_ok=True)

        folder_query = f"name='{DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false"
        folder_results = (
            service.files().list(q=folder_query, fields="files(id, name)").execute()
        )
        folders = folder_results.get("files", [])
        if not folders:
            return {"success": False, "error": f"Folder '{DRIVE_FOLDER_NAME}' not found"}

        folder_id = folders[0]["id"]
        query = f"'{folder_id}' in parents and (mimeType='image/jpeg' or mimeType='image/png' or mimeType='image/jpg') and trashed=false"
        results = (
            service.files()
            .list(q=query, fields="files(id, name, mimeType)", pageSize=100)
            .execute()
        )
        files = results.get("files", [])

        downloaded, skipped = 0, 0
        for file in files:
            local_path = os.path.join(FACES_DIR, file["name"])
            if os.path.exists(local_path):
                skipped += 1
                continue
            try:
                request = service.files().get_media(fileId=file["id"])
                fh = io.BytesIO()
                downloader = MediaIoBaseDownload(fh, request)
                done = False
                while not done:
                    _, done = downloader.next_chunk()
                with open(local_path, "wb") as f:
                    fh.seek(0)
                    f.write(fh.read())
                fh.close()
                downloaded += 1
            except Exception as e:
                print(f"[ERROR] Download failed {file['name']}: {e}")

        return {"success": True, "downloaded": downloaded, "skipped": skipped}
    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        service = None
        gc.collect()


# ╔══════════════════════════════════════════════════════════╗
# ║             ATTENDANCE / SHEETS LOGIC                   ║
# ╚══════════════════════════════════════════════════════════╝


def delete_sheet_from_cloud(subject: str) -> bool:
    sh = connect_to_sheets()
    if not sh:
        return False
    try:
        ws = sh.worksheet(subject)
        sh.del_worksheet(ws)
        return True
    except Exception as e:
        print(f"[ERROR] Delete sheet failed: {e}")
        return False


def update_attendance_matrix(subject: str, present_students: set) -> str:
    sh = connect_to_sheets()
    if not sh:
        return "Connection Failed"
    try:
        try:
            ws = sh.worksheet(subject)
        except Exception:
            ws = sh.add_worksheet(title=subject, rows="100", cols="20")

        data = ws.get_all_values()
        if not data or (len(data) > 0 and "Student Name" not in data[0]):
            all_students = sorted(list(set(known_names)))
            if not all_students:
                return "No students found in system"
            df = pd.DataFrame({"Student Name": all_students})
            ws.clear()
            ws.update(
                range_name="A1",
                values=[df.columns.values.tolist()] + df.values.tolist(),
            )
            data = ws.get_all_values()

        headers = data[0]
        rows = data[1:]
        df = pd.DataFrame(rows, columns=headers)
        current_session_col = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        if current_session_col not in df.columns:
            df[current_session_col] = "0"

        all_registered = sorted(list(set(known_names)))
        existing = df["Student Name"].values.tolist() if "Student Name" in df.columns else []
        for student in all_registered:
            if student not in existing:
                new_row = {col: "0" for col in df.columns}
                new_row["Student Name"] = student
                df = pd.concat([df, pd.DataFrame([new_row])], ignore_index=True)

        if "Student Name" not in df.columns:
            return "Critical Error: 'Student Name' column missing"

        for index, row in df.iterrows():
            if row["Student Name"] in present_students:
                df.at[index, current_session_col] = "1"

        ws.clear()
        ws.update(range_name="A1", values=[df.columns.values.tolist()] + df.values.tolist())
        return "Success"
    except Exception as e:
        return f"Error: {e}"


def clear_sheet_data(subject: str) -> str:
    global student_stats_cache
    sh = connect_to_sheets()
    if not sh:
        return "Connection Failed"
    try:
        ws = sh.worksheet(subject)
        all_students = sorted(list(set(known_names)))
        if not all_students:
            return "No student data loaded"
        df = pd.DataFrame({"Student Name": all_students})
        ws.clear()
        ws.update(range_name="A1", values=[df.columns.values.tolist()] + df.values.tolist())
        student_stats_cache = {name: 0.0 for name in all_students}
        return "Success"
    except Exception as e:
        return f"Error: {e}"


def get_student_stats(subject: str) -> Optional[list]:
    """Returns list of dicts with Student Name, Total Present, Total Days, Percentage."""
    global student_stats_cache
    sh = connect_to_sheets()
    if not sh:
        return None
    try:
        try:
            ws = sh.worksheet(subject)
        except Exception:
            all_students = sorted(list(set(known_names)))
            if not all_students:
                return None
            student_stats_cache = {name: 0.0 for name in all_students}
            return [
                {"Student Name": n, "Total Present": 0, "Total Days": 0, "Percentage": 0.0}
                for n in all_students
            ]

        data = ws.get_all_records()
        df = pd.DataFrame(data)
        if data and "Student Name" in df.columns:
            date_cols = [c for c in df.columns if c != "Student Name"]
        else:
            all_students = sorted(list(set(known_names)))
            df = pd.DataFrame({"Student Name": all_students})
            date_cols = []

        if not date_cols:
            df["Total Present"] = 0
            df["Total Days"] = 0
            df["Percentage"] = 0.0
        else:
            for col in date_cols:
                df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0)
            df["Total Present"] = df[date_cols].sum(axis=1)
            df["Total Days"] = len(date_cols)
            df["Percentage"] = (df["Total Present"] / df["Total Days"] * 100).round(1)

        new_cache = {}
        for _, row in df.iterrows():
            new_cache[row["Student Name"]] = row["Percentage"]
        student_stats_cache = new_cache

        return df[["Student Name", "Total Present", "Total Days", "Percentage"]].to_dict(
            orient="records"
        )
    except Exception as e:
        print(f"[ERROR] get_student_stats failed: {e}")
        return None


def fetch_all_stats(subject: str):
    global student_stats_cache
    if not subject:
        return
    sh = connect_to_sheets()
    if not sh:
        return
    try:
        ws = sh.worksheet(subject)
        data = ws.get_all_records()
        if not data:
            student_stats_cache = {}
            return
        df = pd.DataFrame(data)
        if "Student Name" not in df.columns:
            return
        date_cols = [c for c in df.columns if c != "Student Name"]
        stats = {}
        if not date_cols:
            for _, row in df.iterrows():
                stats[row["Student Name"]] = 0.0
        else:
            for col in date_cols:
                df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0)
            df["Total Present"] = df[date_cols].sum(axis=1)
            df["Total Days"] = len(date_cols)
            for _, row in df.iterrows():
                perc = (row["Total Present"] / row["Total Days"] * 100) if row["Total Days"] > 0 else 0.0
                stats[row["Student Name"]] = round(perc, 1)
        student_stats_cache = stats
    except Exception as e:
        print(f"[ERROR] fetch_all_stats: {e}")


# ╔══════════════════════════════════════════════════════════╗
# ║                  FACE LOADER                            ║
# ╚══════════════════════════════════════════════════════════╝


def load_faces():
    global known_encodings, known_names, faces_ready
    faces_ready = False

    search_path = FACES_DIR
    if not os.path.exists(search_path):
        os.makedirs(search_path, exist_ok=True)
        print("[WARNING] No student faces folder found.")
        faces_ready = True
        return

    known_encodings = []
    known_names = []
    print(f"[INFO] Loading faces from {search_path}...")

    for filename in os.listdir(search_path):
        if filename.lower().endswith((".jpg", ".jpeg", ".png")):
            raw_name = os.path.splitext(filename)[0]
            name = re.sub(r"[_\-\s0-9]+$", "", raw_name)
            path = os.path.join(search_path, filename)
            try:
                pil_img = Image.open(path)
                if pil_img.mode != "RGB":
                    if pil_img.mode == "RGBA":
                        bg = Image.new("RGB", pil_img.size, (255, 255, 255))
                        bg.paste(pil_img, mask=pil_img.split()[3])
                        pil_img = bg
                    else:
                        pil_img = pil_img.convert("RGB")

                w, h = pil_img.size
                if max(w, h) > MAX_FACE_IMAGE_PIXELS:
                    ratio = MAX_FACE_IMAGE_PIXELS / max(w, h)
                    pil_img = pil_img.resize(
                        (int(w * ratio), int(h * ratio)), Image.LANCZOS
                    )

                img = np.ascontiguousarray(np.array(pil_img, dtype=np.uint8))
                del pil_img

                encs = face_recognition.face_encodings(img)
                del img

                if len(encs) > 0:
                    known_encodings.append(encs[0])
                    known_names.append(name)
                    print(f"[INFO] Loaded face: {name}")
                else:
                    print(f"[WARNING] No face in: {filename}")
                gc.collect()
            except Exception as e:
                print(f"[ERROR] Failed to load {filename}: {e}")

    print(f"[INFO] Total faces loaded: {len(known_names)}")
    faces_ready = True
    gc.collect()


# ╔══════════════════════════════════════════════════════════╗
# ║                  CAMERA LOGIC                           ║
# ╚══════════════════════════════════════════════════════════╝


def run_camera():
    """Background thread — captures frames, runs face recognition, stores JPEG bytes."""
    global is_capturing, video_capture, detected_in_session
    global current_frame_bytes, current_status_text, current_status_color

    cap = None
    try:
        with camera_lock:
            if video_capture is not None:
                try:
                    video_capture.release()
                except Exception:
                    pass
                video_capture = None
                time.sleep(0.3)

            cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)
            if not cap.isOpened():
                cap.release()
                cap = cv2.VideoCapture(0)
            if not cap.isOpened():
                with frame_lock:
                    current_status_text = "Error: Camera not available"
                    current_status_color = "red"
                is_capturing = False
                return

            cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
            cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
            video_capture = cap

        frame_skip = 0
        last_faces_data = []

        while is_capturing:
            try:
                if cap is None or not cap.isOpened():
                    break
                ret, frame = cap.read()
                if not ret or frame is None:
                    time.sleep(0.1)
                    continue

                display_frame = frame.copy()

                if frame_skip % 10 == 0 and faces_ready:
                    try:
                        small = cv2.resize(frame, (0, 0), fx=0.25, fy=0.25)
                        rgb = np.ascontiguousarray(cv2.cvtColor(small, cv2.COLOR_BGR2RGB))
                        locs = face_recognition.face_locations(rgb, model="hog")
                        encs = face_recognition.face_encodings(rgb, locs) if locs else []
                        del small, rgb

                        current_faces = []
                        snap_enc = known_encodings.copy()
                        snap_names = known_names.copy()

                        for enc, loc in zip(encs, locs):
                            name = "Unknown"
                            perc_text = ""
                            color = (0, 0, 255)
                            if snap_enc:
                                matches = face_recognition.compare_faces(snap_enc, enc, tolerance=0.55)
                                dists = face_recognition.face_distance(snap_enc, enc)
                                if len(dists) > 0:
                                    best = np.argmin(dists)
                                    if matches[best]:
                                        name = snap_names[best]
                                        detected_in_session.add(name)
                                        perc = student_stats_cache.get(name, 0.0)
                                        perc_text = f"{perc}%"
                                        color = (0, 255, 0) if perc >= 75.0 else (0, 0, 255)

                            t, r, b, l = [v * 4 for v in loc]
                            current_faces.append((t, r, b, l, name, color, perc_text))

                        last_faces_data = current_faces

                        with frame_lock:
                            if detected_in_session:
                                current_status_text = f"Detected: {', '.join(sorted(detected_in_session))}"
                                current_status_color = "green"
                            else:
                                current_status_text = "Scanning..."
                                current_status_color = "gray"
                    except Exception as fe:
                        print(f"[WARNING] Face detection error: {fe}")

                for t, r, b, l, name, color, txt in last_faces_data:
                    cv2.rectangle(display_frame, (l, t), (r, b), color, 2)
                    cv2.putText(display_frame, f"{name} {txt}", (l, t - 6), cv2.FONT_HERSHEY_DUPLEX, 0.7, color, 1)

                _, buf = cv2.imencode(".jpg", display_frame, [int(cv2.IMWRITE_JPEG_QUALITY), 60])
                with frame_lock:
                    current_frame_bytes = buf.tobytes()

                frame_skip += 1
                time.sleep(0.05)
            except Exception as e:
                print(f"[ERROR] Camera loop: {e}")
                time.sleep(0.5)
    except Exception as e:
        print(f"[ERROR] Camera fatal: {e}")
    finally:
        with camera_lock:
            if cap is not None:
                try:
                    cap.release()
                except Exception:
                    pass
            if video_capture is cap:
                video_capture = None
        with frame_lock:
            current_frame_bytes = None
        is_capturing = False
        print("[INFO] Camera stopped")


# ╔══════════════════════════════════════════════════════════╗
# ║                   FASTAPI APP                           ║
# ╚══════════════════════════════════════════════════════════╝


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load faces on startup."""
    print("[INFO] Starting VisionMark API...")
    threading.Thread(target=load_faces, daemon=True).start()
    yield
    # Shutdown
    global is_capturing, video_capture
    is_capturing = False
    with camera_lock:
        if video_capture is not None:
            try:
                video_capture.release()
            except Exception:
                pass
            video_capture = None
    gc.collect()
    print("[INFO] VisionMark API shutdown.")


app = FastAPI(title="VisionMark API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Pydantic Models ─────────────────────────────────────────


class LoginRequest(BaseModel):
    subject: str
    password: str


class AdminLoginRequest(BaseModel):
    password: str


class AddSubjectRequest(BaseModel):
    name: str
    password: str


class DeleteSubjectRequest(BaseModel):
    name: str


# ── Health ───────────────────────────────────────────────────


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "faces_loaded": len(known_names),
        "faces_ready": faces_ready,
    }


# ── Config / Subjects ───────────────────────────────────────


@app.get("/api/subjects")
def get_subjects():
    """Public list of subject names (no passwords)."""
    cfg = load_config()
    return {"subjects": list(cfg.get("subjects", {}).keys())}


# ── Auth ─────────────────────────────────────────────────────


@app.post("/api/login")
def login(req: LoginRequest):
    global current_subject
    cfg = load_config()
    stored = cfg.get("subjects", {}).get(req.subject)
    if stored and stored == req.password:
        current_subject = req.subject
        threading.Thread(target=fetch_all_stats, args=(current_subject,), daemon=True).start()
        return {"success": True, "subject": req.subject}
    raise HTTPException(status_code=401, detail="Invalid credentials")


@app.post("/api/admin/login")
def admin_login(req: AdminLoginRequest):
    cfg = load_config()
    if req.password == cfg.get("admin_password", "admin"):
        return {"success": True}
    raise HTTPException(status_code=401, detail="Wrong admin password")


# ── Admin ────────────────────────────────────────────────────


@app.get("/api/admin/subjects")
def admin_get_subjects():
    cfg = load_config()
    return {"subjects": cfg.get("subjects", {})}


@app.post("/api/admin/subjects")
def add_subject(req: AddSubjectRequest):
    global app_config
    cfg = load_config()
    cfg["subjects"][req.name] = req.password
    if save_config(cfg):
        app_config = cfg
        return {"success": True}
    raise HTTPException(500, "Failed to save config")


@app.delete("/api/admin/subjects")
def remove_subject(req: DeleteSubjectRequest):
    global app_config
    cfg = load_config()
    if req.name in cfg.get("subjects", {}):
        delete_sheet_from_cloud(req.name)
        del cfg["subjects"][req.name]
        save_config(cfg)
        app_config = cfg
        return {"success": True}
    raise HTTPException(404, "Subject not found")


@app.post("/api/admin/sync-drive")
def trigger_drive_sync():
    result = sync_photos_from_drive()
    if result["success"]:
        threading.Thread(target=load_faces, daemon=True).start()
    return result


# ── Camera / Scanning ────────────────────────────────────────


@app.post("/api/camera/start")
def start_camera():
    global is_capturing, detected_in_session, current_frame_bytes
    global current_status_text, current_status_color, camera_thread

    if is_capturing:
        return {"status": "already_running"}

    if camera_thread is not None and camera_thread.is_alive():
        is_capturing = False
        camera_thread.join(timeout=3.0)
        time.sleep(0.3)

    detected_in_session = set()
    current_frame_bytes = None
    current_status_text = "Scanning..."
    current_status_color = "gray"
    is_capturing = True

    camera_thread = threading.Thread(target=run_camera, daemon=True)
    camera_thread.start()
    return {"status": "started"}


@app.post("/api/camera/stop")
def stop_camera():
    global is_capturing
    is_capturing = False
    return {"status": "stopped"}


@app.get("/api/camera/status")
def camera_status():
    with frame_lock:
        return {
            "is_capturing": is_capturing,
            "status_text": current_status_text,
            "status_color": current_status_color,
            "detected": sorted(list(detected_in_session)),
            "faces_ready": faces_ready,
        }


@app.get("/api/camera/feed")
def video_feed():
    """MJPEG stream endpoint — consumed by <img> tag in React."""

    def generate():
        while is_capturing:
            with frame_lock:
                frame = current_frame_bytes
            if frame:
                yield (
                    b"--frame\r\n"
                    b"Content-Type: image/jpeg\r\n\r\n" + frame + b"\r\n"
                )
            time.sleep(0.05)

    return StreamingResponse(
        generate(), media_type="multipart/x-mixed-replace; boundary=frame"
    )


@app.get("/api/camera/snapshot")
def camera_snapshot():
    """Single base64-encoded JPEG frame."""
    with frame_lock:
        frame = current_frame_bytes
    if frame:
        b64 = base64.b64encode(frame).decode("utf-8")
        return {"frame": b64}
    return {"frame": None}


# ── Attendance ───────────────────────────────────────────────


@app.post("/api/attendance/save")
def save_attendance(subject: str = Query(...)):
    global detected_in_session
    if not detected_in_session:
        raise HTTPException(400, "No students detected")
    result = update_attendance_matrix(subject, detected_in_session)
    if result == "Success":
        get_student_stats(subject)
        count = len(detected_in_session)
        detected_in_session = set()
        return {"success": True, "count": count}
    raise HTTPException(500, result)


@app.get("/api/attendance/stats")
def attendance_stats(subject: str = Query(...)):
    data = get_student_stats(subject)
    if data is not None:
        return {"stats": data}
    return {"stats": []}


@app.post("/api/attendance/clear")
def clear_attendance(subject: str = Query(...)):
    result = clear_sheet_data(subject)
    if result == "Success":
        return {"success": True}
    raise HTTPException(500, result)


# ── Run ──────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)
