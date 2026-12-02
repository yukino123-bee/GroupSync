# Render Deployment Guide for GroupSync Backend

## 1. Deploy on Render
1. Push the `/home/jed/agent-workspace/Groupsync/backend` folder to a GitHub repository (e.g., `groupsync-backend`).
2. Log in to [Render](https://dashboard.render.com).
3. Click "New +" -> "Web Service".
4. Connect your GitHub repository.
5. Configuration settings:
   - Name: `groupsync-backend`
   - Runtime: `Python 3`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Instance Type: `Free`
6. Add Environment Variables:
   - `DATABASE_URL`: Your PostgreSQL database URL (you can create a free PostgreSQL database directly in Render and paste its Internal/External Database URL here, or use SQLite for testing).
   - `SECRET_KEY`: Any long random secret string.
   - `ALGORITHM`: `HS256`
   - `ACCESS_TOKEN_EXPIRE_MINUTES`: `1440`
   - `FRONTEND_URL`: `*` (allows mobile apps and web origins).

## 2. Connect Mobile App to Render Backend
Once Render gives you your live service URL (e.g. `https://groupsync-backend.onrender.com`), update your mobile app environment file at `/home/jed/agent-workspace/Groupsync/mobile/.env`:

```bash
EXPO_PUBLIC_API_URL=https://groupsync-backend.onrender.com/api
```
