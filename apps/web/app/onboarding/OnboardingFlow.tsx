'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProgressBar } from '@/components/ProgressBar';
import { TapCard }     from '@/components/TapCard';

const TOTAL_STEPS = 6;

type DietaryStyle = 'omnivore' | 'vegetarian' | 'vegan' | 'keto' | 'paleo' | 'mediterranean' | 'low-fodmap' | 'gluten-free';
type HealthGoal = 'weight-management' | 'muscle-gain' | 'blood-sugar-control' | 'gut-health' | 'energy' | 'heart-health' | 'anti-inflammatory';
type Allergen = 'gluten' | 'dairy' | 'nuts' | 'peanuts' | 'soy' | 'shellfish' | 'fish' | 'eggs' | 'sesame';
type Region = 'us' | 'in' | 'uk' | 'other';

interface OnboardingState {
  dietaryStyle: DietaryStyle | null;
  healthGoals:  HealthGoal[];
  allergies:    Allergen[];
  region:       Region | null;
}

const DIETARY_OPTIONS: { value: DietaryStyle; label: string; emoji: string }[] = [
  { value: 'omnivore',      label: 'Omnivore',       emoji: '🥩' },
  { value: 'vegetarian',    label: 'Vegetarian',     emoji: '🥗' },
  { value: 'vegan',         label: 'Vegan',          emoji: '🌱' },
  { value: 'keto',          label: 'Keto',           emoji: '🥑' },
  { value: 'paleo',         label: 'Paleo',          emoji: '🍖' },
  { value: 'mediterranean', label: 'Mediterranean',  emoji: '🫒' },
  { value: 'low-fodmap',    label: 'Low-FODMAP',     emoji: '🫁' },
  { value: 'gluten-free',   label: 'Gluten-free',    emoji: '🌾' },
];

const HEALTH_GOAL_OPTIONS: { value: HealthGoal; label: string; emoji: string; description: string }[] = [
  { value: 'weight-management',    label: 'Weight management',   emoji: '⚖️', description: 'Manage body weight sustainably' },
  { value: 'muscle-gain',          label: 'Muscle gain',         emoji: '💪', description: 'Support strength & muscle growth' },
  { value: 'blood-sugar-control',  label: 'Blood sugar control', emoji: '🩸', description: 'Keep glycemic load in check' },
  { value: 'gut-health',           label: 'Gut health',          emoji: '🦠', description: 'Improve digestion & microbiome' },
  { value: 'energy',               label: 'Energy',              emoji: '⚡', description: 'Sustain energy throughout the day' },
  { value: 'heart-health',         label: 'Heart health',        emoji: '❤️', description: 'Reduce cardiovascular risk' },
  { value: 'anti-inflammatory',    label: 'Anti-inflammatory',   emoji: '🌿', description: 'Reduce chronic inflammation' },
];

const ALLERGEN_OPTIONS: { value: Allergen; label: string; emoji: string }[] = [
  { value: 'gluten',    label: 'Gluten',    emoji: '🌾' },
  { value: 'dairy',     label: 'Dairy',     emoji: '🥛' },
  { value: 'nuts',      label: 'Tree nuts', emoji: '🌰' },
  { value: 'peanuts',   label: 'Peanuts',   emoji: '🥜' },
  { value: 'soy',       label: 'Soy',       emoji: '🫘' },
  { value: 'shellfish', label: 'Shellfish', emoji: '🦐' },
  { value: 'fish',      label: 'Fish',      emoji: '🐟' },
  { value: 'eggs',      label: 'Eggs',      emoji: '🥚' },
  { value: 'sesame',    label: 'Sesame',    emoji: '🌿' },
];

const REGION_OPTIONS: { value: Region; label: string; emoji: string }[] = [
  { value: 'us', label: 'United States', emoji: '🇺🇸' },
  { value: 'in', label: 'India',         emoji: '🇮🇳' },
  { value: 'uk', label: 'United Kingdom',emoji: '🇬🇧' },
  { value: 'other', label: 'Other',      emoji: '🌍' },
];

