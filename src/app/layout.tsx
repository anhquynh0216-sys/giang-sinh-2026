import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
// Montserrat tự lưu trữ (gồm bộ ký tự vietnamese + latin), không phải tải từ máy chủ Google
import '@fontsource-variable/montserrat';
import './globals.css';
import { SITE } from '@/config/site';

const siteUrl =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${SITE.title} 2026`, template: `%s | ${SITE.title}` },
  description: SITE.description,
  robots: { index: false, follow: false },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    title: `${SITE.title} 2026`,
    description: SITE.tagline,
    images: [{ url: '/chia-se.jpg', width: 1200, height: 630 }],
  },
};

export const viewport: Viewport = { themeColor: '#021227', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
