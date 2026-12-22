"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export function PageTransition({ children, className = "" }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({ value, suffix = "" }) {
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (shouldReduceMotion) {
      return;
    }

    const start = displayValue;
    const end = Number(value) || 0;
    if (start === end) return;

    const duration = 380;
    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, shouldReduceMotion]);

  const shownValue = shouldReduceMotion ? value : displayValue;

  return (
    <span className="tabular-nums">
      {shownValue}
      {suffix}
    </span>
  );
}

export function SkeletonCard({ className = "" }) {
  return (
    <div
      className={`rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs ${className}`}
    >
      <div className="animate-pulse space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-4 w-28 rounded bg-slate-200/80" />
          <div className="h-5 w-16 rounded-full bg-slate-100" />
        </div>
        <div className="h-7 w-20 rounded bg-slate-200/70" />
        <div className="h-2 w-full rounded-full bg-slate-100" />
        <div className="space-y-2 pt-2">
          <div className="h-10 w-full rounded-lg bg-slate-100/80" />
          <div className="h-10 w-full rounded-lg bg-slate-100/80" />
        </div>
      </div>
    </div>
  );
}
