"use client";

import { motion } from "framer-motion";
import { ChartShell } from "./chart-shell";
import { sustainabilityData } from "./data";

export function SustainabilitySection() {
  return (
    <ChartShell
      fillHeight
      title="Sustainability Contributions"
      subtitle="Environmental impact from certified products"
    >
      <div className="space-y-4">
        {sustainabilityData.map((item, i) => (
          <motion.div
            key={item.label}
            whileHover={{ x: 4, scale: 1.01 }}
            className="rounded-xl border border-transparent px-2 py-1 transition-colors hover:border-gray-100 hover:bg-gray-50/80"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">{item.label}</span>
              <span className="text-sm font-bold text-gray-900">{item.value}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-gray-100">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: item.color }}
                initial={{ width: 0 }}
                whileInView={{ width: `${item.value}%` }}
                viewport={{ once: true }}
                whileHover={{ filter: "brightness(1.08)" }}
                transition={{ duration: 1, delay: i * 0.1, ease: [0.4, 0, 0.2, 1] }}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </ChartShell>
  );
}
