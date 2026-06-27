'use client';

import { useState } from 'react';
import { Disclosure }  from '@/components/Disclosure';
import { NutritionResult } from './NutritionResult';
import { RecipeList }      from './RecipeList';
import type { IngredientInput, NutritionAnalysisResult, RecipeDTO } from '@cona/types';

type MeasurementUnit = 'g' | 'oz' | 'cup' | 'tbsp' | 'tsp' | 'piece' | 'serving';
type IngredientForm  = 'raw' | 'cooked' | 'frozen' | 'canned' | 'dried';

interface LocalIngredient {
  id:       string;
  name:     string;
  quantity: number;
  unit:     MeasurementUnit;
  form:     IngredientForm;
}

type OptimizationMode = 'nutrition' | 'comfort';

const COOKING_METHODS = ['raw', 'boiled', 'steamed', 'roasted', 'fried', 'sauteed', 'grilled', 'baked'] as const;

export function AnalyzeClient() {
  const [ingredients, setIngredients]     = useState<LocalIngredient[]>([]);
  const [query, setQuery]                 = useState('');
  const [mode, setMode]                   = useState<OptimizationMode>('nutrition');
  const [cookingMethod, setCookingMethod] = useState<string>('raw');
  const [analysis, setAnalysis]           = useState<NutritionAnalysisResult | null>(null);
  const [recipes, setRecipes]             = useState<RecipeDTO[]>([]);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState<string | null>(null);

  function addIngredient() {
    const trimmed = query.trim();
    if (!trimmed) return;
    const newItem: LocalIngredient = {
      id:       `custom-${Date.now()}`,
      name:     trimmed,
      quantity: 100,
      unit:     'g',
      form:     'raw',
    };
    setIngredients((prev) => [...prev, newItem]);
    setQuery('');
  }

  function removeIngredient(id: string) {
    setIngredients((prev) => prev.filter((i) => i.id !== id));
  }

  function updateIngredient(id: string, field: keyof LocalIngredient, value: string | number) {
    setIngredients((prev) =>
      prev.map((i) => (i.id === id ? { ...i, [field]: value } : i)),
    );
  }

  async function analyze() {
    if (ingredients.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const inputs: IngredientInput[] = ingredients.map((i) => ({
        ingredientId: i.id,
        quantity:     i.quantity,
        unit:         i.unit,
        form:         i.form,
      }));

      const [analysisRes, recipesRes] = await Promise.all([
        fetch(`${process.env['NEXT_PUBLIC_API_URL'] ?? ''}/api/analysis/analyze`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ingredients: inputs, cookingMethod }),
          credentials: 'include',
        }),
        fetch(`${process.env['NEXT_PUBLIC_API_URL'] ?? ''}/api/analysis/recommend`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ingredients: inputs, optimizationMode: mode, limit: 5 }),
          credentials: 'include',
        }),
      ]);

      if (!analysisRes.ok) throw new Error('Analysis failed');
      if (!recipesRes.ok)  throw new Error('Recommendations failed');

      const analysisData = await analysisRes.json() as { data: NutritionAnalysisResult };
      const recipesData  = await recipesRes.json() as { data: { recipes: RecipeDTO[] } };

      setAnalysis(analysisData.data);
      setRecipes(recipesData.data.recipes);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Quick ingredient entry — the primary / simple path */}
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
        <h2 className="mb-4 font-semibold text-neutral-800">Add ingredients</h2>

        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addIngredient()}
            placeholder="e.g. spinach, chicken breast, turmeric…"
            maxLength={128}
            className="flex-1 rounded-xl border border-neutral-300 px-4 py-3 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
          <button type="button" onClick={addIngredient} className="btn-primary px-5 py-3">Add</button>
        </div>

        {/* Ingredient list */}
        {ingredients.length > 0 && (
          <ul className="mt-4 space-y-2">
            {ingredients.map((ing) => (
              <li key={ing.id} className="flex items-center gap-3 rounded-xl bg-neutral-50 px-4 py-2.5">
                <span className="flex-1 text-sm font-medium text-neutral-800">{ing.name}</span>

                {/* Advanced quantity controls — progressive disclosure (always visible but compact) */}
                <input
                  type="number"
                  value={ing.quantity}
                  min={1}
                  max={10000}
                  onChange={(e) => updateIngredient(ing.id, 'quantity', Number(e.target.value))}
                  className="w-16 rounded-lg border border-neutral-200 px-2 py-1 text-center text-xs"
                  aria-label={`Quantity for ${ing.name}`}
                />
                <select
                  value={ing.unit}
                  onChange={(e) => updateIngredient(ing.id, 'unit', e.target.value)}
                  className="rounded-lg border border-neutral-200 px-2 py-1 text-xs"
                  aria-label={`Unit for ${ing.name}`}
                >
                  {(['g', 'oz', 'cup', 'tbsp', 'tsp', 'piece', 'serving'] as MeasurementUnit[]).map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
                <select
                  value={ing.form}
                  onChange={(e) => updateIngredient(ing.id, 'form', e.target.value)}
                  className="rounded-lg border border-neutral-200 px-2 py-1 text-xs"
                  aria-label={`Form for ${ing.name}`}
                >
                  {(['raw', 'cooked', 'frozen', 'canned', 'dried'] as IngredientForm[]).map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => removeIngredient(ing.id)}
                  aria-label={`Remove ${ing.name}`}
                  className="ml-1 rounded-full p-1 text-neutral-400 hover:bg-neutral-200 hover:text-neutral-700"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Advanced options — progressive disclosure */}
        <Disclosure label="Advanced options" count={2} className="mt-4">
          <div className="mt-3 grid grid-cols-2 gap-4 px-1">
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">Cooking method</label>
              <select
                value={cookingMethod}
                onChange={(e) => setCookingMethod(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm"
              >
                {COOKING_METHODS.map((m) => (
                  <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">Optimization mode</label>
              <div className="flex rounded-xl border border-neutral-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMode('nutrition')}
                  className={`flex-1 py-2 text-xs font-medium transition-colors ${mode === 'nutrition' ? 'bg-primary-500 text-white' : 'text-neutral-600 hover:bg-neutral-50'}`}
                >
                  Optimize nutrition
                </button>
                <button
                  type="button"
                  onClick={() => setMode('comfort')}
                  className={`flex-1 py-2 text-xs font-medium transition-colors ${mode === 'comfort' ? 'bg-primary-500 text-white' : 'text-neutral-600 hover:bg-neutral-50'}`}
                >
                  Comfort & familiar
                </button>
              </div>
            </div>
          </div>
        </Disclosure>

        {error && (
          <div role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={analyze}
          disabled={ingredients.length === 0 || loading}
          className="btn-primary mt-5 w-full py-3"
        >
          {loading ? 'Analyzing…' : `Analyze ${ingredients.length > 0 ? `${ingredients.length} ingredient${ingredients.length > 1 ? 's' : ''}` : 'ingredients'}`}
        </button>
      </div>

      {/* Results — shown progressively once analysis runs */}
      {analysis && (
        <>
          <NutritionResult result={analysis} />
          <RecipeList recipes={recipes} />
        </>
      )}
    </div>
  );
}
