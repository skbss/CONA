import type { Metadata } from 'next';
import { LoginClient } from './LoginClient';

export const metadata: Metadata = {
  title: 'Sign in to CONA',
  openGraph: { title: 'Sign in', description: 'Sign in to your CONA account.' },
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 bg-neutral-50">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="text-3xl font-bold text-primary-600">CONA</span>
          <p className="mt-2 text-sm text-neutral-500">Sign in to access your personalized nutrition profile</p>
        </div>
        <LoginClient />
        <p className="mt-6 text-center text-xs text-neutral-400">
          Recommendations are informational only and not a substitute for professional medical or dietitian advice.
        </p>
      </div>
    </main>
  );
}
