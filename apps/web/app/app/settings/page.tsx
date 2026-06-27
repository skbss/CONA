import type { Metadata } from 'next';
import { Disclosure } from '@/components/Disclosure';

export const metadata: Metadata = {
  title: 'Settings',
  openGraph: { title: 'CONA Settings' },
};

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-8 text-3xl font-bold text-neutral-900">Settings</h1>

      {/* Basic settings — shown immediately */}
      <div className="space-y-4">
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
          <h2 className="mb-4 font-semibold text-neutral-800">Health profile</h2>
          <p className="mb-4 text-sm text-neutral-500">
            Your profile powers every recommendation. Keep it up-to-date as your goals evolve.
          </p>
          <a href="/onboarding" className="btn-primary inline-flex py-2 px-5 text-sm">
            Edit health profile
          </a>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
          <h2 className="mb-4 font-semibold text-neutral-800">Privacy & data controls</h2>
          <div className="space-y-3 text-sm">
            <ToggleSetting
              label="Personalized recommendations"
              description="Uses your health profile to tailor results"
              defaultChecked
            />
            <ToggleSetting
              label="Analytics participation"
              description="Helps improve CONA for everyone — de-identified and never sold"
              defaultChecked={false}
            />
            <ToggleSetting
              label="Precise location for seasonal produce"
              description="Requires opt-in; coarse region used otherwise"
              defaultChecked={false}
            />
          </div>
        </section>
      </div>

      {/* Advanced settings — one deliberate step deeper */}
      <div className="mt-4 rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200">
        <Disclosure label="Advanced settings" className="p-2">
          <div className="space-y-4 px-4 pb-4">
            <section>
              <h3 className="mb-3 text-sm font-semibold text-neutral-700">Data export & deletion</h3>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button type="button" className="btn-ghost py-2 px-4 text-sm">
                  Export my data (JSON)
                </button>
                <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50">
                  Delete my account
                </button>
              </div>
            </section>
            <section>
              <h3 className="mb-1 text-sm font-semibold text-neutral-700">Units</h3>
              <select className="rounded-xl border border-neutral-200 px-3 py-2 text-sm">
                <option value="metric">Metric (g, ml)</option>
                <option value="imperial">Imperial (oz, cups)</option>
              </select>
            </section>
          </div>
        </Disclosure>
      </div>

      <p className="mt-8 text-center text-xs text-neutral-400">
        Recommendations are informational only and not a substitute for professional medical or dietitian advice.
      </p>
    </div>
  );
}

function ToggleSetting({ label, description, defaultChecked }: { label: string; description: string; defaultChecked: boolean }) {
  return (
    <label className="flex items-start justify-between gap-4 cursor-pointer">
      <div>
        <div className="font-medium text-neutral-800">{label}</div>
        <div className="text-xs text-neutral-500">{description}</div>
      </div>
      <input
        type="checkbox"
        defaultChecked={defaultChecked}
        className="mt-0.5 h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
      />
    </label>
  );
}
