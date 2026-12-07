import Loader from '../../components/common/Loader';

export default function StudentDirectory({
  students = [],
  loading = false,
  deletingId = null,
  onDelete,
  hasActiveFilters = false,
}) {
  if (loading && students.length === 0) {
    return <Loader message="Loading student directory..." />;
  }

  if (!loading && students.length === 0) {
    return (
      <div className="sl-admin-empty" role="status">
        {hasActiveFilters
          ? 'No students matched the current department or search filter.'
          : 'No registered students found yet.'}
      </div>
    );
  }

  return (
    <div className="sl-admin-table-wrap">
      <table className="sl-admin-table">
        <thead>
          <tr>
            <th>Student ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Department</th>
            <th>Year</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => {
            const rowId = student._id || student.id || student.studentId || student.email;
            const deleteKey = student._id || student.id || student.studentId;
            const isDeleting = Boolean(deletingId && deletingId === deleteKey);

            return (
              <tr key={rowId}>
                <td>
                  <span className="sl-admin-id-pill">
                    {student.studentId || '—'}
                  </span>
                </td>
                <td>
                  <strong>{student.name || 'Unnamed Student'}</strong>
                </td>
                <td>{student.email || '—'}</td>
                <td>{student.department || '—'}</td>
                <td>{student.year || '—'}</td>
                <td>
                  <button
                    type="button"
                    className="sl-admin-danger-btn"
                    disabled={isDeleting}
                    onClick={() => onDelete?.(student)}
                  >
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
