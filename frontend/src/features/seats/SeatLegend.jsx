const LEGEND_ITEMS = [
  {
    key: 'available',
    label: 'Available',
    description: 'Ready to book',
    swatchClass: 'border-l-4 border-l-[#526c58] border border-[rgba(23,22,20,0.16)] bg-[#fffdf9]',
  },
  {
    key: 'occupied',
    label: 'Occupied',
    description: 'In use (queue open)',
    swatchClass: 'border-l-4 border-l-[#9a514b] border border-[rgba(23,22,20,0.16)] bg-[#fbf6f4]',
  },
  {
    key: 'exam-priority',
    label: 'Exam Priority',
    description: '+100 exam boost active',
    swatchClass: 'border-l-4 border-l-[#b59a68] border border-[rgba(181,154,104,0.5)] bg-[#eee4d7]',
  },
  {
    key: 'selected',
    label: 'Selected',
    description: 'Active inspector target',
    swatchClass: 'border border-[#171614] ring-2 ring-[#171614] bg-[#fffdf9]',
  },
];

/**
 * Visual legend explaining seat availability, occupancy, exam-priority, and selection states.
 */
export default function SeatLegend({ className = '' }) {
  return (
    <div
      aria-label="Seat status legend"
      className={`flex flex-wrap items-center gap-x-5 gap-y-2.5 rounded border border-[rgba(23,22,20,0.14)] bg-[#faf8f3] px-4 py-3 ${className}`}
    >
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5a4636]">
        Seat Legend
      </span>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {LEGEND_ITEMS.map((item) => (
          <div key={item.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`h-4 w-5 shrink-0 rounded-sm ${item.swatchClass}`}
            />
            <span className="text-xs text-[#211f1c]">
              <span className="font-medium">{item.label}</span>
              <span className="hidden text-[#746b61] sm:inline">
                {' '}
                — {item.description}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
