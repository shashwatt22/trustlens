# 🚀 Deployment Guide - TrustLens

## Prerequisites
- Vercel account (for frontend)
- Render account (for backend)
- Azure Speech Service account
- Google Gemini API key

---

## 📦 Backend Deployment (Render)

### 1. Prepare Backend
1. Push your code to GitHub
2. Create a new Web Service on Render
3. Connect your GitHub repository
4. Configure the service:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Environment**: Node

### 2. Set Environment Variables on Render
Go to your Render service → Environment tab and add:

```
AZURE_SPEECH_KEY=your_actual_azure_speech_key
AZURE_SPEECH_REGION=your_actual_azure_region
GEMINI_API_KEY=your_actual_gemini_api_key
AI_PROVIDER=gemini
FRONTEND_URL=https://your-frontend-name.vercel.app
```

### 3. Copy Backend URL
After deployment, copy your Render backend URL:
```
https://your-backend-name.onrender.com
```

---

## 🌐 Frontend Deployment (Vercel)

### 1. Prepare Frontend
1. Go to Vercel dashboard
2. Import your GitHub repository
3. Configure the project:
   - **Framework Preset**: Vite
   - **Root Directory**: `./` (leave as root)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

### 2. Set Environment Variables on Vercel
Go to your Vercel project → Settings → Environment Variables:

```
VITE_API_URL=https://your-backend-name.onrender.com
```

**Important**: Paste your actual Render backend URL (from step above)

### 3. Deploy
1. Click "Deploy"
2. Wait for build to complete
3. Copy your Vercel deployment URL

### 4. Update Backend CORS
Go back to Render → Environment Variables and update:
```
FRONTEND_URL=https://your-actual-vercel-url.vercel.app
```

Redeploy the backend service for changes to take effect.

---

## ✅ Verification Checklist

### Backend (Render)
- [ ] Service is deployed and running
- [ ] All environment variables are set
- [ ] No errors in Render logs
- [ ] Test endpoint: `https://your-backend.onrender.com/health` (if you added one)

### Frontend (Vercel)
- [ ] Build completed successfully
- [ ] Environment variable `VITE_API_URL` is set correctly
- [ ] Site loads without errors
- [ ] Dashboard page is visible

### Integration
- [ ] Frontend can connect to backend
- [ ] Voice analysis works end-to-end
- [ ] Text analysis works
- [ ] Link analysis works
- [ ] No CORS errors in browser console

---

## 🔒 Security Notes

### ⚠️ CRITICAL: Remove API Keys from Code
Before deploying, ensure:

1. **Check backend/.env is NOT committed**:
   ```powershell
   git status
   ```
   If you see `.env` listed, remove it:
   ```powershell
   git rm --cached backend/.env
   git commit -m "Remove .env from repository"
   ```

2. **Verify .gitignore includes .env**:
   ```
   .env
   .env.local
   .env.production
   ```

3. **All secrets must be in environment variables**, not in code

---

## 🐛 Troubleshooting

### CORS Error
**Error**: "Not allowed by CORS"
**Fix**: 
1. Check `FRONTEND_URL` on Render matches your Vercel URL exactly
2. Redeploy backend after updating
3. Clear browser cache

### API Connection Failed
**Error**: "Failed to fetch" or network error
**Fix**:
1. Verify `VITE_API_URL` on Vercel is correct
2. Check backend is running on Render
3. Test backend URL directly in browser
4. Redeploy frontend after updating env vars

### Audio Analysis Not Working
**Error**: Transcript empty or service unavailable
**Fix**:
1. Verify `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` on Render
2. Check Render logs for Azure API errors
3. Ensure audio is in WAV format (frontend handles this)

### Gemini API Errors
**Error**: 429 (rate limit) or 401 (unauthorized)
**Fix**:
1. Verify `GEMINI_API_KEY` on Render is correct
2. Check API quota in Google AI Studio
3. Review Render logs for detailed error messages

---

## 📝 Local Development

### Backend
```powershell
cd backend
cp .env.example .env
# Edit .env with your actual keys
npm install
node server.js
```

### Frontend
```powershell
# In root directory
cp .env.example .env.local
# Edit .env.local with local backend URL (http://localhost:3001)
npm install
npm run dev
```

---

## 🔄 Redeployment

### When you make code changes:

**Frontend (Vercel)**:
- Vercel auto-deploys on git push (if connected)
- Or manually redeploy from Vercel dashboard

**Backend (Render)**:
- Render auto-deploys on git push (if auto-deploy enabled)
- Or manually redeploy from Render dashboard

### When you change environment variables:
- **Vercel**: Redeploy required after env var changes
- **Render**: Redeploy required after env var changes

---

**Last Updated**: January 2026

