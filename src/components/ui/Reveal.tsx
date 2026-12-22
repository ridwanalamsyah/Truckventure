"use client";

import React, { useEffect, useRef } from "react";

/**
 * Fades + lifts its children in. Whatever is on screen at load animates from the server
 * HTML (CSS only, so it never waits for JS); anything below the fold is hidden once the
 * page is interactive and lifted in when it scrolls into view.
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
    if (!el || el.getBoundingClientRect().top < window.innerHeight) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.wait = "true";
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.wait = "false";
          io.disconnect();
        }
      },
      // Start a little before the element enters, so fast scrolling never lands on a blank section
      { rootMargin: "100000px 0px 5% 0px", threshold: 0 }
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
