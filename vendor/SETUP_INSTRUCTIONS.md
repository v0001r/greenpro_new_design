# Setup Instructions

## Quick Start

1. **Install Dependencies**
   ```bash
   cd D:\Node\cursor-greenpro-vendor-mern
   npm install
   ```

2. **Environment Variables**
   The `.env.local` file is already created with:
   - `NEXT_PUBLIC_API_BASE_URL=http://localhost:3000` (matches your NestJS backend)
   - `NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6LcGlm8sAAAAAJBL4eljxHATkqJNJHBTheNwJXo3`

3. **Start Development Server**
   ```bash
   npm run dev
   ```
   The app will run on `http://localhost:3001` (see `package.json` dev script)

4. **Make Sure Backend is Running**
   - Your NestJS backend should be running on `http://localhost:3000`
   - If your backend is on a different port, update `NEXT_PUBLIC_API_BASE_URL` in `.env.local`

## Features Implemented

✅ **Authentication Pages**
- Sign Up with reCAPTCHA
- Login with reCAPTCHA
- Forgot Password
- Reset Password

✅ **Protected Pages**
- Dashboard (placeholder)
- Edit Profile
- Change Password
- Product Registration (placeholder)

✅ **Layout Components**
- Sidebar with navigation
- Header with user dropdown
- Footer with dynamic year
- MainLayout wrapper

✅ **Features**
- Context API for auth state
- Protected routes via middleware
- Form validation with React Hook Form
- Toast notifications
- Responsive design
- Modern green theme matching screenshots

## Testing

### For Local Testing (reCAPTCHA)
In development mode, you can use `test-token` as the captchaToken to bypass reCAPTCHA verification.

### API Endpoints Used
- `POST /auth/register-vendor` - Registration
- `POST /auth/login` - Login
- `POST /auth/forgot-password` - Forgot password
- `POST /auth/reset-password` - Reset password
- `GET /vendor/profile` - Get profile
- `PATCH /vendor/profile` - Update profile
- `PATCH /vendor/change-password` - Change password

## Color Theme

The app uses a green and purple color scheme matching your screenshots:
- **Primary Green**: `#16a34a` (primary-600)
- **Purple Header**: `#7e22ce` (purple-700)
- **Light Green Background**: `#f0fdf4` (primary-50)

## Next Steps

1. Install dependencies: `npm install`
2. Start backend: Make sure NestJS backend is running
3. Start frontend: `npm run dev`
4. Visit: `http://localhost:3001/vendor`
5. Test registration and login flows
