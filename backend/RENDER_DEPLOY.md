# Render Deployment Guide for GroupSync Backend

## 1. Deploy on Render
1. Push the `backend` folder (or monorepo with Root Directory set to `backend`) to GitHub.
2. Log in to [Render](https://dashboard.render.com).
3. Click "New +" -> "Web Service" and connect your GitHub repository.
4. Configuration settings:
   - Name: `groupsync-backend`
   - Runtime: `Python 3`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips='*'`
   - Health Check Path: `/api/health`
5. Add Environment Variables:
   - `ENVIRONMENT`: `production`
   - `DOCS_ENABLED`: `false`
   - `DATABASE_URL`: Your Render PostgreSQL Internal/External Database URL.
   - `SECRET_KEY`: A long random secret string (at least 32 characters).
   - `ALGORITHM`: `HS256`
   - `ACCESS_TOKEN_EXPIRE_MINUTES`: `1440`
   - `FRONTEND_URL`: `https://gsync-silk.vercel.app` (comma-separated if you have multiple web origins).
   - `UPLOAD_DIR`: Persistent disk mount path on Render (e.g. `/var/data/uploads`).

## 2. Connect Web & Mobile Apps
- Web (`frontend`): Set `VITE_API_URL=https://groupsync-7nif.onrender.com/api` in Vercel Environment Variables (also set as the production default in `frontend/src/api/client.js`).
- Mobile (`mobile`): `EXPO_PUBLIC_API_URL=https://groupsync-7nif.onrender.com/api` in `mobile/eas.json` and `mobile/.env`.
