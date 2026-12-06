import './globals.css';
import { ToastProvider } from '@/components/ui';
import { BuildingDefs } from '@/components/Art';

export const metadata = {
  title: 'SNERITH ENGINEERS Attendance',
  description: 'Attendance and vouchers for SNERITH ENGINEERS',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'SNERITH', statusBarStyle: 'default' }
};
export const viewport = { themeColor: '#232D73', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body><BuildingDefs /><ToastProvider>{children}</ToastProvider></body>
    </html>
  );
}
