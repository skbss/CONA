import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  // Private app — no user data in OG tags
  openGraph: { title: 'CONA App', description: 'Your personalized culinary nutrition analysis.' },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      {/* App nav */}
      <nav className="sticky top-0 z-50 border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="text-xl font-bold text-primary-600">CONA</Link>
          <div className="flex items-center gap-1">
            <NavLink href="/app/analyze">Analyze</NavLink>
            <NavLink href="/app/recipes">Recipes</NavLink>
            <NavLink href="/app/meal-plan">Meal plan</NavLink>
            <NavLink href="/app/household">Household</NavLink>
          </div>
          <Link href="/app/settings" aria-label="Settings"
            className="rounded-full p-2 text-neutral-500 hover:bg-neutral-100">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0..." />
            </svg>
          </Link>
        </div>
      </nav>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-lg px-3 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
    >
      {children}
    </Link>
  );
}
