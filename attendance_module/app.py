"""
VisionMark Student Portal — vision-mark.in
Public attendance viewer for students.
Connects to the same Google Sheet used by the VisionMark FastAPI backend.
"""

import streamlit as st
import gspread
import pandas as pd
from google.oauth2.service_account import Credentials
import json
import os
from datetime import datetime

# ╔══════════════════════════════════════════════════════════╗
# ║                    CONFIGURATION                        ║
# ╚══════════════════════════════════════════════════════════╝

SHEET_ID = "1VdkFMPasGFSPIhlwbpLbsQMhLhHpxSvftMRLJ4dV5lo"
CONFIG_FILE = "config.json"
CREDENTIALS_FILE = "service_account.json"

SCOPES = [
    "https://spreadsheets.google.com/feeds",
    "https://www.googleapis.com/auth/drive.readonly",
    "https://www.googleapis.com/auth/spreadsheets.readonly",
]

DEFAULT_SUBJECTS = ["Mathematics", "Physics"]

# ╔══════════════════════════════════════════════════════════╗
# ║                    PAGE CONFIG                          ║
# ╚══════════════════════════════════════════════════════════╝

st.set_page_config(
    page_title="VisionMark — Student Portal",
    page_icon="📋",
    layout="wide",
    initial_sidebar_state="collapsed",
)

# ╔══════════════════════════════════════════════════════════╗
# ║                    CUSTOM CSS                           ║
# ╚══════════════════════════════════════════════════════════╝

