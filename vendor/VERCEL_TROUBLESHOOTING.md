# Vercel Deployment Troubleshooting

## Current Issue: "We encountered an internal error"

This is a generic Vercel error. Follow these steps to resolve:

## Step 1: Check Vercel Dashboard Build Logs

1. Go to: https://vercel.com/prabhas-projects-0ea6425f/greenpro-vendor
2. Click on the failed deployment
3. Check the **Build Logs** tab for specific error messages
4. Look for:
   - Memory errors
   - Timeout errors
   - Missing dependencies
   - Environment variable issues

## Step 2: Set Environment Variables in Vercel

**CRITICAL**: Environment variables must be set in Vercel dashboard:

1. Go to: https://vercel.com/prabhas-projects-0ea6425f/greenpro-vendor/settings/environment-variables
2. Add these variables:

```
NEXT_PUBLIC_API_BASE_URL = https://gp-backend-siab.onrender.com
NEXT_PUBLIC_RECAPTCHA_SITE_KEY = 6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4
```

3. Set for: **Production**, **Preview**, and **Development**
4. Click **Save**
5. **Redeploy** after adding variables

## Step 3: Try Alternative Deployment Methods

### Option A: Deploy via Vercel Dashboard (Recommended)

1. Push your code to Git (GitHub/GitLab/Bitbucket)
2. Go to Vercel Dashboard
3. Click **Deployments** → **New Deployment**
4. Select your repository
5. Vercel will auto-detect Next.js settings
6. Add environment variables if not already set
7. Click **Deploy**

### Option B: Use Vercel CLI with Debug Mode

```bash
vercel --prod --debug
```

This will show more detailed error messages.

### Option C: Try Preview Deployment First

```bash
vercel
```

This creates a preview deployment which might give better error messages.

## Step 4: Check for Common Issues

### Issue 1: Large Files
- The `.vercelignore` file has been created to exclude unnecessary files
- Large files in `public/docs/` might cause issues

### Issue 2: Node Version
- Vercel should auto-detect Node 18+ from package.json
- If issues persist, set in Vercel Dashboard → Settings → General → Node.js Version: `20.x`

### Issue 3: Build Timeout
- If build takes too long, check for:
  - Large dependencies (xlsx library is included)
  - Slow API calls during build
  - Large static files

### Issue 4: Memory Issues
- The xlsx library can be memory-intensive
- If you see memory errors, consider:
  - Upgrading Vercel plan
  - Optimizing the xlsx import (dynamic import)

## Step 5: Verify Local Build

Your local build works fine:
```bash
npm run build
```

This confirms the code is correct. The issue is Vercel-specific.

## Step 6: Contact Vercel Support

If all else fails:

1. Go to: https://vercel.com/support
2. Provide:
   - Deployment URL: https://vercel.com/prabhas-projects-0ea6425f/greenpro-vendor/DzovR4Ygae7Vg5vU5P8Bh12fog4o
   - Error message: "We encountered an internal error"
   - Build logs from dashboard
   - Local build works successfully

## Quick Fix Checklist

- [ ] Check Vercel dashboard build logs for specific errors
- [ ] Set environment variables in Vercel dashboard
- [ ] Try deploying via Git instead of CLI
- [ ] Try preview deployment first (`vercel` without `--prod`)
- [ ] Check Vercel status page: https://www.vercel-status.com/
- [ ] Clear Vercel cache and redeploy
- [ ] Verify Node version in Vercel settings

## Recommended Next Steps

1. **First**: Check the build logs in Vercel dashboard (most important)
2. **Second**: Set environment variables in Vercel dashboard
3. **Third**: Try deploying via Git repository instead of CLI
4. **Fourth**: If still failing, contact Vercel support with build logs
