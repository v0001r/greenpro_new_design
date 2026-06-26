export function BannerProgressRing({
  percent,
  step,
  total,
  label = 'Certification',
  status = 'In progress',
}: {
  percent: number;
  step: number;
  total: number;
  label?: string;
  status?: string;
}) {
  const size = 96;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="flex shrink-0 flex-col items-center gap-1.5">
      <div className="relative grid place-items-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="oklch(1 0 0 / 15%)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e8b84a"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute text-center">
          <p className="text-xl font-bold tabular-nums text-white">{percent}%</p>
        </div>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold text-white">{label}</p>
        <p className="text-[11px] text-white/70">{status}</p>
        <p className="mt-0.5 text-[10px] text-white/50">
          Step {step} of {total}
        </p>
      </div>
    </div>
  );
}
