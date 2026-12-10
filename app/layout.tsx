import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://fasionik-store.netlify.app'),
  title: 'FASIONIK® — Independent Streetwear',
  description:
    'Bold, expressive independent streetwear. Heavyweight tees, hoodies, cargos, and limited drops built for late nights and main-character energy.',
  keywords: ['Fasionik', 'streetwear', 'independent fashion', 'oversized tees', 'hoodies', 'India streetwear'],
  icons: {
    icon: '/favicon.png?v=4',
    shortcut: '/favicon.png?v=4',
    apple: '/favicon.png?v=4',
  },
  openGraph: {
    title: 'FASIONIK® — Independent Streetwear',
    description:
      'Bold, expressive independent streetwear. Heavyweight tees, hoodies, cargos, and limited drops.',
    url: 'https://fasionik-store.netlify.app',
    siteName: 'FASIONIK',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'FASIONIK Streetwear' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FASIONIK® — Independent Streetwear',
    description: 'Bold, expressive independent streetwear. Heavyweight tees, hoodies, and limited drops.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
