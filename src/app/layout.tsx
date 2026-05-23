// src/app/layout.tsx
import type { Metadata, Viewport } from 'next';
import { Sora, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/components/ui/AuthProvider';
import { Navbar } from '@/components/ui/Navbar';
import { PWAInstallBanner } from '@/components/ui/PWAInstallBanner';
import { MobileNav } from '@/components/ui/MobileNav';

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'FlightApp — Book Smarter',
  description: 'Search, book, and manage flights with real-time seat selection.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'FlightApp',
  },
};

export const viewport: Viewport = {
  themeColor: '#0f172a',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sora.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-slate-950 text-slate-50 font-sora antialiased min-h-screen">
        <AuthProvider>
          <Navbar />
          <main className="min-h-[calc(100vh-4rem)] pb-16 sm:pb-0">{children}</main>
          <MobileNav />
          <PWAInstallBanner />
        </AuthProvider>
      </body>
    </html>
  );
}
