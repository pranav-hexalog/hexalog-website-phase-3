"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Sets `data-inview="true"` on its wrapper the first time it scrolls into view,
 * so children can animate with `group-data-[inview=true]:` classes.
 */
export function InView({
  children,
  className = "",
  threshold = 0.25,
}: {
  children: React.ReactNode;
  className?: string;
  threshold?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return (
    <div ref={ref} data-inview={inView} className={`group ${className}`}>
      {children}
    </div>
  );
}
