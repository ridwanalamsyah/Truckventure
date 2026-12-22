import React from "react";

/**
 * Fades and lifts its children in once, when the page opens. CSS only: nothing is ever hidden
 * while it waits for a script or for the visitor to scroll.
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
  return (
    <Tag
      className={`tv-reveal ${className}`}
      style={delay ? ({ "--tv-reveal-delay": `${delay}ms` } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
