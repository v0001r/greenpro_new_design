"use client";

import { useEffect, useState } from "react";
import { motion, useSpring, useTransform } from "framer-motion";

export function AnimatedCounter({
  value,
  format,
  className,
}: {
  value: number;
  format: "number" | "currency" | "percent";
  className?: string;
}) {
  const spring = useSpring(0, { stiffness: 60, damping: 20 });
  const display = useTransform(spring, (v) => {
    const n = Math.round(v);
    if (format === "currency") {
      return `₹${n.toLocaleString("en-IN")}`;
    }
    if (format === "percent") {
      return `${n}%`;
    }
    return n.toLocaleString("en-IN");
  });

  const [text, setText] = useState("0");

  useEffect(() => {
    spring.set(value);
    return display.on("change", (v) => setText(v));
  }, [value, spring, display]);

  return (
    <motion.span className={className} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {text}
    </motion.span>
  );
}
