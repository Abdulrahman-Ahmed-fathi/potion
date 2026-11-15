"use client";

// Last-resort boundary: replaces the root layout, so it must be self-contained
// (inline styles, no providers, no data fetching).
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Poppins', system-ui, -apple-system, sans-serif",
          textAlign: "center",
          padding: "0 16px",
          background: "#FAF8F5",
          color: "#2D2326",
        }}
      >
        <h1 style={{ fontSize: 28, margin: 0, color: "#5E1627", fontWeight: 700 }}>Something went wrong</h1>
        <p style={{ color: "#7A686D", marginTop: 12, fontSize: 16 }}>
          Please try again in a moment.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            marginTop: 24,
            padding: "12px 28px",
            background: "#A82D49",
            color: "#ffffff",
            border: 0,
            borderRadius: "12px",
            fontSize: "14px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
