import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ALLOWED_RESOURCE_TYPES,
  createResource,
  deleteResource,
  getResources,
  updateResource
} from '../../api/resourcesApi';
import { useAuth } from '../../context/AuthContext';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import StatusBanner from '../../components/common/StatusBanner';
import ConfirmActionModal from '../reservations/components/ConfirmActionModal';
import ResourceFilters from './ResourceFilters';
import './resources.css';

const DEFAULT_DEPARTMENTS = ['CSE', 'AI & ML', 'ECE', 'Mechanical', 'Civil', 'Management'];

const EMPTY_FORM = {
  name: '',
  type: 'Book',
  department: 'CSE',
  totalQuantity: '1',
  availableQuantity: '1'
};

function parseWholeNumberInput(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

export default function ResourceManager() {
  const { user, isAuthenticated, isAdmin, isLoading: isAuthLoading } = useAuth();
  const [resources, setResources] = useState([]);
  const [allDepartments, setAllDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [modalError, setModalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const requestCounterRef = useRef(0);

  const loadResources = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) return;
    const requestId = ++requestCounterRef.current;

    if (!hasLoadedOnce) {
      setIsInitialLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError('');

    try {
      const response = await getResources({
        type: selectedType,
        department: selectedDepartment,
        search
      });
      if (requestId !== requestCounterRef.current) return;

      const list = Array.isArray(response?.data) ? response.data : [];
      setResources(list);
      setHasLoadedOnce(true);

      if (selectedType === 'All' && selectedDepartment === 'All' && !search.trim()) {
        setAllDepartments(
          Array.from(
            new Set([...DEFAULT_DEPARTMENTS, ...list.map(item => item.department).filter(Boolean)])
          )
        );
      }
    } catch (err) {
      if (requestId !== requestCounterRef.current) return;
      setError(err?.message || 'Failed to load resources.');
      if (!hasLoadedOnce) {
        setResources([]);
      }
    } finally {
      if (requestId === requestCounterRef.current) {
        setIsInitialLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [isAuthenticated, isAdmin, selectedType, selectedDepartment, search, hasLoadedOnce]);

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return undefined;
    const timer = setTimeout(() => {
      loadResources();
    }, 200);
    return () => clearTimeout(timer);
  }, [isAuthenticated, isAdmin, loadResources]);

  useEffect(() => {
    if (!isModalOpen) return undefined;
    const handleKeyDown = event => {
      if (event.key === 'Escape' && !isSubmitting) {
        setIsModalOpen(false);
        setEditingResource(null);
        setModalError('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, isSubmitting]);

  const departments = useMemo(() => {
    return Array.from(
      new Set([...allDepartments, ...resources.map(item => item.department).filter(Boolean)])
    ).sort((a, b) => a.localeCompare(b));
  }, [allDepartments, resources]);

  const stats = useMemo(() => {
    const totalTypes = resources.length;
    const totalCopies = resources.reduce((sum, item) => sum + Number(item.totalQuantity || 0), 0);
    const availableCopies = resources.reduce(
      (sum, item) => sum + Number(item.availableQuantity || 0),
      0
    );
    return { totalTypes, totalCopies, availableCopies };
  }, [resources]);

  const openCreateModal = () => {
    setEditingResource(null);
    setFormValues(EMPTY_FORM);
    setModalError('');
    setIsModalOpen(true);
  };

  const openEditModal = resource => {
    setEditingResource(resource);
    setFormValues({
      name: resource.name || '',
      type: ALLOWED_RESOURCE_TYPES.includes(resource.type) ? resource.type : 'Book',
      department: resource.department || 'CSE',
      totalQuantity: String(resource.totalQuantity ?? 0),
      availableQuantity: String(resource.availableQuantity ?? 0)
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setEditingResource(null);
    setModalError('');
  };

  const handleFieldChange = (field, value) => {
    setFormValues(prev => {
      const next = { ...prev, [field]: value };
      if (!editingResource && field === 'totalQuantity') {
        next.availableQuantity = value;
      }
      return next;
    });
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (isSubmitting) return;
    setModalError('');

    const trimmedName = formValues.name.trim();
    const trimmedDepartment = formValues.department.trim();

    if (!trimmedName || !trimmedDepartment) {
      setModalError('Resource name and department are required.');
      return;
    }

    if (!ALLOWED_RESOURCE_TYPES.includes(formValues.type)) {
      setModalError('Resource type must be Book or Equipment.');
      return;
    }

    const totalQuantity = parseWholeNumberInput(formValues.totalQuantity);
    if (totalQuantity === null) {
      setModalError('Total quantity must be a non-negative whole number.');
      return;
    }

    const availableQuantity = parseWholeNumberInput(formValues.availableQuantity);
    if (availableQuantity === null) {
      setModalError('Available quantity must be a non-negative whole number.');
      return;
    }

    if (availableQuantity > totalQuantity) {
      setModalError('Available quantity cannot exceed total quantity.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: trimmedName,
        type: formValues.type,
        department: trimmedDepartment,
        totalQuantity,
        availableQuantity
      };

      let result;
      if (editingResource) {
        const resourceId = editingResource.customId || editingResource.id || editingResource._id;
        result = await updateResource(resourceId, payload);
      } else {
        result = await createResource(payload);
      }

      setFeedback({
        type: 'success',
        message:
          result?.message ||
          (editingResource ? 'Resource updated successfully.' : 'Resource created successfully.')
      });
      setIsModalOpen(false);
      setEditingResource(null);
      await loadResources();
    } catch (err) {
      setModalError(err?.message || 'Unable to save resource.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDeleteDialog = resource => {
    setDeleteError('');
    setPendingDelete(resource);
  };

  const closeDeleteDialog = () => {
    if (deletingId) return;
    setPendingDelete(null);
    setDeleteError('');
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const resourceId = pendingDelete.customId || pendingDelete.id || pendingDelete._id;

    setDeletingId(resourceId);
    setDeleteError('');
    setError('');
    setFeedback(null);

    try {
      const result = await deleteResource(resourceId);
      setFeedback({
        type: 'success',
        message: result?.message || 'Resource deleted successfully.'
      });
      setPendingDelete(null);
      await loadResources();
    } catch (err) {
      setDeleteError(err?.message || 'Unable to delete resource.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setSelectedType('All');
    setSelectedDepartment('All');
  };

  if (isAuthLoading) {
    return (
      <div className="smartlib-container">
        <LoadingState message="Verifying administrator permissions..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="smartlib-container">
        <EmptyState
          title="Administrator sign-in required"
          description="Sign in with a library_admin or admin account to create, edit, or delete library resources."
          action={
            <>
              <Link to="/login" className="btn-primary">
                Go to Sign In
              </Link>
              <Link to="/resources" className="btn-secondary">
                View Catalog
              </Link>
            </>
          }
        />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="smartlib-container">
        <EmptyState
          title="Access restricted"
          description={`Signed in as ${user?.name || 'user'} (${user?.role}). Resource management requires the library_admin or admin role.`}
          action={
            <Link to="/resources" className="btn-secondary">
              Back to Resources Catalog
            </Link>
          }
        />
      </div>
    );
  }

  const hasActiveFilters =
    Boolean(search.trim()) || selectedType !== 'All' || selectedDepartment !== 'All';

  return (
    <div className="smartlib-container">
      <header className="resources-page-header">
        <div>
          <p className="resources-eyebrow">LIBRARY ADMINISTRATION</p>
          <h1>Resource Management</h1>
          <p>
            Create, edit, update stock quantities, and remove library books and equipment backed by
            role-protected API endpoints.
          </p>
        </div>

        <div className="placeholder-links">
          <Link to="/resources" className="btn-secondary">
            View Catalog
          </Link>
          <button type="button" className="btn-primary" onClick={openCreateModal}>
            + Add Resource
          </button>
        </div>
      </header>

      <section className="manager-stats" aria-label="Inventory summary">
        <article className="manager-stat-card">
          <span>Resource Items</span>
          <strong>{stats.totalTypes}</strong>
        </article>
        <article className="manager-stat-card">
          <span>Available Copies</span>
          <strong>{stats.availableCopies}</strong>
        </article>
        <article className="manager-stat-card">
          <span>Total Capacity</span>
          <strong>{stats.totalCopies}</strong>
        </article>
      </section>

      <ResourceFilters
        search={search}
        onSearchChange={setSearch}
        selectedType={selectedType}
        onTypeChange={setSelectedType}
        selectedDepartment={selectedDepartment}
        onDepartmentChange={setSelectedDepartment}
        departments={departments}
        onReset={handleResetFilters}
      />

      {feedback && (
        <StatusBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      {error && (
        <div className="resources-error-wrap">
          <ErrorMessage message={error} onRetry={loadResources} />
        </div>
      )}

      <div className="resource-meta-bar">
        <div className="resource-count">
          {isInitialLoading
            ? 'Loading inventory...'
            : isRefreshing
              ? `Refreshing... (${resources.length} item${resources.length === 1 ? '' : 's'})`
              : `${resources.length} inventory item${resources.length === 1 ? '' : 's'}`}
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={loadResources}
          disabled={isInitialLoading || isRefreshing}
        >
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {isInitialLoading ? (
        <LoadingState message="Loading library inventory..." />
      ) : error && resources.length === 0 ? null : resources.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No resources match your filters' : 'No resources in inventory'}
          description="Add a new resource or clear active search and category filters."
          action={
            <>
              <button type="button" className="btn-primary" onClick={openCreateModal}>
                + Add Resource
              </button>
              {hasActiveFilters && (
                <button type="button" className="btn-secondary" onClick={handleResetFilters}>
                  Clear Filters
                </button>
              )}
            </>
          }
        />
      ) : (
        <div className="manager-table-wrap">
          <table className="manager-table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>Type</th>
                <th>Department</th>
                <th>Availability</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {resources.map(resource => {
                const resourceId = resource.customId || resource.id || resource._id;
                const total = Number(resource.totalQuantity ?? 0);
                const available = Number(resource.availableQuantity ?? 0);
                const issued = Math.max(0, total - available);

                let statusLabel = 'Available';
                let statusClass = 'available';
                if (available === 0) {
                  statusLabel = 'Out of Stock';
                  statusClass = 'empty';
                } else if (total > 0 && available / total <= 0.4) {
                  statusLabel = 'Low Stock';
                  statusClass = 'low';
                }

                const isDeleting = deletingId === resourceId;

                return (
                  <tr key={resource._id || resourceId}>
                    <td>
                      <div className="manager-resource-name">
                        <Link
                          to={`/resources/${encodeURIComponent(String(resourceId))}`}
                          className="resource-title-link"
                        >
                          <strong>{resource.name}</strong>
                        </Link>
                        <small>{resourceId}</small>
                      </div>
                    </td>
                    <td>{resource.type}</td>
                    <td>{resource.department}</td>
                    <td>
                      <strong>{available}</strong> / {total}{' '}
                      <small>({issued} issued)</small>
                    </td>
                    <td>
                      <span className={`status-badge ${statusClass}`}>{statusLabel}</span>
                    </td>
                    <td>
                      <div className="manager-actions">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => openEditModal(resource)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-danger"
                          disabled={isDeleting}
                          onClick={() => openDeleteDialog(resource)}
                        >
                          {isDeleting ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {isModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resource-modal-title"
          onClick={event => {
            if (event.target === event.currentTarget && !isSubmitting) {
              closeModal();
            }
          }}
        >
          <div className="modal-card">
            <button
              type="button"
              className="modal-close"
              onClick={closeModal}
              disabled={isSubmitting}
              aria-label="Close resource dialog"
            >
              ×
            </button>

            <p className="resources-eyebrow">LIBRARY INVENTORY</p>
            <h2 id="resource-modal-title">
              {editingResource ? 'Edit Resource' : 'Add Resource'}
            </h2>

            {modalError && (
              <StatusBanner type="error" message={modalError} onClose={() => setModalError('')} />
            )}

            <form className="resource-form" onSubmit={handleSubmit} noValidate>
              <div className="resource-form-field">
                <label htmlFor="resource-name">Resource Name</label>
                <input
                  id="resource-name"
                  type="text"
                  value={formValues.name}
                  onChange={e => handleFieldChange('name', e.target.value)}
                  placeholder="e.g. Operating Systems"
                  required
                />
              </div>

              <div className="resource-form-row">
                <div className="resource-form-field">
                  <label htmlFor="resource-type">Resource Type</label>
                  <select
                    id="resource-type"
                    value={formValues.type}
                    onChange={e => handleFieldChange('type', e.target.value)}
                    required
                  >
                    {ALLOWED_RESOURCE_TYPES.map(type => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="resource-form-field">
                  <label htmlFor="resource-department">Department</label>
                  <input
                    id="resource-department"
                    type="text"
                    list="smartlib-departments"
                    value={formValues.department}
                    onChange={e => handleFieldChange('department', e.target.value)}
                    placeholder="e.g. CSE"
                    required
                  />
                  <datalist id="smartlib-departments">
                    {departments.map(dept => (
                      <option key={dept} value={dept} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="resource-form-row">
                <div className="resource-form-field">
                  <label htmlFor="resource-total-qty">Total Quantity</label>
                  <input
                    id="resource-total-qty"
                    type="number"
                    min="0"
                    step="1"
                    value={formValues.totalQuantity}
                    onChange={e => handleFieldChange('totalQuantity', e.target.value)}
                    required
                  />
                </div>

                <div className="resource-form-field">
                  <label htmlFor="resource-available-qty">Available Quantity</label>
                  <input
                    id="resource-available-qty"
                    type="number"
                    min="0"
                    step="1"
                    value={formValues.availableQuantity}
                    onChange={e => handleFieldChange('availableQuantity', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="resource-form-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeModal}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Saving...'
                    : editingResource
                      ? 'Save Changes'
                      : 'Create Resource'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pendingDelete && (
        <ConfirmActionModal
          isOpen={Boolean(pendingDelete)}
          eyebrow="DELETE RESOURCE"
          title={`Delete "${pendingDelete.name}"?`}
          message="This removes the resource from the library catalog. Resources with active reservations cannot be deleted."
          confirmLabel="Delete Resource"
          confirmVariant="danger"
          isBusy={Boolean(deletingId)}
          error={deleteError}
          onConfirm={handleConfirmDelete}
          onClose={closeDeleteDialog}
        />
      )}
    </div>
  );
}
