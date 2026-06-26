"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { publicPath } from "@/lib/publicPath";
import { motion } from "framer-motion";
import { FiAward, FiBarChart2, FiUsers } from "react-icons/fi";
import { api } from "@/lib/api";

interface AuthLayoutProps {
  children: React.ReactNode;
  /** Responsive grid: stack on mobile, side-by-side on desktop */
  responsive?: boolean;
  /** Logo section height: fixed on mobile when responsive */
  logoSectionClass?: string;
  /** Logo width in pixels */
  logoWidth?: number;
}

type WebsitePublicStatsResponse = {
  data?: {
    companies?: unknown;
    productCategories?: unknown;
    ecolabelledProducts?: unknown;
  };
};

function toSafeCount(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return value;
  if (typeof value === "string" && value.trim()) {
    const n = Number(value.trim());
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return null;
}

export function AuthLayout({
  children,
  responsive = false,
  logoSectionClass,
  logoWidth = 140,
}: AuthLayoutProps) {
  const features = [
    { icon: FiBarChart2, label: "Analytics Dashboard", desc: "Monitor certifications in real-time" },
    { icon: FiUsers, label: "Manufacturer Management", desc: "Approve and manage vendors" },
    { icon: FiAward, label: "Certification Control", desc: "Full workflow management" },
  ] as const;
  const [websiteStats, setWebsiteStats] = useState<{
    companies: number | null;
    productCategories: number | null;
    ecolabelledProducts: number | null;
  }>({
    companies: null,
    productCategories: null,
    ecolabelledProducts: null,
  });

  useEffect(() => {
    let active = true;
    const loadWebsiteStats = async () => {
      try {
        const { data } = await api.get<WebsitePublicStatsResponse>("/website/public/stats");
        if (!active) return;
        const payload = data?.data;
        setWebsiteStats({
          companies: toSafeCount(payload?.companies),
          productCategories: toSafeCount(payload?.productCategories),
          ecolabelledProducts: toSafeCount(payload?.ecolabelledProducts),
        });
      } catch {
        if (!active) return;
        setWebsiteStats({
          companies: null,
          productCategories: null,
          ecolabelledProducts: null,
        });
      }
    };
    void loadWebsiteStats();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(
    () => [
      {
        label: "Products",
        value:
          websiteStats.ecolabelledProducts !== null
            ? websiteStats.ecolabelledProducts.toLocaleString("en-IN")
            : "1,337",
      },
      {
        label: "Companies",
        value: websiteStats.companies !== null ? websiteStats.companies.toLocaleString("en-IN") : "46",
      },
      {
        label: "Categories",
        value:
          websiteStats.productCategories !== null
            ? websiteStats.productCategories.toLocaleString("en-IN")
            : "4",
      },
    ],
    [websiteStats]
  );

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      {/* Left visual panel */}
      <div
        className={`relative hidden items-center justify-center overflow-hidden p-12 lg:flex lg:w-[48%] rounded-r-[20px] ${logoSectionClass ?? ""}`}
        style={{
          background:
            "linear-gradient(135deg, hsl(142, 55%, 45%) 0%, hsl(200, 70%, 50%) 100%)",
        }}
      >
        {/* Animated background shapes */}
        <motion.div
          className="absolute left-8 top-16 h-72 w-72 rounded-full bg-white opacity-10"
          animate={{ scale: [1, 1.2, 1], y: [0, -20, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-16 right-8 h-96 w-96 rounded-full bg-white opacity-10"
          animate={{ scale: [1.2, 1, 1.2], y: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute right-1/4 top-1/3 h-48 w-48 rounded-full bg-white opacity-5"
          animate={{ x: [0, 30, 0], y: [0, -15, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Decorative rings */}
        <div className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
        <div className="absolute left-1/2 top-1/2 h-[550px] w-[550px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/5" />

        <div className="relative z-10 w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="mb-8 flex h-24 w-24 items-center justify-center"
            >
              <Image
                src={publicPath("/logo.png")}
                alt="GreenPro Logo"
                width={64}
                height={64}
                className="h-20 w-20 object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.25)]"
              />
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="whitespace-pre-line text-4xl font-bold leading-tight text-white"
            >
              {"Admin Control\nCenter"}
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="mt-5 text-lg leading-relaxed text-white/75"
            >
              Manage certifications, review submissions, and oversee the green product ecosystem.
            </motion.p>

            {/* Feature cards */}
            <div className="mt-10 space-y-3">
              {features.map((feat, i) => (
                <motion.div
                  key={feat.label}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 + i * 0.15, duration: 0.5 }}
                  className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm transition-all duration-300 hover:bg-white/15"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/20">
                    <feat.icon className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{feat.label}</p>
                    <p className="text-xs text-white/60">{feat.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Stats row */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 0.5 }}
              className="mt-8 grid grid-cols-3 gap-3"
            >
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl bg-white/10 p-3 text-center backdrop-blur-sm"
                >
                  <p className="text-xl font-bold text-white">{stat.value}</p>
                  <p className="mt-0.5 text-[11px] uppercase tracking-wider text-white/50">
                    {stat.label}
                  </p>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex h-full w-full items-center justify-center overflow-hidden bg-white p-4 sm:p-8 lg:w-[52%] lg:p-12">
        <div className="w-full max-w-[440px] overflow-hidden">{children}</div>
      </div>
    </div>
  );
}
