"use client";

import { useId, useMemo } from "react";
import type { UrnPipelineStep } from "@/lib/adminDashboardStats";

/** Green palette — matches reference: pale top → rim/bottom depth. */
const SEGMENT_FILLS = [
  "hsl(142, 38%, 90%)",
  "hsl(142, 42%, 81%)",
  "hsl(142, 48%, 71%)",
  "hsl(142, 54%, 59%)",
  "hsl(142, 60%, 46%)",
  "hsl(142, 58%, 38%)",
] as const;

const RIM_FILL = "hsl(142, 58%, 38%)";
const COUNT_FILL = "#1a1a1a";
const LABEL_FILL = "hsl(220, 12%, 30%)";
const CONNECTOR_STROKE = "hsl(220, 10%, 72%)";
const DOT_FILL = "hsl(220, 8%, 55%)";

const SVG_W = 340;
const SVG_H = 480;

/** Shared min height (px) for URN funnel + paired dashboard chart cards. */
export const URN_PIPELINE_CHART_MIN_HEIGHT = SVG_H + 24;
const CX = SVG_W / 2;
const TOP_W = 300;
const BOTTOM_W = 112;
const RIM_RY = 13;
const BASE_RY = 12;
const SIDE_BOW = 0.11;

type LabelSide = "left" | "right";

/** Half-width of funnel interior at y (smooth taper + inward bow; flat cylinder at bottom). */
function halfWidthAtY(y: number, cylinderTopY: number): number {
  if (y >= cylinderTopY) return BOTTOM_W / 2;
  const t = Math.max(0, Math.min(1, (y - RIM_RY) / (cylinderTopY - RIM_RY)));
  const linear = TOP_W / 2 - (TOP_W / 2 - BOTTOM_W / 2) * t;
  const bow = linear * SIDE_BOW * Math.sin(t * Math.PI);
  return linear - bow;
}

function segmentBandPath(y0: number, y1: number, cylinderTopY: number): string {
  const x0l = CX - halfWidthAtY(y0, cylinderTopY);
  const x0r = CX + halfWidthAtY(y0, cylinderTopY);
  const x1l = CX - halfWidthAtY(y1, cylinderTopY);
  const x1r = CX + halfWidthAtY(y1, cylinderTopY);
  return `M ${x0l} ${y0} L ${x0r} ${y0} L ${x1r} ${y1} L ${x1l} ${y1} Z`;
}

function FunnelLabel({
  step,
  side,
  yCenter,
  edgeX,
}: {
  step: UrnPipelineStep;
  side: LabelSide;
  yCenter: number;
  edgeX: number;
}) {
  const isRight = side === "right";
  const lineLen = 56;
  const lineEndX = isRight ? edgeX + lineLen : edgeX - lineLen;
  const textX = isRight ? lineEndX + 10 : lineEndX - 10;

  return (
    <g aria-label={`${step.label}: ${step.count}`}>
      <line
        x1={edgeX}
        y1={yCenter}
        x2={lineEndX}
        y2={yCenter}
        stroke={CONNECTOR_STROKE}
        strokeWidth={1}
        strokeDasharray="4 3"
      />
      <circle cx={lineEndX} cy={yCenter} r={2.5} fill={DOT_FILL} />
      <text
        x={textX}
        y={yCenter}
        textAnchor={isRight ? "start" : "end"}
        dominantBaseline="middle"
        fill={LABEL_FILL}
        style={{ fontSize: 13, fontWeight: 400, fontFamily: "var(--font-body)" }}
      >
        {step.label}
      </text>
    </g>
  );
}

function FunnelSkeleton({ fillHeight }: { fillHeight?: boolean }) {
  return (
    <div
      className={
        fillHeight
          ? "flex h-full w-full min-h-0 animate-pulse flex-col items-center justify-center py-3"
          : "mx-auto flex max-w-[600px] animate-pulse flex-col items-center py-6"
      }
      style={fillHeight ? { minHeight: URN_PIPELINE_CHART_MIN_HEIGHT } : undefined}
      aria-hidden
    >
      <div className="h-3 w-44 rounded-full bg-gray-200 dark:bg-gray-700" />
      <div
        className="mt-1 w-56 bg-gray-200 dark:bg-gray-700"
        style={{
          height: 380,
          clipPath:
            "polygon(8% 0%, 92% 0%, 78% 85%, 78% 100%, 22% 100%, 22% 85%)",
        }}
      />
    </div>
  );
}

