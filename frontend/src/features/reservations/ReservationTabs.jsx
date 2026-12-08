export const RESERVATION_TABS = [
  { id: 'active', label: 'Active' },
  { id: 'returned', label: 'Returned' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'all', label: 'All' }
];

export default function ReservationTabs({ activeTab, counts = {}, onChange }) {
  return (
    <div className="reservation-tabs" role="tablist" aria-label="Reservation status filter">
      {RESERVATION_TABS.map(tab => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.id}
          className={`reservation-tab ${activeTab === tab.id ? 'active' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label} ({counts[tab.id] ?? 0})
        </button>
      ))}
    </div>
  );
}
