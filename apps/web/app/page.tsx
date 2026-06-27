import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CONA — Culinary Optimization & Nutrition Analysis',
};

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-neutral-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-primary-600">CONA</span>
            <span className="hidden text-xs text-neutral-400 sm:block">Culinary Optimization & Nutrition Analysis</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-ghost py-2 px-4 text-sm">Sign in</Link>
            <Link href="/onboarding" className="btn-primary py-2 px-4 text-sm">Get started free</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto flex max-w-4xl flex-col items-center px-4 py-24 text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary-50 px-4 py-1.5 text-sm font-medium text-primary-700">
          <span className="h-2 w-2 rounded-full bg-primary-500" />
          Web-first launch · Phase 1
        </div>
        <h1 className="mb-6 text-5xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-6xl">
          What&apos;s in your fridge,{' '}
          <span className="text-primary-600">optimized</span>
        </h1>
        <p className="mb-10 max-w-2xl text-xl text-neutral-500">
          Tell CONA your ingredients. Get a nutritionally optimized recipe matched to your health goals — in under 90 seconds. No calorie counting. No guilt. Just better eating.
        </p>
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <Link href="/onboarding" className="btn-primary px-8 py-4 text-base">
            Analyze my ingredients
          </Link>
          <Link href="/app/analyze" className="btn-ghost px-8 py-4 text-base">
            Try without an account
          </Link>
        </div>
      </section>

      {/* Feature cards */}
      <section className="mx-auto max-w-6xl px-4 pb-24">
        <div className="grid gap-6 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
              <div className="mb-3 text-3xl">{f.icon}</div>
              <h3 className="mb-2 font-semibold text-neutral-900">{f.title}</h3>
              <p className="text-sm text-neutral-500">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Personas */}
      <section className="bg-primary-50 py-24">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="mb-12 text-center text-3xl font-bold text-neutral-900">Built for real kitchens</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {PERSONAS.map((p) => (
              <div key={p.name} className="rounded-2xl bg-white p-6 shadow-sm">
                <div className="mb-1 font-semibold text-neutral-900">{p.name}</div>
                <div className="mb-3 text-xs text-neutral-400">{p.subtitle}</div>
                <p className="text-sm text-neutral-600">{p.quote}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-neutral-200 bg-white py-8">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-neutral-400">
          CONA v0.1 · Recommendations are informational only and not a substitute for professional medical or dietitian advice.
        </div>
      </footer>
    </main>
  );
}

const FEATURES = [
  {
    icon: '🧪',
    title: 'Bioavailability analysis',
    description: 'See how cooking method and ingredient pairings change what your body actually absorbs.',
  },
  {
    icon: '🤝',
    title: 'Ingredient synergies',
    description: 'Iron + Vitamin C = 3× absorption. Turmeric + black pepper = 2000% curcumin boost. We flag these.',
  },
  {
    icon: '🏠',
    title: 'Household mode',
    description: 'One meal plan that works for everyone\'s dietary restrictions — vegan, gluten-free, nut-free, all at once.',
  },
];

const PERSONAS = [
  {
    name: 'Sarah, 34 · Chicago',
    subtitle: 'The Busy Optimizer',
    quote: '"Fast, nutritionally dense recipes using what\'s already in my fridge. No logging apps that just count."',
  },
  {
    name: 'Ravi, 48 · Bengaluru',
    subtitle: 'The Health Seeker',
    quote: '"I need ingredient combinations that manage glycemic load. CONA explains the why, not just what."',
  },
  {
    name: 'Maya, 26 · London',
    subtitle: 'The Household Chef',
    quote: '"One meal plan for vegan, gluten-free, and no-restrictions flatmates. Finally, a single app for all of us."',
  },
];
