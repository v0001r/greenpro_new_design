"use client";

import { useId, useMemo } from "react";
import { motion } from "framer-motion";

const WIDTH = 120;
const HEIGHT = 48;

function buildPoints(values: number[]) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const step = WIDTH / (values.length - 1);

  return values.map((v, i) => ({
    x: i * step,
    y: HEIGHT - ((v - min) / range) * (HEIGHT - 8) - 4,
  }));
}

export function KpiSparkline({
  values,
  color = "#27AE60",
  delay = 0,
}: {
  values: number[];
  color?: string;
  delay?: number;
}) {
  const uid = useId().replace(/:/g, "");
  const gradientId = `spark-grad-${uid}`;

  const { linePath, areaPath } = useMemo(() => {
    const points = buildPoints(values);
    const line = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
    const area = `${line} L ${WIDTH} ${HEIGHT} L 0 ${HEIGHT} Z`;
    return { linePath: line, areaPath: area };
  }, [values]);

  return (
    <div className="mt-4 h-12 w-full">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-full w-full overflow-visible"
        aria-hidden
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.28} />
            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <motion.path
          d={areaPath}
          fill={`url(#${gradientId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay }}
        />
        <motion.path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.1, delay, ease: [0.4, 0, 0.2, 1] }}
        />
      </svg>
    </div>
  );
}
