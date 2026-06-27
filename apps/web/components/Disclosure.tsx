'use client';

import { useState, useId, type ReactNode } from 'react';

interface DisclosureProps {
  label: string;
  count?: number;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

export function Disclosure({ label, count, children, defaultOpen = false, className = '' }: DisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  const triggerId  = useId();

  return (
    <div className={className}>
      <button
        id={triggerId}
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((prev) => !prev)}
        className="disclosure-trigger"
      >
        <span>
          {label}
          {count !== undefined && (
            <span className="ml-1.5 rounded-full bg-neutral-200 px-1.5 py-0.5 text-xs text-neutral-600">
              {count}
            </span>
          )}
        </span>
        <ChevronIcon open={open} />
      </button>

      <div
        id={contentId}
        role="region"
        aria-labelledby={triggerId}
        data-state={open ? 'open' : 'closed'}
        className="disclosure-content"
        hidden={!open}
      >
        {children}
      </div>
    </div>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden
      className={`h-4 w-4 flex-shrink-0 text-neutral-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}
