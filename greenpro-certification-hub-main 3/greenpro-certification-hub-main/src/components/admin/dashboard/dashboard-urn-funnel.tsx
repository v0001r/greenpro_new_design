import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART, chartAxisTick, chartTooltipStyle } from "./chart-theme";
import { DashboardChartCard } from "./dashboard-chart-card";
import type { FunnelStage } from "./dashboard-types";

interface DashboardUrnFunnelProps {
  data: FunnelStage[];
  subtitle?: string;
}

export function DashboardUrnFunnel({ data, subtitle }: DashboardUrnFunnelProps) {
  const chartData = data.map((d) => ({
    stage: d.stage,
    count: d.count,
    dropOff: d.dropOff,
  }));

  return (
    <DashboardChartCard
      title="URN pipeline funnel"
      subtitle={subtitle ?? "Stage distribution from EOI to certification"}
      tall
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
          <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" horizontal={false} />
          <XAxis type="number" tick={chartAxisTick} axisLine={false} tickLine={false} />
          <YAxis
            type="category"
            dataKey="stage"
            tick={chartAxisTick}
            axisLine={false}
            tickLine={false}
            width={110}
          />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(value: number, _name, props) => {
              const drop = props.payload?.dropOff;
              return [
                drop != null ? `${value} (${drop.toFixed(1)}% drop-off)` : value,
                "Count",
              ];
            }}
          />
          <Bar dataKey="count" fill={CHART.green} radius={[0, 6, 6, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-3 flex flex-wrap gap-2">
        {data
          .filter((d) => d.dropOff != null)
          .map((d) => (
            <span
              key={d.stage}
              className="rounded-full bg-[#F2F2F7] px-2.5 py-1 text-[11px] font-medium text-[#6B7280]"
            >
              {d.stage}: {d.dropOff!.toFixed(1)}% drop-off
            </span>
          ))}
      </div>
    </DashboardChartCard>
  );
}
