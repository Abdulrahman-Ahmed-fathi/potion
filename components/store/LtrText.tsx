import type { ReactNode } from "react";

/**
 * Wraps inherently left-to-right tokens (phone numbers, emails, order numbers, URLs)
 * so they render cleanly inside RTL Arabic sentences.
 */
export function LtrText({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <bdi dir="ltr" className={className}>
      {children}
    </bdi>
  );
}
