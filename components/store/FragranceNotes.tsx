"use client";

interface FragranceNotesProps {
  notes: { top: string[]; heart: string[]; base: string[] };
}

export function FragranceNotes({ notes }: FragranceNotesProps) {
  const layers = [
    { label: "Top Notes", items: notes.top },
    // Heart notes are optional: only shown when the owner filled them in.
    ...(notes.heart.length > 0 ? [{ label: "Heart Notes", items: notes.heart }] : []),
    { label: "Base Notes", items: notes.base },
  ];

  return (
    <div className="space-y-4">
      <h3 className="font-body text-xl">Product Notes</h3>
      <div className="space-y-3">
        {layers.map((layer, i) => (
          <div
            key={layer.label}
            className="border-l-2 border-brown ps-4"
            style={{ marginLeft: `${i * 12}px` }}
          >
            <p className="text-xs uppercase tracking-wider text-black/50">{layer.label}</p>
            <p className="text-sm">{layer.items.join(", ") || "—"}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
