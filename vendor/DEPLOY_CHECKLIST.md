# Vercel Deployment Checklist

## ✅ Pre-Deployment Checklist

### 1. Environment Variables (CRITICAL - Must be set in Vercel Dashboard)

Go to: **Vercel Dashboard → Your Project → Settings → Environment Variables**

Add these variables for **Production**, **Preview**, and **Development**:

```
NEXT_PUBLIC_API_BASE_URL=https://gp-backend-siab.onrender.com
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4
```

**⚠️ IMPORTANT**: Without these, the deployment will fail or the app won't work correctly.

### 2. Verify Local Build Works

```bash
npm run build
```

✅ Your build is working locally - this is confirmed.

### 3. Check Vercel Build Logs

1. Go to: https://vercel.com/prabhas-projects-0ea6425f/greenpro-vendor
2. Click on the failed deployment
3. Open **Build Logs** tab
4. Look for specific error messages (not just "internal error")

## 🔧 Alternative Deployment Methods

### Method 1: Deploy via Vercel Dashboard (RECOMMENDED)

1. **Push code to Git**:
   ```bash
   git add .
   git commit -m "Production ready"
   git push origin main
   ```

2. **Deploy from Vercel Dashboard**:
   - Go to Vercel Dashboard
   - Your project should be connected to your Git repo
   - Click **Deployments** → **Redeploy** or wait for auto-deploy
   - This method is more reliable than CLI

### Method 2: Try Preview Deployment First

```bash
# Deploy to preview (not production)
vercel

# If preview works, then deploy to production
vercel --prod
```

### Method 3: Use Vercel CLI with More Info

```bash
# Get more detailed output
vercel --prod --debug

# Or try with force flag
vercel --prod --force
```

## 🐛 Common Issues & Solutions

### Issue: "Internal Error"
**Solution**: 
- Check build logs in Vercel dashboard (most important)
- Set environment variables
- Try deploying via Git instead of CLI
- Check Vercel status: https://www.vercel-status.com/

### Issue: Build Timeout
**Solution**:
- The xlsx library might be causing slow builds
- Consider upgrading Vercel plan
- Or optimize xlsx import (already done)

### Issue: Missing Environment Variables
**Solution**:
- Set in Vercel Dashboard → Settings → Environment Variables
- Make sure to set for all environments (Production, Preview, Development)

## 📋 Quick Steps to Fix Current Error

1. **FIRST**: Check build logs in Vercel dashboard
   - URL: https://vercel.com/prabhas-projects-0ea6425f/greenpro-vendor
   - Click failed deployment → View Build Logs

2. **SECOND**: Set environment variables in Vercel dashboard
   - Go to Settings → Environment Variables
   - Add both variables listed above

3. **THIRD**: Try deploying via Git
   - Push code to repository
   - Deploy from Vercel dashboard (not CLI)

4. **FOURTH**: If still failing, contact Vercel support
   - Provide deployment URL
   - Provide build logs
   - Mention local build works fine

## ✅ Verification

After deployment succeeds:
- Check if environment variables are accessible
- Test API calls work correctly
- Verify reCAPTCHA works
- Test all major features
