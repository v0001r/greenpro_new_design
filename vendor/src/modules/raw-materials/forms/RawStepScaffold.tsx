'use client';

import { useEffect, useState } from 'react';

interface RawStepScaffoldProps {
  title: string;
  readOnly: boolean;
  initialData?: unknown;
  onChange?: (data: unknown) => void;
  supportsUpload?: boolean;
  formulaHint?: string;
}

export default function RawStepScaffold({
  title,
  readOnly,
  initialData,
  onChange,
  supportsUpload = true,
  formulaHint = 'Formula hint text pending backend computation rules.',
}: RawStepScaffoldProps) {
  const initialNotes = typeof initialData === 'object' && initialData !== null && 'notes' in initialData
    ? String((initialData as { notes?: unknown }).notes ?? '')
    : '';
  const [notes, setNotes] = useState(initialNotes);

  useEffect(() => {
    setNotes(initialNotes);
  }, [initialNotes]);

  const handleNotesChange = (value: string) => {
    setNotes(value);
    onChange?.({ notes: value });
  };

  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-800">{title}</h3>

      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4">
        <div className="mb-2 text-sm font-semibold text-gray-700">Placeholder Grid / Table</div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          <div className="h-10 rounded border border-gray-200 bg-white" />
          <div className="h-10 rounded border border-gray-200 bg-white" />
          <div className="h-10 rounded border border-gray-200 bg-white" />
        </div>
      </div>

      <div className="space-y-2 rounded-md border border-gray-200 bg-white p-3">
        <label className="block text-sm font-medium text-gray-700">Computed field (placeholder)</label>
        <input
          value="Auto-calculated value pending integration"
          readOnly
          className="w-full rounded border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-600"
        />
        <p className="text-xs text-blue-700">{formulaHint}</p>
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">Draft notes (local, unsaved)</label>
        <textarea
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
          rows={3}
          readOnly={readOnly}
          className="w-full rounded border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
          placeholder="Type here to simulate per-step unsaved local state..."
        />
      </div>

      {supportsUpload ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4">
          <p className="text-sm font-semibold text-gray-700">Upload area placeholder</p>
          <p className="text-xs text-gray-500">Upload wiring pending for this step.</p>
        </div>
      ) : null}

      <p className="text-sm text-amber-700">API + calculation wiring pending</p>

      {readOnly ? <p className="text-xs text-gray-500">Read-only preview mode</p> : null}
    </section>
  );
}