export function UrnPipelineStepper({
  steps,
  loading,
  fillHeight = false,
}: {
  steps: UrnPipelineStep[];
  loading?: boolean;
  /** Stretch to paired dashboard card height (e.g. Products by category). */
  fillHeight?: boolean;
}) {
  const clipId = useId().replace(/:/g, "");
  const sorted = useMemo(
    () => [...steps].sort((a, b) => a.order - b.order),
    [steps]
  );

  if (loading) {
    return <FunnelSkeleton fillHeight={fillHeight} />;
  }

  if (!sorted.length) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50/80 px-4 text-center text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400"
        style={{
          minHeight: fillHeight ? URN_PIPELINE_CHART_MIN_HEIGHT : 200,
          width: fillHeight ? "100%" : undefined,
        }}
      >
        No pipeline data for the selected filters.
      </div>
    );
  }

  const count = sorted.length;
  const bodyTop = RIM_RY;
  const bodyBottom = SVG_H - BASE_RY;
  const segH = (bodyBottom - bodyTop) / count;
  const cylinderTopY = bodyTop + segH * (count - 1);

  const segments = sorted.map((step, index) => {
    const y0 = bodyTop + index * segH;
    const y1 = bodyTop + (index + 1) * segH;
    const fill = SEGMENT_FILLS[Math.min(index, SEGMENT_FILLS.length - 1)];
    const yCenter = (y0 + y1) / 2;
    const side: LabelSide = index % 2 === 0 ? "right" : "left";
    const hw = halfWidthAtY(yCenter, cylinderTopY);
    const edgeX = side === "right" ? CX + hw : CX - hw;

    return { step, index, y0, y1, fill, yCenter, side, edgeX };
  });

  const labelPad = 220;

  return (
    <div
      className={
        fillHeight
          ? "flex h-full w-full min-h-0 items-center justify-center py-3"
          : "mx-auto w-full max-w-[720px] py-3"
      }
      style={fillHeight ? { minHeight: URN_PIPELINE_CHART_MIN_HEIGHT } : undefined}
      role="img"
      aria-label="URN certification pipeline funnel"
    >
      <svg
        viewBox={`${-labelPad} 0 ${SVG_W + labelPad * 2} ${SVG_H}`}
        className="mx-auto block h-auto w-full max-w-[600px]"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <clipPath id={`${clipId}-funnel`}>
            <path
              d={[
                `M ${CX - halfWidthAtY(bodyTop, cylinderTopY)} ${bodyTop}`,
                `L ${CX + halfWidthAtY(bodyTop, cylinderTopY)} ${bodyTop}`,
                `L ${CX + BOTTOM_W / 2} ${cylinderTopY}`,
                `L ${CX + BOTTOM_W / 2} ${bodyBottom}`,
                `A ${BOTTOM_W / 2} ${BASE_RY} 0 0 1 ${CX - BOTTOM_W / 2} ${bodyBottom}`,
                `L ${CX - BOTTOM_W / 2} ${cylinderTopY}`,
                "Z",
              ].join(" ")}
            />
          </clipPath>
        </defs>

        {/* Colored bands clipped to funnel silhouette */}
        <g clipPath={`url(#${clipId}-funnel)`}>
          {segments.map(({ step, index, y0, y1, fill }) => (
            <path
              key={step.key || index}
              d={segmentBandPath(y0, y1, cylinderTopY)}
              fill={fill}
            />
          ))}
        </g>

        {/* White segment dividers */}
        {segments.slice(0, -1).map(({ y1, index }) => {
          const hw = halfWidthAtY(y1, cylinderTopY);
          return (
            <line
              key={`div-${index}`}
              x1={CX - hw}
              y1={y1}
              x2={CX + hw}
              y2={y1}
              stroke="#fff"
              strokeWidth={2}
            />
          );
        })}

        {/* 3D top rim (drawn over body) */}
        <ellipse
          cx={CX}
          cy={RIM_RY / 2 + 1}
          rx={TOP_W / 2}
          ry={RIM_RY / 2 + 2}
          fill={RIM_FILL}
        />

        {/* Flat rounded base */}
        <ellipse
          cx={CX}
          cy={bodyBottom}
          rx={BOTTOM_W / 2}
          ry={BASE_RY}
          fill={segments[segments.length - 1]?.fill ?? RIM_FILL}
        />

        {/* Counts */}
        {segments.map(({ step, index, yCenter }) => (
          <text
            key={`n-${step.key || index}`}
            x={CX}
            y={yCenter}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={COUNT_FILL}
            style={{
              fontSize: count <= 4 ? 28 : 24,
              fontWeight: 700,
              fontFamily: "var(--font-body)",
            }}
          >
            {step.count.toLocaleString("en-IN")}
          </text>
        ))}

        {/* Labels */}
        {segments.map(({ step, side, yCenter, edgeX, index }) => (
          <FunnelLabel
            key={`lbl-${step.key || index}`}
            step={step}
            side={side}
            yCenter={yCenter}
            edgeX={edgeX}
          />
        ))}
      </svg>
    </div>
  );
}
