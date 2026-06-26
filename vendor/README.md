# GreenPro Vendor Portal - Frontend

Modern Next.js 14 vendor application with TypeScript, Tailwind CSS, and React Hook Form.

## Features

- ✅ Next.js 14 with App Router
- ✅ TypeScript
- ✅ Tailwind CSS with custom green theme
- ✅ React Hook Form for form validation
- ✅ React Hot Toast for notifications
- ✅ Google reCAPTCHA integration
- ✅ Context API for authentication state
- ✅ Protected routes with middleware
- ✅ Modern, responsive UI design

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Backend API running on `http://localhost:3000`

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create `.env.local` file (already created with default values):
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6LcGlm8sAAAAAJBL4eljxHATkqJNJHBTheNwJXo3
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3001/vendor](http://localhost:3001/vendor) in your browser

## Project Structure

```
app/
├── (auth)/              # Auth pages (signup, login, etc.)
├── dashboard/           # Dashboard page
├── profile/             # Profile pages
│   ├── edit/           # Edit profile
│   └── change-password/ # Change password
├── product-registration/ # Product registration (coming soon)
├── layout.tsx           # Root layout
└── globals.css          # Global styles

components/
└── layout/              # Layout components
    ├── Sidebar.tsx
    ├── Header.tsx
    ├── Footer.tsx
    └── MainLayout.tsx

context/
└── AuthContext.tsx      # Authentication context

services/
├── auth.service.ts      # Auth API calls
└── vendor.service.ts    # Vendor API calls

utils/
└── api.ts              # Axios instance with interceptors

middleware.ts           # Route protection middleware
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Pages

### Public Pages
- `/signup` - Vendor registration
- `/login` - User login
- `/forgot-password` - Password reset request
- `/reset-password/[token]` - Password reset

### Protected Pages
- `/dashboard` - Main dashboard (coming soon)
- `/profile/edit` - Edit vendor profile
- `/profile/change-password` - Change password
- `/product-registration` - Product registration (coming soon)

## Authentication Flow

1. User registers at `/signup`
2. After registration, user is redirected to `/login`
3. User logs in with email and password
4. JWT tokens are stored in cookies
5. Protected routes are accessible
6. User can logout from header dropdown

## API Integration

The app connects to the NestJS backend API. Make sure:
- Backend is running on `http://localhost:3000`
- CORS is properly configured in the backend
- Environment variables are set correctly

## Styling

The app uses Tailwind CSS with a custom green theme matching the GreenPro brand:
- Primary green colors for buttons and accents
- Purple header matching the design
- Clean, modern card-based layouts
- Responsive design for all screen sizes

## Notes

- For local testing, reCAPTCHA can be bypassed using `test-token` in development mode
- All forms include proper validation
- Toast notifications provide user feedback
- Protected routes automatically redirect to login if not authenticated
