/**
 * Reusable Tabs component.
 *
 * @param {Object} props
 * @param {Array<{ id: string, label: string }>} props.tabs
 * @param {string} props.activeTab
 * @param {(id: string) => void} props.onChange
 */
export default function Tabs({ tabs = [], activeTab, onChange }) {
  return (
    <div
      className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(tab.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-white text-slate-900 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
