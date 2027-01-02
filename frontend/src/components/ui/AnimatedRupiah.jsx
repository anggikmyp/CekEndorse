import { useEffect, useState } from "react";
import { formatRupiah } from "@/features/dashboard/utils/dashboardMetrics";

/**
 * Animated Rupiah display that briefly rolls random digits (like a live calculator)
 * before settling cleanly on the exact formatted Rupiah value.
 */
export function AnimatedRupiah({ value = 0, duration = 620, className = "" }) {
  const target = Math.max(0, Math.round(Number(value) || 0));
  const [displayValue, setDisplayValue] = useState(target);

  useEffect(() => {
    if (target <= 0) {
      return undefined;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReduced) {
      return undefined;
    }

    let frameId = 0;
    const startTime = performance.now();
    // Preserve rough magnitude while scrambling digits
    const magnitude = Math.pow(10, Math.max(0, String(target).length - 1));

    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);

      if (progress >= 1) {
        setDisplayValue(target);
        return;
      }

      // Ease-out: fast random scramble at start, narrowing smoothly toward exact target
      const eased = 1 - Math.pow(1 - progress, 3);
      const spread = (1 - eased) * Math.max(magnitude * 0.6, target * 0.35);
      const jitter = (Math.random() * 2 - 1) * spread;
      const candidate = Math.max(
        0,
        Math.round((target * (0.4 + 0.6 * eased) + jitter) / 1000) * 1000,
      );

      setDisplayValue(candidate);
      frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  return (
    <span className={`tabular-nums ${className}`}>
      {formatRupiah(target <= 0 ? 0 : displayValue)}
    </span>
  );
}

/**
 * Animated integer counter that briefly rolls random digits before settling on the exact count.
 */
export function AnimatedNumber({ value = 0, duration = 520, className = "" }) {
  const target = Math.max(0, Math.round(Number(value) || 0));
  const [displayValue, setDisplayValue] = useState(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReduced) {
      return undefined;
    }

    let frameId = 0;
    const startTime = performance.now();
    const maxRandom = Math.max(9, target * 2 + 3);

    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);

      if (progress >= 1) {
        setDisplayValue(target);
        return;
      }

      if (progress < 0.72) {
        setDisplayValue(Math.floor(Math.random() * (maxRandom + 1)));
      } else {
        const step = Math.round(
          target + (Math.random() > 0.5 ? 1 : -1) * Math.max(0, Math.round((1 - progress) * 4)),
        );
        setDisplayValue(Math.max(0, step));
      }

      frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  return <span className={`tabular-nums ${className}`}>{displayValue}</span>;
}
