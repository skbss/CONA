import type { Metadata } from 'next';
import { OnboardingFlow } from './OnboardingFlow';

export const metadata: Metadata = {
  title: 'Set up your nutrition profile',
  // Private page — no user data in OG tags
  openGraph: { title: 'CONA — Set up your profile', description: 'Personalize your nutrition experience.' },
};

export default function OnboardingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12 bg-neutral-50">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <span className="text-3xl font-bold text-primary-600">CONA</span>
        </div>
        <OnboardingFlow />
      </div>
    </main>
  );
}
