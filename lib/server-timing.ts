/**
 * Helper to record server timing metrics and format Server-Timing header
 * Spec: Server-Timing: metric;dur=123.4, db;dur=50.2, total;dur=150.0
 */
export function createServerTiming() {
  const start = performance.now();
  const metrics: { name: string; dur: number; desc?: string }[] = [];

  return {
    async time<T>(name: string, fn: () => Promise<T>): Promise<T> {
      const s = performance.now();
      try {
        return await fn();
      } finally {
        const dur = Math.round((performance.now() - s) * 10) / 10;
        metrics.push({ name, dur });
      }
    },
    header(): string {
      const totalDur = Math.round((performance.now() - start) * 10) / 10;
      const parts = metrics.map(
        (m) => `${m.name};dur=${m.dur}${m.desc ? `;desc="${m.desc}"` : ""}`
      );
      parts.push(`total;dur=${totalDur}`);
      return parts.join(", ");
    },
  };
}
