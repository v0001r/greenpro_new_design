"use client";

import * as React from "react";

type ColorPalettePickerProps = {
  open: boolean;
  onClose: () => void;
  onSelectBackground: (color: string) => void;
  onSelectText: (color: string) => void;
};

const COLORS = [
  "#000000",
  "#434343",
  "#666666",
  "#999999",
  "#b7b7b7",
  "#cccccc",
  "#d9d2e9",
  "#ead1dc",
  "#ffffff",
  "#ff0000",
  "#ff9900",
  "#ffff00",
  "#00ff00",
  "#00ffff",
  "#0000ff",
  "#9900ff",
  "#ff00ff",
  "#f4cccc",
  "#fce5cd",
  "#fff2cc",
  "#d9ead3",
  "#d0e0e3",
  "#cfe2f3",
  "#d9d2e9",
  "#ead1dc",
  "#ea9999",
  "#f9cb9c",
  "#ffe599",
  "#b6d7a8",
  "#a2c4c9",
  "#9fc5e8",
  "#b4a7d6",
  "#d5a6bd",
  "#e06666",
  "#f6b26b",
  "#ffd966",
  "#93c47d",
  "#76a5af",
  "#6fa8dc",
  "#8e7cc3",
  "#c27ba0",
  "#cc0000",
  "#e69138",
  "#f1c232",
  "#6aa84f",
  "#45818e",
  "#3d85c6",
  "#674ea7",
  "#a64d79",
  "#990000",
  "#b45f06",
  "#bf9000",
  "#38761d",
  "#134f5c",
  "#0b5394",
  "#351c75",
  "#741b47",
  "#660000",
  "#783f04",
  "#7f6000",
  "#274e13",
  "#0c343d",
  "#073763",
  "#20124d",
  "#4c1130",
];

function ColorGrid({
  onPick,
}: {
  onPick: (color: string) => void;
}) {
  return (
    <div className="grid grid-cols-8 gap-[1px]">
      {COLORS.map((color, index) => (
        <button
          key={`${color}-${index}`}
          type="button"
          className="h-4 w-4 border border-white/10"
          style={{ backgroundColor: color }}
          onClick={() => onPick(color)}
          aria-label={`Select ${color}`}
        />
      ))}
    </div>
  );
}

export default function ColorPalettePicker({
  open,
  onClose,
  onSelectBackground,
  onSelectText,
}: ColorPalettePickerProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(event.target as Node)) onClose();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={ref}
      className="absolute left-0 top-9 z-[90] w-[330px] rounded-md border border-gray-200 bg-[#f8f8f8] p-1.5 shadow-lg"
      onMouseDown={(event) => event.preventDefault()}
    >
      <span className="absolute -top-1 left-3 h-2 w-2 rotate-45 border-l border-t border-gray-200 bg-[#f8f8f8]" />
      <div className="grid grid-cols-2 gap-1.5">
        <div className="rounded border border-gray-200 bg-white p-1.5">
          <p className="mb-1 text-center text-[10px] text-gray-500">Background Color</p>
          <button
            type="button"
            className="mb-1.5 w-full text-[10px] text-gray-700 hover:text-gray-900"
            onClick={() => onSelectBackground("transparent")}
          >
            Transparent
          </button>
          <ColorGrid onPick={onSelectBackground} />
        </div>
        <div className="rounded border border-gray-200 bg-white p-1.5">
          <p className="mb-1 text-center text-[10px] text-gray-500">Text Color</p>
          <button
            type="button"
            className="mb-1.5 w-full text-[10px] text-gray-700 hover:text-gray-900"
            onClick={() => onSelectText("inherit")}
          >
            Reset to default
          </button>
          <ColorGrid onPick={onSelectText} />
        </div>
      </div>
    </div>
  );
}
