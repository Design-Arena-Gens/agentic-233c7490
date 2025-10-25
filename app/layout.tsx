import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'JD Sports Canada Coupons',
  description: 'Find the best working JD Sports Canada coupon code right now.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
