import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'HomeClean Ops | Tamil Nadu Command Center',
  description: 'Operations, live dispatch, service catalog, and partner KYC dashboard.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F9F8] text-[#0F172A]">{children}</body>
    </html>
  );
}
