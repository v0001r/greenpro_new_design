# Quick API Endpoint Switch Guide

## 🏠 Switch to Local Development

**Edit `.env.local` file:**
```env
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
```

**Then restart the dev server:**
```bash
# Stop server (Ctrl+C) and run:
npm run dev
```

**Make sure:**
- ✅ Backend API is running on `http://localhost:3000`
- ✅ Next.js will run on `http://localhost:3001`

---

## 🌐 Switch to Live Production

**Edit `.env.local` file:**
```env
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4
NEXT_PUBLIC_API_BASE_URL=https://gp-backend-siab.onrender.com
```

**Then restart the dev server:**
```bash
# Stop server (Ctrl+C) and run:
npm run dev
```

---

## 📦 For Deployment (Vercel/Netlify/etc.)

**Set these environment variables in your platform dashboard:**

1. `NEXT_PUBLIC_API_BASE_URL` = `https://gp-backend-siab.onrender.com`
2. `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` = `6Lchzm8sAAAAAFaYCdfNm1NzMKlEB9CQfsA8suO4`

**Then redeploy your application.**

---

## ⚠️ Important Notes

- Always **restart the dev server** after changing `.env.local`
- If changes don't apply, **clear Next.js cache**: Delete `.next` folder and restart
- `.env.local` is already in `.gitignore` - **never commit it**

---

## 🔍 Verify It's Working

1. Open browser DevTools → Network tab
2. Perform an action (login, fetch data, etc.)
3. Check the API request URL - it should match your current setting

---

**For detailed information, see `API_ENDPOINT_SWITCHING_GUIDE.md`**
