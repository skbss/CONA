'use client';

import { useState } from 'react';
import type { RecipeDTO } from '@cona/types';
import { Disclosure } from '@/components/Disclosure';

interface Props {
  recipes: RecipeDTO[];
}

export function RecipeList({ recipes }: Props) {
  if (recipes.length === 0) return null;

  return (
    <div className="animate-fade-in rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-semibold text-neutral-800">Recommended recipes</h2>
        <span className="text-xs text-neutral-400">{recipes.length} matched</span>
      </div>
      <ul className="space-y-4">
        {recipes.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </ul>
    </div>
  );
}

function RecipeCard({ recipe }: { recipe: RecipeDTO }) {
  const [saved, setSaved] = useState(recipe.isSaved);

  async function toggleSave() {
    const method = saved ? 'DELETE' : 'POST';
    await fetch(`${process.env['NEXT_PUBLIC_API_URL'] ?? ''}/api/analysis/saved/${recipe.id}`, {
      method,
      credentials: 'include',
    });
    setSaved(!saved);
  }

  return (
    <li className="rounded-xl ring-1 ring-neutral-200 overflow-hidden">
      {/* Primary view — always visible */}
      <div className="flex items-start gap-4 p-4">
        {recipe.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={recipe.imageUrl}
            alt={recipe.title}
            className="h-20 w-20 flex-shrink-0 rounded-xl object-cover"
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-neutral-900 leading-tight">{recipe.title}</h3>
            <button
              type="button"
              onClick={toggleSave}
              aria-label={saved ? 'Unsave recipe' : 'Save recipe'}
              className={`flex-shrink-0 rounded-full p-1.5 transition-colors ${saved ? 'text-primary-500' : 'text-neutral-300 hover:text-primary-400'}`}
            >
              <svg className="h-5 w-5" fill={saved ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            </button>
          </div>
          <p className="mt-1 text-xs text-neutral-500 line-clamp-2">{recipe.description}</p>

          <div className="mt-2 flex flex-wrap gap-2">
            <span className="nutrient-badge nutrient-badge-neutral">{recipe.prepTimeMinutes + recipe.cookTimeMinutes} min</span>
            <span className="nutrient-badge nutrient-badge-neutral">{recipe.difficulty}</span>
            <span className="nutrient-badge nutrient-badge-neutral">{recipe.cuisineType}</span>
          </div>
        </div>
      </div>

      {/* Why this fits — always shown (high value for user trust) */}
      <div className="border-t border-neutral-100 bg-primary-50 px-4 py-2.5 text-xs text-primary-700">
        <span className="font-medium">Why this fits:</span> {recipe.goalAlignmentReason}
      </div>

      {/* Advanced details — one deliberate step deeper */}
      <Disclosure label="Nutritional details & allergens" className="border-t border-neutral-100">
        <div className="px-4 py-3 text-xs text-neutral-600 space-y-2">
          {recipe.allergenProfile.length > 0 && (
            <div>
              <span className="font-medium text-neutral-700">Allergens: </span>
              {recipe.allergenProfile.join(', ')}
            </div>
          )}
          {recipe.dietaryCompatibility.length > 0 && (
            <div>
              <span className="font-medium text-neutral-700">Suitable for: </span>
              {recipe.dietaryCompatibility.join(', ')}
            </div>
          )}
        </div>
      </Disclosure>
    </li>
  );
}
