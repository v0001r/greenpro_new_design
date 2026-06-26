'use client';

import { Award, BarChart3, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GreenProLogo } from '@/components/brand/greenpro-brand';
import { cn } from '@/lib/cn';

const FEATURES = [
  {
    icon: Award,
    title: 'CII Certification',
    description: 'Get certified through Confederation of Indian Industry standards',
    stat: '500+',
    statLabel: 'certified products',
  },
  {
    icon: Users,
    title: 'Facilitator Support',
    description: 'Work with certified facilitators for guided certification process',
    stat: '120+',
    statLabel: 'expert facilitators',
  },
  {
    icon: BarChart3,
    title: 'Track Your Impact',
    description: 'Monitor your sustainability metrics and improvement over time',
    stat: '24/7',
    statLabel: 'portal access',
  },
] as const;

export function AuthMarketingPanel({
  eyebrow = 'Get started',
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % FEATURES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <section className="auth-panel-enter hidden flex-1 flex-col justify-center lg:flex lg:max-w-md lg:pr-4">
      <p className="inline-flex w-fit items-center gap-2 rounded-full border border-primary-600/20 bg-primary-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary-700">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-600 opacity-40" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-600" />
        </span>
        {eyebrow}
      </p>

      <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">{title}</h1>
      <p className="mt-4 text-sm leading-relaxed text-gray-600 sm:text-[0.9375rem]">{description}</p>

      <ul
        className="mt-8 space-y-3"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {FEATURES.map((feature, index) => {
          const active = index === activeIndex;
          return (
            <li key={feature.title}>
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                className={cn(
                  'flex w-full gap-3 rounded-xl border border-transparent p-3 text-left transition-all duration-300',
                  active ? 'auth-feature-active scale-[1.02]' : 'hover:bg-white/60',
                )}
              >
                <span
                  className={cn(
                    'grid h-11 w-11 shrink-0 place-items-center rounded-full transition-all duration-300',
                    active
                      ? 'bg-primary-600 text-white shadow-[0_4px_14px_rgba(22,163,74,0.35)]'
                      : 'bg-primary-100 text-primary-700',
                  )}
                >
                  <feature.icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900">{feature.title}</p>
                    {active ? (
                      <span className="shrink-0 text-xs font-bold text-primary-700">{feature.stat}</span>
                    ) : null}
                  </div>
                  <p
                    className={cn(
                      'mt-0.5 text-sm leading-relaxed text-gray-600 transition-all duration-300',
                      active ? 'opacity-100' : 'opacity-80',
                    )}
                  >
                    {feature.description}
                  </p>
                  {active ? (
                    <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-primary-700/80">
                      {feature.statLabel}
                    </p>
                  ) : null}
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex flex-wrap gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white/70 px-3 py-1.5 text-xs font-medium text-gray-600 backdrop-blur-sm">
          <GreenProLogo size="xs" className="rounded-full" />
          CII-aligned standards
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white/70 px-3 py-1.5 text-xs font-medium text-gray-600 backdrop-blur-sm">
          <ShieldCheck className="h-3.5 w-3.5 text-primary-700" strokeWidth={1.75} />
          Secure vendor portal
        </span>
      </div>
    </section>
  );
}