export function OnboardingFlow() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [showSkipConfirm, setShowSkipConfirm] = useState(false);
  const [state, setState] = useState<OnboardingState>({
    dietaryStyle: null,
    healthGoals:  [],
    allergies:    [],
    region:       null,
  });

  function canAdvance(): boolean {
    if (step === 1) return state.dietaryStyle !== null;
    if (step === 2) return state.healthGoals.length > 0;
    if (step === 5) return state.region !== null;
    return true;
  }

  function next() {
    if (step < TOTAL_STEPS) setStep((s) => s + 1);
    else finish();
  }

  function finish() {
    // TODO: POST /api/users/me/health-profile
    router.push('/app/analyze');
  }

  function skipAll() {
    router.push('/app/analyze?skipped=true');
  }

  if (showSkipConfirm) {
    return <SkipConfirmation onContinue={() => setShowSkipConfirm(false)} onSkip={skipAll} />;
  }

  return (
    <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-neutral-200">
      <div className="mb-6">
        <ProgressBar current={step} total={TOTAL_STEPS} label="Setting up your nutrition profile" />
      </div>

      <div className="min-h-[280px]">
        {step === 1 && (
          <Step title="How do you eat?" description="Pick the style that fits best — you can change it later.">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {DIETARY_OPTIONS.map((o) => (
                <TapCard
                  key={o.value}
                  emoji={o.emoji}
                  label={o.label}
                  selected={state.dietaryStyle === o.value}
                  onSelect={() => setState((s) => ({ ...s, dietaryStyle: o.value }))}
                />
              ))}
            </div>
          </Step>
        )}

        {step === 2 && (
          <Step title="What are your health goals?" description="Pick up to 3. These guide every recommendation.">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {HEALTH_GOAL_OPTIONS.map((o) => (
                <TapCard
                  key={o.value}
                  emoji={o.emoji}
                  label={o.label}
                  description={o.description}
                  selected={state.healthGoals.includes(o.value)}
                  multiSelect
                  onSelect={() =>
                    setState((s) => ({
                      ...s,
                      healthGoals: s.healthGoals.includes(o.value)
                        ? s.healthGoals.filter((g) => g !== o.value)
                        : s.healthGoals.length < 3
                          ? [...s.healthGoals, o.value]
                          : s.healthGoals,
                    }))
                  }
                />
              ))}
            </div>
          </Step>
        )}

        {step === 3 && (
          <Step title="Any food allergies?" description="Select all that apply — we'll hard-filter these out.">
            <div className="grid grid-cols-3 gap-3">
              {ALLERGEN_OPTIONS.map((o) => (
                <TapCard
                  key={o.value}
                  emoji={o.emoji}
                  label={o.label}
                  selected={state.allergies.includes(o.value)}
                  multiSelect
                  onSelect={() =>
                    setState((s) => ({
                      ...s,
                      allergies: s.allergies.includes(o.value)
                        ? s.allergies.filter((a) => a !== o.value)
                        : [...s.allergies, o.value],
                    }))
                  }
                />
              ))}
            </div>
            {state.allergies.length === 0 && (
              <p className="mt-3 text-center text-sm text-neutral-400">No allergies? Just tap Next.</p>
            )}
          </Step>
        )}

        {step === 4 && (
          <Step title="Any ingredients you dislike?" description="Optional — we'll avoid suggesting them.">
            <DislikedIngredientsInput />
          </Step>
        )}

        {step === 5 && (
          <Step title="Where are you cooking?" description="Helps us surface seasonal and locally available ingredients.">
            <div className="grid grid-cols-2 gap-3">
              {REGION_OPTIONS.map((o) => (
                <TapCard
                  key={o.value}
                  emoji={o.emoji}
                  label={o.label}
                  selected={state.region === o.value}
                  onSelect={() => setState((s) => ({ ...s, region: o.value }))}
                />
              ))}
            </div>
          </Step>
        )}

        {step === 6 && (
          <Step title="You're all set!" description="CONA will now personalize every recommendation to your profile.">
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <span className="text-6xl">🎉</span>
              <p className="text-neutral-600">
                Dietary style: <strong>{state.dietaryStyle}</strong><br />
                Goals: <strong>{state.healthGoals.join(', ') || 'None set'}</strong><br />
                Allergies: <strong>{state.allergies.join(', ') || 'None'}</strong>
              </p>
            </div>
          </Step>
        )}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setShowSkipConfirm(true)}
          className="text-sm text-neutral-400 underline underline-offset-2 hover:text-neutral-600"
        >
          Skip
        </button>

        <div className="flex gap-3">
          {step > 1 && (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="btn-ghost py-2 px-4">
              Back
            </button>
          )}
          <button
            type="button"
            onClick={next}
            disabled={!canAdvance()}
            className="btn-primary py-2 px-6"
          >
            {step === TOTAL_STEPS ? 'Start cooking' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Step({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="animate-fade-in">
      <h2 className="mb-1 text-xl font-bold text-neutral-900">{title}</h2>
      <p className="mb-6 text-sm text-neutral-500">{description}</p>
      {children}
    </div>
  );
}

function DislikedIngredientsInput() {
  const [input, setInput] = useState('');
  const [items, setItems] = useState<string[]>([]);

  function add() {
    const trimmed = input.trim();
    if (trimmed && !items.includes(trimmed) && items.length < 50) {
      setItems((prev) => [...prev, trimmed]);
      setInput('');
    }
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="e.g. cilantro, liver…"
          maxLength={128}
          className="flex-1 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        <button type="button" onClick={add} className="btn-primary py-2 px-4 text-sm">Add</button>
      </div>
      {items.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {items.map((item) => (
            <span key={item} className="flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-700">
              {item}
              <button
                type="button"
                onClick={() => setItems((prev) => prev.filter((i) => i !== item))}
                aria-label={`Remove ${item}`}
                className="ml-1 text-neutral-400 hover:text-neutral-700"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function SkipConfirmation({ onContinue, onSkip }: { onContinue: () => void; onSkip: () => void }) {
  return (
    <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-neutral-200 text-center">
      <span className="text-4xl">⚡</span>
      <h2 className="mt-4 text-xl font-bold text-neutral-900">Continue for personalized nutrition insights</h2>
      <p className="mt-2 text-sm text-neutral-500">
        — or skip if you&apos;re in a rush. You can finish your health profile anytime in Settings.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button type="button" onClick={onContinue} className="btn-primary px-8 py-3">
          Continue setup
        </button>
        <button type="button" onClick={onSkip} className="btn-ghost px-8 py-3">
          Skip for now
        </button>
      </div>
    </div>
  );
}
