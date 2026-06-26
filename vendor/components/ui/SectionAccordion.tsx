'use client';

import { ReactNode } from 'react';

interface SectionAccordionProps {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
  persistentContent?: ReactNode;
  className?: string;
  persistentContentClassName?: string;
}

export default function SectionAccordion({
  title,
  isOpen,
  onToggle,
  children,
  persistentContent,
  className = 'mb-6',
  persistentContentClassName = 'bg-white p-6 border-t border-gray-200',
}: SectionAccordionProps) {
  return (
    <div className={`border border-gray-200 rounded-lg overflow-hidden ${className}`}>
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-5 py-4 bg-gray-600 text-white font-semibold"
      >
        <span>{title}</span>
        <span className="text-xl">{isOpen ? '▾' : '▴'}</span>
      </button>

      {isOpen && <div className="bg-white p-6 space-y-6">{children}</div>}
      {persistentContent && <div className={persistentContentClassName}>{persistentContent}</div>}
    </div>
  );
}

