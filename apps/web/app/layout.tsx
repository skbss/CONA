import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title:       { default: 'CONA — Culinary Optimization & Nutrition Analysis', template: '%s | CONA' },
  description: 'Turn your pantry ingredients into nutritionally optimized, personalized meals in under a minute.',
  keywords:    ['nutrition', 'meal planning', 'culinary intelligence', 'healthy eating', 'recipe recommendations'],
  openGraph: {
    type:        'website',
    siteName:    'CONA',
    title:       'CONA — Culinary Optimization & Nutrition Analysis',
    description: 'Personalized nutrition intelligence for every meal.',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },
  twitter: {
    card:        'summary_large_image',
    title:       'CONA',
    description: 'Personalized nutrition intelligence for every meal.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-neutral-50 text-neutral-900 antialiased">
        {children}
      </body>
    </html>
  );
}
