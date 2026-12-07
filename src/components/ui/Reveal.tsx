"use client";

import React, { useEffect, useRef } from "react";

/**
 * Fades + lifts its children in once they scroll into view. Content stays visible
 * without JS (the hidden state only applies under html.tv-js) and with reduced motion.
 */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "section" | "article";
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.in = "true";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return React.createElement(
    Tag,
    {
      ref,
      className: `tv-reveal ${className}`,
      style: delay ? ({ "--tv-reveal-delay": `${delay}ms` } as React.CSSProperties) : undefined,
    },
    children
  );
}
