import LoadingState from '../feedback/LoadingState';

/**
 * Reusable responsive Table component with loading and empty states.
 *
 * @param {Object} props
 * @param {Array<{ key: string, header: string, render?: (row: any) => React.ReactNode, className?: string }>} props.columns
 * @param {Array<any>} [props.data=[]]
 * @param {boolean} [props.loading=false]
 * @param {string} [props.emptyMessage='No records found.']
 * @param {string} [props.keyField='id']
 */
export default function Table({
  columns = [],
  data = [],
  loading = false,
  emptyMessage = 'No records found.',
  keyField = 'id',
}) {
  if (loading) {
    return (
      <div className="rounded border border-[rgba(23,22,20,0.14)] bg-[#faf8f3]">
        <LoadingState message="Loading table..." />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600 ${
                  col.className || ''
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white">
          {data.map((row, rowIdx) => (
            <tr
              key={row[keyField] || row._id || rowIdx}
              className="hover:bg-slate-50"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3 text-slate-700 ${col.className || ''}`}
                >
                  {typeof col.render === 'function' ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
