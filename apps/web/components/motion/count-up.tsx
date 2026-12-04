"use client";
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "./reveal";

/** Counts from the previous value to `to` when visible. Display only: the number is computed elsewhere. */
export function CountUp({ to, format, ms = 900 }: { to: number; format: (n: number) => string; ms?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, 0); // fires at the viewport edge, so the reset to the start value is not seen
  const reduce = useReducedMotion();
  const [v, setV] = useState(to);
  const from = useRef(Math.round(to * 0.6));
  useEffect(() => {
    if (!seen) return;
    if (reduce) { setV(to); from.current = to; return; }
    const start = performance.now(), a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      setV(Math.round(a + (to - a) * e));
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, seen, reduce, ms]);
  return <span ref={ref}>{format(v)}</span>;
}
