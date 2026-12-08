import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getResources } from '../../api/resourcesApi';
import { getReservations } from '../../api/reservationsApi';
import { useAuth } from '../../context/AuthContext';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import StatusBanner from '../../components/common/StatusBanner';
import ReserveModal from '../reservations/ReserveModal';
import ResourceCard from './ResourceCard';
import ResourceFilters from './ResourceFilters';
import './resources.css';

const DEFAULT_DEPARTMENTS = ['CSE', 'AI & ML', 'ECE', 'Mechanical', 'Civil', 'Management'];

export default function ResourcesCatalog() {
  const { isAuthenticated, isAdmin, role } = useAuth();
  const [resources, setResources] = useState([]);
  const [activeReservations, setActiveReservations] = useState([]);
  const [reservationsWarning, setReservationsWarning] = useState('');
  const [allDepartments, setAllDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [selectedType, setSelectedType] = useState('All');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [search, setSearch] = useState('');
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [selectedResource, setSelectedResource] = useState(null);

  const requestCounterRef = useRef(0);

  const loadResources = useCallback(async () => {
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
        const discovered = Array.from(
          new Set([
            ...DEFAULT_DEPARTMENTS,
            ...list.map(item => item.department).filter(Boolean)
          ])
        );
        setAllDepartments(discovered);
      }
    } catch (err) {
      if (requestId !== requestCounterRef.current) return;
      setError(err?.message || 'Failed to load library resources.');
      if (!hasLoadedOnce) {
        setResources([]);
      }
    } finally {
      if (requestId === requestCounterRef.current) {
        setIsInitialLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [selectedType, selectedDepartment, search, hasLoadedOnce]);

  const loadActiveReservations = useCallback(async () => {
    if (!isAuthenticated) {
      setActiveReservations([]);
      setReservationsWarning('');
      return;
    }

    try {
      const response = await getReservations({ status: 'active' });
      setActiveReservations(Array.isArray(response?.data) ? response.data : []);
      setReservationsWarning('');
    } catch {
      setActiveReservations([]);
      setReservationsWarning(
        'Your active reservation status could not be loaded. Catalog browsing remains available.'
      );
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadResources();
    }, 220);

    return () => clearTimeout(timer);
  }, [loadResources]);

  useEffect(() => {
    loadActiveReservations();
  }, [loadActiveReservations]);

  const departments = useMemo(() => {
    return Array.from(
      new Set([
        ...allDepartments,
        ...resources.map(item => item.department).filter(Boolean)
      ])
    ).sort((a, b) => a.localeCompare(b));
  }, [allDepartments, resources]);

  const activeResourceIds = useMemo(() => {
    return new Set(
      activeReservations.flatMap(item =>
        [item.resourceId, item.resource].filter(Boolean).map(String)
      )
    );
  }, [activeReservations]);

  const canReserve = isAuthenticated && (role === 'student' || role === 'faculty');
  const hasActiveFilters =
    Boolean(search.trim()) || selectedType !== 'All' || selectedDepartment !== 'All';

  const handleResetFilters = () => {
    setSearch('');
    setSelectedType('All');
    setSelectedDepartment('All');
  };

  const handleReserveClick = resource => {
    setSelectedResource(resource);
  };

  const handleReservationSuccess = async result => {
    setFeedback({
      type: 'success',
      message: result?.message || 'Resource reserved successfully.'
    });
    await Promise.all([loadResources(), loadActiveReservations()]);
  };

  const selectedAlreadyReserved = useMemo(() => {
    if (!selectedResource) return false;
    const candidateIds = [selectedResource.customId, selectedResource.id, selectedResource._id]
      .filter(Boolean)
      .map(String);
    return candidateIds.some(id => activeResourceIds.has(id));
  }, [selectedResource, activeResourceIds]);

  return (
    <div className="smartlib-container">
      <header className="resources-page-header">
        <div>
          <p className="resources-eyebrow">SMARTLIB / CATALOG</p>
          <h1>Library Resources</h1>
          <p>
            Browse available books and laboratory equipment across departments, check live copy
            availability, and reserve what you need.
          </p>
        </div>

        <div className="placeholder-links">
          <Link to="/reservations" className="btn-secondary">
            My Reservations ({activeReservations.length}/2 active)
          </Link>
          {isAdmin && (
            <Link to="/manage-resources" className="btn-primary">
              Manage Resources
            </Link>
          )}
        </div>
      </header>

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

      {reservationsWarning && (
        <StatusBanner
          type="info"
          message={reservationsWarning}
          onClose={() => setReservationsWarning('')}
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
            ? 'Loading resources...'
            : isRefreshing
              ? `Refreshing... (${resources.length} resource${resources.length === 1 ? '' : 's'})`
              : `${resources.length} resource${resources.length === 1 ? '' : 's'} shown`}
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
        <LoadingState message="Loading library resources..." />
      ) : error && resources.length === 0 ? null : resources.length === 0 ? (
        <EmptyState
          title="No resources found"
          description={
            hasActiveFilters
              ? 'Try adjusting your search keyword, resource type, or department filter.'
              : 'No library resources are currently listed in the catalog.'
          }
          action={
            hasActiveFilters ? (
              <button type="button" className="btn-secondary" onClick={handleResetFilters}>
                Clear Filters
              </button>
            ) : (
              <button type="button" className="btn-secondary" onClick={loadResources}>
                Reload Catalog
              </button>
            )
          }
        />
      ) : (
        <section className="resources-grid" aria-label="Resources catalog">
          {resources.map(resource => {
            const candidateIds = [resource.customId, resource.id, resource._id]
              .filter(Boolean)
              .map(String);
            const alreadyReserved = candidateIds.some(id => activeResourceIds.has(id));

            return (
              <ResourceCard
                key={resource._id || resource.customId || resource.id}
                resource={resource}
                alreadyReserved={alreadyReserved}
                canReserve={canReserve}
                isAuthenticated={isAuthenticated}
                onReserve={handleReserveClick}
              />
            );
          })}
        </section>
      )}

      <ReserveModal
        resource={selectedResource}
        isOpen={Boolean(selectedResource)}
        activeCount={activeReservations.length}
        alreadyReserved={selectedAlreadyReserved}
        onClose={() => setSelectedResource(null)}
        onSuccess={handleReservationSuccess}
        onReconcile={loadActiveReservations}
      />
    </div>
  );
}
