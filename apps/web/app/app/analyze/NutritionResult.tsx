'use client';

import { Disclosure } from '@/components/Disclosure';
import type { NutritionAnalysisResult } from '@cona/types';

interface Props {
  result: NutritionAnalysisResult;
}

export function NutritionResult({ result }: Props) {
  return (
    <div className="animate-fade-in rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
      <h2 className="mb-5 font-semibold text-neutral-800">Nutrition breakdown</h2>

      {/* Macro summary — primary view, always visible */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <MacroTile label="Calories" value={result.totalCalories} unit="kcal" accent />
        <MacroTile label="Protein"  value={result.macros.proteinG} unit="g" />
        <MacroTile label="Carbs"    value={result.macros.carbsG}   unit="g" />
        <MacroTile label="Fats"     value={result.macros.fatsG}    unit="g" />
        <MacroTile label="Fiber"    value={result.macros.fiberG}   unit="g" />
      </div>

      {/* Glycemic load & bioavailability — key signals */}
      <div className="mb-5 flex flex-wrap gap-2">
        <GlBadge load={result.glycemicLoad} />
        <span className="nutrient-badge nutrient-badge-neutral">
          Bioavailability {result.bioavailabilityScore}/5
        </span>
      </div>

      {/* Synergies — always shown if present (high value) */}
      {result.ingredientSynergies.length > 0 && (
        <div className="mb-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">Ingredient synergies</h3>
          <ul className="space-y-2">
            {result.ingredientSynergies.map((s, i) => (
              <li key={i} className={`flex items-start gap-2 rounded-xl px-3 py-2 text-sm ${s.type === 'enhancing' ? 'bg-primary-50 text-primary-800' : 'bg-amber-50 text-amber-800'}`}>
                <span aria-hidden>{s.type === 'enhancing' ? '✓' : '⚠'}</span>
                <span>{s.effect}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Anti-nutrient alerts */}
      {result.antiNutrientAlerts.length > 0 && (
        <div className="mb-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">Anti-nutrient alerts</h3>
          <ul className="space-y-2">
            {result.antiNutrientAlerts.map((a, i) => (
              <li key={i} className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
                <span className="font-medium">{a.compound}</span> in {a.ingredient} reduces {a.affectedNutrient} absorption.{' '}
                <span className="text-amber-700">Tip: {a.mitigation}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Advanced: per-ingredient + cooking impacts */}
      <Disclosure
        label="Per-ingredient breakdown"
        count={result.perIngredient.length}
        className="mt-2"
      >
        <ul className="mt-3 space-y-2">
          {result.perIngredient.map((ing) => (
            <li key={ing.ingredientId} className="flex items-center justify-between rounded-xl bg-neutral-50 px-4 py-2 text-sm">
              <span className="font-medium text-neutral-700">{ing.name}</span>
              <span className="text-neutral-500">{ing.calories} kcal · {ing.macros.proteinG}g P · {ing.macros.carbsG}g C · {ing.macros.fatsG}g F</span>
            </li>
          ))}
        </ul>
      </Disclosure>

      {result.cookingMethodImpact.length > 0 && (
        <Disclosure label="Cooking method impact" count={result.cookingMethodImpact.length} className="mt-2">
          <ul className="mt-3 space-y-2">
            {result.cookingMethodImpact.map((c, i) => (
              <li key={i} className="rounded-xl bg-neutral-50 px-4 py-2 text-sm text-neutral-700">
                <span className="font-medium">{c.ingredientName}</span> — {c.impact}
              </li>
            ))}
          </ul>
        </Disclosure>
      )}

      {result.nutritionalGaps.length > 0 && (
        <Disclosure label="Nutritional gaps" count={result.nutritionalGaps.length} className="mt-2">
          <ul className="mt-3 space-y-2">
            {result.nutritionalGaps.map((g, i) => (
              <li key={i} className="rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-800">
                <span className="font-medium">{g.nutrient}</span>: {g.currentAmount}{g.unit} of {g.recommendedAmount}{g.unit} recommended.{' '}
                Try: {g.suggestions.join(', ')}.
              </li>
            ))}
          </ul>
        </Disclosure>
      )}
    </div>
  );
}

function MacroTile({ label, value, unit, accent }: { label: string; value: number; unit: string; accent?: boolean }) {
  return (
    <div className={`rounded-xl p-3 text-center ${accent ? 'bg-primary-50' : 'bg-neutral-50'}`}>
      <div className={`text-2xl font-bold ${accent ? 'text-primary-700' : 'text-neutral-800'}`}>{value}</div>
      <div className="text-xs text-neutral-500">{unit}</div>
      <div className="mt-0.5 text-xs font-medium text-neutral-600">{label}</div>
    </div>
  );
}

function GlBadge({ load }: { load: 'low' | 'medium' | 'high' }) {
  const styles = {
    low:    'nutrient-badge-green',
    medium: 'nutrient-badge-amber',
    high:   'nutrient-badge-red',
  };
  return <span className={`nutrient-badge ${styles[load]}`}>Glycemic load: {load}</span>;
}