st.markdown("""
<style>
    /* ── Import Fonts ──────────────────────────────────── */
    @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');

    /* ── Root & Body ───────────────────────────────────── */
    .stApp {
        background: #050505;
        font-family: 'IBM Plex Sans', sans-serif;
    }

    /* Hide default Streamlit branding */
    #MainMenu, footer, header { visibility: hidden; }
    .stDeployButton { display: none; }

    /* ── Custom Scrollbar ──────────────────────────────── */
    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: #0a0a0a; }
    ::-webkit-scrollbar-thumb { background: #1a1a1a; border-radius: 3px; }

    /* ── Hero Section ──────────────────────────────────── */
    .hero-container {
        text-align: center;
        padding: 3rem 1rem 2rem;
        position: relative;
    }

    .hero-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 20px;
        border-radius: 9999px;
        background: rgba(255,255,255,0.03);
        border: 1px solid rgba(255,255,255,0.07);
        font-family: 'JetBrains Mono', monospace;
        font-size: 11px;
        color: rgba(255,255,255,0.4);
        letter-spacing: 0.15em;
        text-transform: uppercase;
        margin-bottom: 1.5rem;
    }

    .hero-badge span.dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #00e5ff;
        display: inline-block;
        animation: pulse-dot 2s ease-in-out infinite;
    }

    @keyframes pulse-dot {
        0%, 100% { opacity: 0.4; box-shadow: 0 0 0 0 rgba(0,229,255,0.3); }
        50% { opacity: 1; box-shadow: 0 0 12px 4px rgba(0,229,255,0.15); }
    }

    .hero-title {
        font-family: 'Outfit', sans-serif;
        font-weight: 800;
        font-size: clamp(2rem, 5vw, 3.2rem);
        line-height: 1.1;
        letter-spacing: -0.02em;
        margin-bottom: 0.5rem;
    }

    .hero-title .white { color: #ffffff; }
    .hero-title .gradient {
        background: linear-gradient(90deg, #00e5ff, #67e8f9, #3b82f6);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
    }

    .hero-subtitle {
        font-family: 'IBM Plex Sans', sans-serif;
        color: rgba(255,255,255,0.3);
        font-size: 1.05rem;
        max-width: 550px;
        margin: 1rem auto 0;
        line-height: 1.6;
    }

    /* ── Glass Cards ───────────────────────────────────── */
    .glass-card {
        background: rgba(255,255,255,0.025);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid rgba(255,255,255,0.06);
        border-radius: 16px;
        padding: 1.5rem;
        margin-bottom: 1rem;
    }

    .glass-card-header {
        font-family: 'Outfit', sans-serif;
        font-weight: 600;
        font-size: 1.1rem;
        color: #ffffff;
        margin-bottom: 1rem;
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .glass-card-header .icon {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
    }

    .icon-cyan { background: rgba(0,229,255,0.1); border: 1px solid rgba(0,229,255,0.15); }
    .icon-green { background: rgba(0,230,118,0.1); border: 1px solid rgba(0,230,118,0.15); }

    /* ── Stat Chips ────────────────────────────────────── */
    .stat-row {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 1.5rem;
    }

    .stat-chip {
        background: rgba(255,255,255,0.03);
        border: 1px solid rgba(255,255,255,0.06);
        border-radius: 12px;
        padding: 16px 24px;
        flex: 1;
        min-width: 140px;
        text-align: center;
    }

    .stat-chip .value {
        font-family: 'Outfit', sans-serif;
        font-weight: 700;
        font-size: 1.8rem;
        color: #ffffff;
        line-height: 1;
    }

    .stat-chip .label {
        font-family: 'JetBrains Mono', monospace;
        font-size: 10px;
        color: rgba(255,255,255,0.3);
        text-transform: uppercase;
        letter-spacing: 0.12em;
        margin-top: 6px;
    }

    .stat-chip.cyan .value { color: #00e5ff; }
    .stat-chip.green .value { color: #00e676; }
    .stat-chip.amber .value { color: #ffab00; }
    .stat-chip.red .value { color: #ff3d71; }

    /* ── Data Table Styling ─────────────────────────────── */
    .stDataFrame {
        border-radius: 12px !important;
        overflow: hidden;
    }

    [data-testid="stDataFrame"] > div {
        border-radius: 12px;
        border: 1px solid rgba(255,255,255,0.06) !important;
    }

    /* ── Tab Styling ───────────────────────────────────── */
    .stTabs [data-baseweb="tab-list"] {
        gap: 4px;
        background: rgba(255,255,255,0.02);
        border-radius: 14px;
        padding: 4px;
        border: 1px solid rgba(255,255,255,0.05);
    }

    .stTabs [data-baseweb="tab"] {
        border-radius: 10px;
        font-family: 'Outfit', sans-serif;
        font-weight: 500;
        font-size: 14px;
        padding: 10px 24px;
        color: rgba(255,255,255,0.4);
    }

    .stTabs [aria-selected="true"] {
        background: rgba(0,229,255,0.08) !important;
        border: 1px solid rgba(0,229,255,0.15) !important;
        color: #00e5ff !important;
    }

    .stTabs [data-baseweb="tab-highlight"] { display: none; }
    .stTabs [data-baseweb="tab-border"] { display: none; }

    /* ── Selectbox / Input Styling ──────────────────────── */
    [data-baseweb="select"] > div,
    .stTextInput > div > div > input {
        background: rgba(255,255,255,0.03) !important;
        border: 1px solid rgba(255,255,255,0.08) !important;
        border-radius: 12px !important;
        color: #e0e0e0 !important;
        font-family: 'IBM Plex Sans', sans-serif !important;
    }

    [data-baseweb="select"] > div:focus-within,
    .stTextInput > div > div > input:focus {
        border-color: rgba(0,229,255,0.3) !important;
        box-shadow: 0 0 0 1px rgba(0,229,255,0.15) !important;
    }

    /* ── Divider ───────────────────────────────────────── */
    .subtle-divider {
        height: 1px;
        background: rgba(255,255,255,0.05);
        margin: 2rem 0;
        border: none;
    }

    /* ── Percentage badge colors ────────────────────────── */
    .perc-high { color: #00e676; font-weight: 600; }
    .perc-mid { color: #ffab00; font-weight: 600; }
    .perc-low { color: #ff3d71; font-weight: 600; }

    /* ── Footer ────────────────────────────────────────── */
    .site-footer {
        text-align: center;
        padding: 3rem 1rem 2rem;
        font-family: 'JetBrains Mono', monospace;
        font-size: 11px;
        color: rgba(255,255,255,0.15);
        letter-spacing: 0.08em;
    }

    .site-footer a {
        color: rgba(0,229,255,0.5);
        text-decoration: none;
    }

    /* ── Streamlit element overrides ────────────────────── */
    .stButton > button {
        background: rgba(0,229,255,0.9) !important;
        color: #050505 !important;
        font-family: 'Outfit', sans-serif !important;
        font-weight: 600 !important;
        border: none !important;
        border-radius: 12px !important;
        padding: 0.6rem 2rem !important;
        box-shadow: 0 0 30px rgba(0,229,255,0.2);
        transition: all 0.2s;
    }

    .stButton > button:hover {
        background: #00e5ff !important;
        box-shadow: 0 0 50px rgba(0,229,255,0.35);
    }

    .stAlert { border-radius: 12px !important; }

    /* ── Student card (for search results) ─────────────── */
    .student-subject-card {
        background: rgba(255,255,255,0.02);
        border: 1px solid rgba(255,255,255,0.06);
        border-radius: 14px;
        padding: 1.25rem;
        margin-bottom: 0.75rem;
    }

    .student-subject-card .subj-name {
        font-family: 'Outfit', sans-serif;
        font-weight: 600;
        font-size: 1rem;
        color: #ffffff;
        margin-bottom: 8px;
    }

    .student-subject-card .subj-stats {
        display: flex;
        gap: 24px;
        font-family: 'JetBrains Mono', monospace;
        font-size: 13px;
        color: rgba(255,255,255,0.5);
    }

    .student-subject-card .subj-stats strong {
        color: #ffffff;
    }
</style>
""", unsafe_allow_html=True)


