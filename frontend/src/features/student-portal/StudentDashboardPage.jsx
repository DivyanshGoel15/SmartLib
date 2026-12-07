import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMe } from '../../api/authApi';
import { get } from '../../api/client';
import ErrorMessage from '../../components/common/ErrorMessage';
import Loader from '../../components/common/Loader';
import { useAuth } from '../../context/AuthContext';
import './StudentDashboard.css';

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = parseDate(value);
  return date
    ? date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';
}

function classifyExams(exams) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const activeExams = [];
  const upcomingExams = [];

  for (const exam of exams) {
    const start = parseDate(exam.startDate);
    const end = parseDate(exam.endDate || exam.startDate);
    if (!start || !end) continue;

    const startDay = new Date(start);
    startDay.setHours(0, 0, 0, 0);
    const endDay = new Date(end);
    endDay.setHours(23, 59, 59, 999);

    if (today >= startDay && today <= endDay) {
      activeExams.push(exam);
    } else if (startDay > today) {
      upcomingExams.push(exam);
    }
  }

  upcomingExams.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  return { activeExams, upcomingExams };
}

export default function StudentDashboardPage() {
  const { user: authUser } = useAuth();

  // 1. Independent state for GET /api/health
  const [healthState, setHealthState] = useState({
    loading: true,
    data: null,
    error: null,
  });

  // 2. Independent state for GET /api/auth/me
  const [profileState, setProfileState] = useState({
    loading: true,
    data: authUser || null,
    error: null,
  });

  // 3. Independent state for GET /api/exams/department/:dept
  const [examsState, setExamsState] = useState({
    loading: true,
    data: [],
    error: null,
  });

  const fetchHealth = useCallback(async () => {
    setHealthState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await get('/health');
      setHealthState({ loading: false, data, error: null });
    } catch (err) {
      setHealthState({
        loading: false,
        data: null,
        error: err?.message || 'Unable to load system health status.',
      });
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    setProfileState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await getMe();
      setProfileState({
        loading: false,
        data: res?.user || authUser || null,
        error: null,
      });
    } catch (err) {
      setProfileState((prev) => ({
        loading: false,
        data: prev.data || authUser || null,
        error: err?.message || 'Unable to refresh student profile.',
      }));
    }
  }, [authUser]);

  const activeUser = profileState.data || authUser || {};
  const department = activeUser.department || '';
  const year = activeUser.year || '';

  const fetchExams = useCallback(async () => {
    if (!department) {
      setExamsState({ loading: false, data: [], error: null });
      return;
    }

    setExamsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const query = year ? `?year=${encodeURIComponent(year)}` : '';
      const res = await get(
        `/exams/department/${encodeURIComponent(department)}${query}`
      );
      setExamsState({
        loading: false,
        data: Array.isArray(res?.data) ? res.data : [],
        error: null,
      });
    } catch (err) {
      setExamsState({
        loading: false,
        data: [],
        error: err?.message || 'Unable to load department examination schedule.',
      });
    }
  }, [department, year]);

  useEffect(() => {
    fetchHealth();
    fetchProfile();
  }, [fetchHealth, fetchProfile]);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  const { activeExams, upcomingExams } = useMemo(
    () => classifyExams(examsState.data),
    [examsState.data]
  );

  const displayName = activeUser.name || 'Student';
  const firstName = displayName.split(' ')[0] || 'Student';
  const initial = displayName.charAt(0).toUpperCase() || 'S';

  const dbConnected = Boolean(healthState.data?.database?.connected);
  const systemBadgeClass = healthState.error
    ? 'offline'
    : dbConnected
      ? 'normal'
      : 'active';
  const systemStatusLabel = healthState.loading
    ? 'Checking...'
    : healthState.error
      ? 'Unavailable'
      : dbConnected
        ? 'Online'
        : 'Degraded';

  const examBadgeText =
    activeExams.length > 0
      ? 'EXAM PRIORITY ACTIVE'
      : upcomingExams.length > 0
        ? 'UPCOMING'
        : 'NORMAL';
  const examBadgeClass = activeExams.length > 0 ? 'active' : 'normal';

  return (
    <div className="sl-dashboard">
      <section className="sl-welcome" id="overview">
        <div>
          <p className="sl-eyebrow">STUDENT WORKSPACE</p>
          <h1>
            Good to see you, <span>{firstName}</span>.
          </h1>
          <p className="sl-welcome-text">
            Your SmartLib workspace keeps your department, study priorities and
            library activity in one place.
          </p>
        </div>

        <div className="sl-profile-chip">
          <span className="sl-profile-initial">{initial}</span>
          <div>
            <strong>{displayName}</strong>
            <small>
              {department || 'Department'} · {year || 'Academic Year'}
            </small>
          </div>
        </div>
      </section>

      <section className="sl-stats-grid" aria-label="Student summary">
        <article className="sl-stat-card">
          <span className="sl-stat-label">DEPARTMENT</span>
          <strong className="sl-stat-value">{department || '—'}</strong>
          <small className="sl-stat-sub">Your registered department</small>
        </article>

        <article className="sl-stat-card">
          <span className="sl-stat-label">YEAR</span>
          <strong className="sl-stat-value">{year || '—'}</strong>
          <small className="sl-stat-sub">Your academic year</small>
        </article>

        <article className="sl-stat-card">
          <span className="sl-stat-label">SYSTEM STATUS</span>
          <strong className="sl-stat-value">{systemStatusLabel}</strong>
          <small className="sl-stat-sub">
            {healthState.data?.uptime
              ? `Uptime: ${healthState.data.uptime}`
              : healthState.error
                ? 'Health check failed'
                : 'Checking SmartLib API'}
          </small>
        </article>
      </section>

      <section className="sl-content-grid">
        <article className="sl-panel" id="examStatus">
          <div className="sl-panel-heading">
            <div>
              <p className="sl-eyebrow">ACADEMIC PRIORITY</p>
              <h2>Exam status</h2>
            </div>
            <span className={`sl-status-badge ${examBadgeClass}`}>
              {examBadgeText}
            </span>
          </div>

          <div className="sl-exam-content">
            {examsState.loading ? (
              <Loader message="Checking your department's current examination schedule..." />
            ) : examsState.error ? (
              <ErrorMessage message={examsState.error} onRetry={fetchExams} />
            ) : !department ? (
              <p className="sl-exam-empty">
                No department is assigned to your profile yet.
              </p>
            ) : activeExams.length === 0 && upcomingExams.length === 0 ? (
              <p className="sl-exam-empty">
                No active or upcoming examination has been recorded for{' '}
                {department}
                {year ? ` (${year})` : ''}. Your reservation requests will use
                the standard priority rules.
              </p>
            ) : (
              <>
                {activeExams.map((exam) => (
                  <div className="sl-exam-row" key={exam.id || exam._id}>
                    <div>
                      <strong>{exam.name}</strong>
                      <small>
                        {exam.department} · {exam.year || 'All Years'}
                        {exam.venue ? ` · ${exam.venue}` : ''}
                      </small>
                    </div>
                    <span className="sl-exam-dates">
                      {formatDate(exam.startDate)} — {formatDate(exam.endDate)}
                    </span>
                  </div>
                ))}

                {upcomingExams.length > 0 && (
                  <div>
                    {activeExams.length === 0 && (
                      <p className="sl-exam-empty">
                        No active examination currently. Your upcoming
                        examination schedule is shown below.
                      </p>
                    )}
                    <p className="sl-eyebrow sl-exam-subsection-title">
                      UPCOMING EXAMS
                    </p>
                    {upcomingExams.map((exam) => (
                      <div className="sl-exam-row" key={exam.id || exam._id}>
                        <div>
                          <strong>{exam.name}</strong>
                          <small>
                            {exam.department} · {exam.year || 'All Years'}
                            {exam.venue ? ` · ${exam.venue}` : ''}
                          </small>
                        </div>
                        <span className="sl-exam-dates">
                          {formatDate(exam.startDate)} —{' '}
                          {formatDate(exam.endDate)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </article>

        <article className="sl-panel sl-quick-panel">
          <p className="sl-eyebrow">QUICK ACCESS</p>
          <h2>Continue where you left off.</h2>

          <Link to="/seats" className="sl-quick-link">
            <span>01</span> Browse study seats <b>→</b>
          </Link>
          <Link to="/resources" className="sl-quick-link">
            <span>02</span> Explore resources <b>→</b>
          </Link>
          <Link to="/reservations" className="sl-quick-link">
            <span>03</span> View reservations <b>→</b>
          </Link>
        </article>
      </section>

      <section className="sl-meta-grid">
        <article className="sl-panel">
          <div className="sl-panel-heading">
            <div>
              <p className="sl-eyebrow">STUDENT PROFILE</p>
              <h2>Account details</h2>
            </div>
            <span className="sl-status-badge normal">
              {profileState.loading ? 'SYNCING' : 'VERIFIED'}
            </span>
          </div>

          {profileState.error && (
            <div style={{ marginTop: 16 }}>
              <ErrorMessage
                message={profileState.error}
                onRetry={fetchProfile}
              />
            </div>
          )}

          {profileState.loading && !activeUser.email ? (
            <Loader message="Loading student profile..." />
          ) : (
            <div className="sl-detail-list">
              <div className="sl-detail-item">
                <span>EMAIL</span>
                <strong>{activeUser.email || '—'}</strong>
              </div>
              <div className="sl-detail-item">
                <span>ROLE</span>
                <strong>{activeUser.role || 'student'}</strong>
              </div>
              <div className="sl-detail-item">
                <span>STUDENT ID</span>
                <strong>{activeUser.studentId || '—'}</strong>
              </div>
              <div className="sl-detail-item">
                <span>ROLL NUMBER</span>
                <strong>{activeUser.rollNumber || '—'}</strong>
              </div>
            </div>
          )}
        </article>

        <article className="sl-panel">
          <div className="sl-panel-heading">
            <div>
              <p className="sl-eyebrow">SERVICE HEALTH</p>
              <h2>Library API</h2>
            </div>
            <span className={`sl-status-badge ${systemBadgeClass}`}>
              {systemStatusLabel.toUpperCase()}
            </span>
          </div>

          {healthState.loading ? (
            <Loader message="Checking SmartLib service status..." />
          ) : healthState.error ? (
            <div style={{ marginTop: 16 }}>
              <ErrorMessage
                message={healthState.error}
                onRetry={fetchHealth}
              />
            </div>
          ) : (
            <div className="sl-detail-list">
              <div className="sl-detail-item">
                <span>API STATUS</span>
                <strong>{healthState.data?.status || 'ok'}</strong>
              </div>
              <div className="sl-detail-item">
                <span>DATABASE</span>
                <strong>
                  {healthState.data?.database?.connected
                    ? 'Connected'
                    : 'Disconnected'}
                </strong>
              </div>
              <div className="sl-detail-item">
                <span>UPTIME</span>
                <strong>{healthState.data?.uptime || '—'}</strong>
              </div>
              <div className="sl-detail-item">
                <span>LAST CHECKED</span>
                <strong>
                  {healthState.data?.timestamp
                    ? new Date(healthState.data.timestamp).toLocaleTimeString()
                    : '—'}
                </strong>
              </div>
            </div>
          )}
        </article>
      </section>

      <section className="sl-notice">
        <span>SMARTLIB / PRIORITY SYSTEM</span>
        <p>
          During active examination periods, your academic urgency can be used
          by the reservation system when determining queue priority.
        </p>
      </section>
    </div>
  );
}
