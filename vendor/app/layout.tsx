import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import 'sweetalert2/dist/sweetalert2.min.css';
import './globals.css';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';
import { VendorFormBusyProvider } from '@/context/VendorFormBusyContext';
import { VendorNavGateProvider } from '@/context/VendorNavGateContext';

const inter = Inter({ subsets: ['latin'], variable: '--font-urn-sans', display: 'swap' });

export const viewport = {
  width: 'device-width',
  initialScale: 1,
} as const;

export const metadata: Metadata = {
  title: 'GreenPro Vendor Portal',
  description: 'Vendor management portal for GreenPro',
  icons: {
    icon: [
      { url: '/vendor/favicon.ico' },
    ],
    apple: [
      { url: '/vendor/favicon.ico' },
    ],
    shortcut: [
      { url: '/vendor/favicon.ico' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="min-w-0">
      <body className={`${inter.className} ${inter.variable} min-w-0 antialiased`}>
        <AuthProvider>
          <VendorNavGateProvider>
            <VendorFormBusyProvider>
              {children}
            </VendorFormBusyProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  maxWidth: 'min(28rem, calc(100vw - 2rem))',
                  wordBreak: 'break-word',
                  overflowWrap: 'anywhere',
                  whiteSpace: 'normal',
                },
              }}
            />
          </VendorNavGateProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