# ╔══════════════════════════════════════════════════════════╗
# ║                  GOOGLE SHEETS CONNECTION                ║
# ╚══════════════════════════════════════════════════════════╝

@st.cache_resource(ttl=300)
def get_sheets_client():
    """Connect to Google Sheets (cached for 5 min)."""
    try:
        # Try Streamlit secrets first (for cloud deployment)
        try:
            if "gcp_service_account" in st.secrets:
                creds = Credentials.from_service_account_info(
                    st.secrets["gcp_service_account"], scopes=SCOPES
                )
            else:
                raise KeyError("No gcp_service_account in secrets")
        except (FileNotFoundError, KeyError):
            # No secrets.toml — use local service_account.json file
            creds = Credentials.from_service_account_file(
                CREDENTIALS_FILE, scopes=SCOPES
            )
        client = gspread.authorize(creds)
        return client.open_by_key(SHEET_ID)
    except Exception as e:
        st.error(f"Failed to connect to Google Sheets: {e}")
        return None


def get_subjects():
    """Get list of subjects from config.json or worksheet tabs."""
    # Try config file first
    if os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, "r") as f:
                cfg = json.load(f)
            return list(cfg.get("subjects", {}).keys())
        except Exception:
            pass

    # Fallback: read worksheet tabs from the spreadsheet
    sh = get_sheets_client()
    if sh:
        try:
            return [ws.title for ws in sh.worksheets()]
        except Exception:
            pass

    return DEFAULT_SUBJECTS


@st.cache_data(ttl=120)
def load_attendance(subject: str) -> pd.DataFrame | None:
    """Load attendance data for a subject. Cached 2 min."""
    sh = get_sheets_client()
    if not sh:
        return None
    try:
        ws = sh.worksheet(subject)
        data = ws.get_all_records()
        if not data:
            return None

        df = pd.DataFrame(data)
        if "Student Name" not in df.columns:
            return None

        date_cols = [c for c in df.columns if c != "Student Name"]
        if not date_cols:
            df["Total Present"] = 0
            df["Total Days"] = 0
            df["Percentage"] = 0.0
        else:
            for col in date_cols:
                df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0)
            df["Total Present"] = df[date_cols].sum(axis=1).astype(int)
            df["Total Days"] = len(date_cols)
            df["Percentage"] = (df["Total Present"] / df["Total Days"] * 100).round(1)

        return df

    except gspread.exceptions.WorksheetNotFound:
        return None
    except Exception as e:
        st.error(f"Error loading data: {e}")
        return None


def get_summary_df(df: pd.DataFrame) -> pd.DataFrame:
    """Return clean summary table: Name, Present, Total, Percentage."""
    if df is None or df.empty:
        return pd.DataFrame()
    cols = ["Student Name", "Total Present", "Total Days", "Percentage"]
    return df[[c for c in cols if c in df.columns]].copy()


def color_percentage(val):
    """Style percentage values with color."""
    try:
        v = float(val)
        if v >= 75:
            return "color: #00e676; font-weight: 600"
        elif v >= 50:
            return "color: #ffab00; font-weight: 600"
        else:
            return "color: #ff3d71; font-weight: 600"
    except (ValueError, TypeError):
        return ""


# ╔══════════════════════════════════════════════════════════╗
# ║                      HERO SECTION                       ║
# ╚══════════════════════════════════════════════════════════╝

