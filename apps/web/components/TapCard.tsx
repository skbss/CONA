'use client';

interface TapCardProps {
  label: string;
  description?: string;
  emoji?: string;
  selected: boolean;
  onSelect: () => void;
  multiSelect?: boolean;
}

export function TapCard({ label, description, emoji, selected, onSelect, multiSelect = false }: TapCardProps) {
  return (
    <button
      type="button"
      role={multiSelect ? 'checkbox' : 'radio'}
      aria-pressed={selected}
      aria-checked={multiSelect ? selected : undefined}
      onClick={onSelect}
      className="tap-card"
    >
      {emoji && <span className="text-2xl" aria-hidden>{emoji}</span>}
      <span className="font-medium text-neutral-800">{label}</span>
      {description && <span className="text-xs text-neutral-500">{description}</span>}
      {selected && (
        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary-500 text-white">
          <svg aria-hidden className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </span>
      )}
    </button>
  );
}
