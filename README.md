# VisionMark Student Portal — vision-mark.in

Public attendance viewer for students. Reads live data from the same Google Sheet
used by the VisionMark FastAPI attendance system.

## Features

- **Class View**: Select a subject → see full class attendance sheet with stats
- **My Attendance**: Search your name → see attendance across ALL subjects at once
- Live data (refreshes every 2 minutes)
- Dark glassmorphic UI matching VisionMark theme
- Mobile responsive

## Quick Start (Local)

```bash
pip install -r requirements.txt

# Place your service_account.json in this folder
streamlit run app.py
```

Open http://localhost:8501

## Deploy to Streamlit Cloud

1. Push this folder to a GitHub repo (e.g., `visionmark-portal`)

2. Go to [share.streamlit.io](https://share.streamlit.io) → **New app**

3. Select your repo, branch `main`, file `app.py`

4. Go to **Advanced settings** → **Secrets** and paste your service account JSON
   in TOML format (see `.streamlit/secrets.toml.template` for the structure):

   ```toml
   [gcp_service_account]
   type = "service_account"
   project_id = "smartattendance-482513"
   private_key_id = "..."
   private_key = "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   client_email = "app-bot@smartattendance-482513.iam.gserviceaccount.com"
   ...
   ```

5. Click **Deploy** — you'll get a URL like `https://visionmark-portal.streamlit.app`

## Redirect vision-mark.in to Streamlit

Since Streamlit Cloud doesn't support custom domains directly, use one of these:

### Option A: Hostinger redirect (simplest)
1. Hostinger Dashboard → **Domains** → **vision-mark.in** → **Redirects**
2. Add redirect:
   - From: `vision-mark.in` (and `www.vision-mark.in`)
   - To: `https://your-app-name.streamlit.app`
   - Type: **301 Permanent**

### Option B: Hostinger with iframe (keeps your domain in URL bar)
1. Hostinger → **File Manager** → upload this `index.html` to `public_html/`:

   ```html
   <!DOCTYPE html>
   <html>
   <head>
       <title>VisionMark — Student Portal</title>
       <meta name="viewport" content="width=device-width, initial-scale=1">
       <style>
           * { margin: 0; padding: 0; }
           html, body { height: 100%; overflow: hidden; background: #050505; }
           iframe { width: 100%; height: 100%; border: none; }
       </style>
   </head>
   <body>
       <iframe src="https://your-app-name.streamlit.app?embedded=true"></iframe>
   </body>
   </html>
   ```

2. Replace `your-app-name` with your actual Streamlit Cloud URL
3. This keeps `vision-mark.in` in the browser URL bar

### Option C: Cloudflare proxy (advanced)
If you move DNS to Cloudflare, you can use a CNAME + Page Rule to proxy.

## File Structure

```
visionmark-portal/
├── app.py                          # Main Streamlit app
├── requirements.txt                # Python dependencies
├── .streamlit/
│   ├── config.toml                 # Dark theme + server settings
│   └── secrets.toml.template       # Template for cloud deployment
└── README.md
```

## Configuration

| Variable          | Where              | Default                         |
|-------------------|--------------------|---------------------------------|
| `SHEET_ID`        | `app.py` line 15   | Your existing attendance sheet  |
| `CREDENTIALS_FILE`| `app.py` line 17   | `service_account.json`          |
| `CONFIG_FILE`     | `app.py` line 16   | `config.json` (reads subjects)  |
| Cache TTL         | `@st.cache_data`   | 120 seconds (2 min)             |