st.markdown("""
<div class="hero-container">
    <div class="hero-badge">
        <span class="dot"></span>
        Student Attendance Portal
    </div>
    <div class="hero-title">
        <span class="white">Anjuman Islam</span><br/>
        <span class="gradient">Abdul Razzaq Kalsekar</span><br/>
        <span class="white">Polytechnic</span>
    </div>
    <p class="hero-subtitle">
        View your attendance records in real-time. Select a subject to see the
        class sheet, or search your name to view all subjects at once.
    </p>
</div>
<div class="subtle-divider"></div>
""", unsafe_allow_html=True)


# ╔══════════════════════════════════════════════════════════╗
# ║                      MAIN TABS                          ║
# ╚══════════════════════════════════════════════════════════╝

subjects = get_subjects()

tab_class, tab_student = st.tabs(["📋  Class Attendance", "🔍  My Attendance"])

# ── TAB 1: Class View ────────────────────────────────────────

with tab_class:
    st.markdown("")  # spacing

    col_select, col_refresh = st.columns([3, 1])

    with col_select:
        selected_subject = st.selectbox(
            "Select Subject",
            options=subjects,
            index=0 if subjects else None,
            key="class_subject",
        )

    with col_refresh:
        st.markdown("<br>", unsafe_allow_html=True)
        if st.button("Refresh Data", key="refresh_class", use_container_width=True):
            load_attendance.clear()
            st.rerun()

    if selected_subject:
        df = load_attendance(selected_subject)

        if df is not None and not df.empty:
            summary = get_summary_df(df)

            # ── Stats Row ──────────────────────────────────
            total_students = len(summary)
            avg_perc = summary["Percentage"].mean() if "Percentage" in summary.columns else 0
            above_75 = (summary["Percentage"] >= 75).sum() if "Percentage" in summary.columns else 0
            below_50 = (summary["Percentage"] < 50).sum() if "Percentage" in summary.columns else 0
            total_sessions = summary["Total Days"].iloc[0] if "Total Days" in summary.columns and len(summary) > 0 else 0

            st.markdown(f"""
            <div class="stat-row">
                <div class="stat-chip">
                    <div class="value">{total_students}</div>
                    <div class="label">Students</div>
                </div>
                <div class="stat-chip cyan">
                    <div class="value">{total_sessions}</div>
                    <div class="label">Sessions</div>
                </div>
                <div class="stat-chip green">
                    <div class="value">{avg_perc:.1f}%</div>
                    <div class="label">Class Average</div>
                </div>
                <div class="stat-chip amber">
                    <div class="value">{above_75}/{total_students}</div>
                    <div class="label">Above 75%</div>
                </div>
                <div class="stat-chip red">
                    <div class="value">{below_50}</div>
                    <div class="label">Below 50%</div>
                </div>
            </div>
            """, unsafe_allow_html=True)

            # ── Data Table ─────────────────────────────────
            styled = (
                summary.style
                .applymap(color_percentage, subset=["Percentage"])
                .format({"Percentage": "{:.1f}%"})
                .set_properties(**{
                    "font-family": "'IBM Plex Sans', sans-serif",
                    "font-size": "14px",
                })
            )

            st.dataframe(
                styled,
                use_container_width=True,
                height=min(len(summary) * 38 + 50, 600),
                hide_index=True,
            )

            # ── Last updated ───────────────────────────────
            date_cols = [c for c in df.columns if c not in ["Student Name", "Total Present", "Total Days", "Percentage"]]
            if date_cols:
                last_session = date_cols[-1]
                st.caption(f"Last session recorded: {last_session}")

        else:
            st.info(f"No attendance data found for **{selected_subject}** yet.")


# ── TAB 2: Student Search ────────────────────────────────────

