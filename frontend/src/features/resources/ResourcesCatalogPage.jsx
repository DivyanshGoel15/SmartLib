import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getResources } from '../../api/resourcesApi';
import { getReservations } from '../../api/reservationsApi';
import { useAuth } from '../../context/AuthContext';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import StatusBanner from '../../components/common/StatusBanner';
import ReserveModal from '../reservations/ReserveModal';
import ResourceCard from './ResourceCard';
import ResourceFilters from './ResourceFilters';
import './resources.css';

const DEFAULT_DEPARTMENTS = ['CSE', 'AI & ML', 'ECE', 'Mechanical', 'Civil', 'Management'];

export default function ResourcesCatalogPage() {
  const { isAuthenticated, isAdmin, role } = useAuth();
  const [resources, setResources] = useState([]);
  const [activeReservations, setActiveReservations] = useState([]);
  const [allDepartments, setAllDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [selectedType, setSelectedType] = useState('All');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [selectedResource, setSelectedResource] = useState(null);

  const loadResources = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await getResources({
        type: selectedType,
        department: selectedDepartment,
        search
      });
      const list = Array.isArray(response?.data) ? response.data : [];
      setResources(list);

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
      setError(err?.message || 'Failed to load library resources.');
      setResources([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedType, selectedDepartment, search]);

  const loadActiveReservations = useCallback(async () => {
    if (!isAuthenticated) {
      setActiveReservations([]);
      return;
    }

    try {
      const response = await getReservations({ status: 'active' });
      setActiveReservations(Array.isArray(response?.data) ? response.data : []);
    } catch {
      setActiveReservations([]);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadResources();
    }, 150);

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

      {error && (
        <StatusBanner type="error" message={error} onClose={() => setError('')} />
      )}

      <div className="resource-meta-bar">
        <div className="resource-count">
          {isLoading
            ? 'Loading resources...'
            : `${resources.length} resource${resources.length === 1 ? '' : 's'} shown`}
        </div>
        <button type="button" className="btn-secondary" onClick={loadResources} disabled={isLoading}>
          Refresh
        </button>
      </div>

      {isLoading ? (
        <LoadingState message="Loading library resources..." />
      ) : resources.length === 0 ? (
        <EmptyState
          title="No resources found"
          description="Try adjusting your search keyword, resource type, or department filter."
          action={
            <button type="button" className="btn-secondary" onClick={handleResetFilters}>
              Clear Filters
            </button>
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
                onReserve={handleReserveClick}
              />
            );
          })}
        </section>
      )}

      <ReserveModal
        resource={selectedResource}
        isOpen={Boolean(selectedResource)}
        onClose={() => setSelectedResource(null)}
        onSuccess={handleReservationSuccess}
      />
    </div>
  );
}
