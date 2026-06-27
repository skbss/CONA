import type { Metadata } from 'next';
import { AnalyzeClient } from './AnalyzeClient';

export const metadata: Metadata = {
  title: 'Analyze ingredients',
  openGraph: { title: 'Ingredient analysis', description: 'Analyze your ingredients with CONA.' },
};

export default function AnalyzePage() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900">What&apos;s in your kitchen?</h1>
        <p className="mt-2 text-neutral-500">Add your ingredients below. CONA will analyze nutrition and recommend recipes — no account required.</p>
      </div>
      <AnalyzeClient />
    </div>
  );
}