with tab_student:
    st.markdown("")  # spacing

    search_name = st.text_input(
        "Search your name",
        placeholder="Type your name to search...",
        key="student_search",
    )

    if search_name and len(search_name.strip()) >= 2:
        query = search_name.strip().lower()
        found_any = False

        # ── Search across all subjects ─────────────────────
        all_results = []

        for subject in subjects:
            df = load_attendance(subject)
            if df is None or df.empty:
                continue

            # Fuzzy match: check if query appears anywhere in the name
            matches = df[df["Student Name"].str.lower().str.contains(query, na=False)]

            # Get the raw date columns (everything except computed cols)
            skip_cols = {"Student Name", "Total Present", "Total Days", "Percentage"}
            date_cols = [c for c in df.columns if c not in skip_cols]

            for _, row in matches.iterrows():
                # Build session-wise history
                sessions = []
                for col in date_cols:
                    val = int(row.get(col, 0))
                    sessions.append({"date": col, "present": val == 1})

                all_results.append({
                    "subject": subject,
                    "name": row["Student Name"],
                    "present": int(row.get("Total Present", 0)),
                    "total": int(row.get("Total Days", 0)),
                    "percentage": float(row.get("Percentage", 0)),
                    "sessions": sessions,
                })

        if all_results:
            found_any = True

            # Group by student name
            student_names = list(set(r["name"] for r in all_results))

            for student_name in sorted(student_names):
                student_data = [r for r in all_results if r["name"] == student_name]

                st.markdown(f"""
                <div class="glass-card">
                    <div class="glass-card-header">
                        <div class="icon icon-green">👤</div>
                        {student_name}
                    </div>
                """, unsafe_allow_html=True)

                # Overall stats
                total_present_all = sum(r["present"] for r in student_data)
                total_days_all = sum(r["total"] for r in student_data)
                overall_perc = (total_present_all / total_days_all * 100) if total_days_all > 0 else 0

                st.markdown(f"""
                <div class="stat-row">
                    <div class="stat-chip">
                        <div class="value">{len(student_data)}</div>
                        <div class="label">Subjects</div>
                    </div>
                    <div class="stat-chip cyan">
                        <div class="value">{total_present_all}/{total_days_all}</div>
                        <div class="label">Overall Attendance</div>
                    </div>
                    <div class="stat-chip {'green' if overall_perc >= 75 else ('amber' if overall_perc >= 50 else 'red')}">
                        <div class="value">{overall_perc:.1f}%</div>
                        <div class="label">Overall Percentage</div>
                    </div>
                </div>
                """, unsafe_allow_html=True)

                st.markdown("</div>", unsafe_allow_html=True)

                # Per-subject breakdown with date-wise detail
                for r in student_data:
                    p_class = "perc-high" if r["percentage"] >= 75 else ("perc-mid" if r["percentage"] >= 50 else "perc-low")

                    st.markdown(f"""
                    <div class="student-subject-card">
                        <div class="subj-name">{r["subject"]}</div>
                        <div class="subj-stats">
                            <span>Present: <strong>{r["present"]}</strong></span>
                            <span>Total: <strong>{r["total"]}</strong></span>
                            <span>Percentage: <strong class="{p_class}">{r["percentage"]:.1f}%</strong></span>
                        </div>
                    </div>
                    """, unsafe_allow_html=True)

                    # ── Date-wise session history ──────────────
                    if r["sessions"]:
                        with st.expander(f"Session History — {r['subject']} ({len(r['sessions'])} sessions)"):
                            # Build a table of date/time → Present/Absent
                            session_rows = []
                            for s in r["sessions"]:
                                session_rows.append({
                                    "Date & Time": s["date"],
                                    "Status": "Present" if s["present"] else "Absent",
                                })

                            session_df = pd.DataFrame(session_rows)

                            # Color the Status column
                            def style_status(val):
                                if val == "Present":
                                    return "color: #00e676; font-weight: 600"
                                return "color: #ff3d71; font-weight: 600"

                            styled_sessions = (
                                session_df.style
                                .applymap(style_status, subset=["Status"])
                                .set_properties(**{
                                    "font-family": "'IBM Plex Sans', sans-serif",
                                    "font-size": "13px",
                                })
                            )

                            st.dataframe(
                                styled_sessions,
                                use_container_width=True,
                                height=min(len(session_df) * 38 + 50, 400),
                                hide_index=True,
                            )

        if not found_any:
            st.warning(f'No student found matching "{search_name}". Check your spelling and try again.')

    elif search_name and len(search_name.strip()) < 2:
        st.info("Type at least 2 characters to search.")


# ╔══════════════════════════════════════════════════════════╗
# ║                      FOOTER                             ║
# ╚══════════════════════════════════════════════════════════╝

st.markdown("""
<div class="subtle-divider"></div>
<div class="site-footer">
    VisionMark v2.0 — AI Attendance System<br/>
    Anjuman Islam Abdul Razzaq Kalsekar Polytechnic<br/><br/>
    Data refreshes every 2 minutes &nbsp;·&nbsp;
    <a href="https://vision-mark.in">vision-mark.in</a>
</div>
""", unsafe_allow_html=True)