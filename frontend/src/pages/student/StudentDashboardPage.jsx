import {
  Activity,
  Armchair,
  ArrowRight,
  BookMarked,
  CalendarClock,
  GraduationCap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMe } from '../../api/authApi';
import { get } from '../../api/client';
import EmptyState from '../../components/feedback/EmptyState';
import ErrorState from '../../components/feedback/ErrorState';
import LoadingState from '../../components/feedback/LoadingState';
import PageContainer from '../../components/Layout/PageContainer';
import PageHeader from '../../components/Layout/PageHeader';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import useAuth from '../../hooks/useAuth';
import { formatDate, formatTime, parseDate } from '../../utils/formatters';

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

  const [healthState, setHealthState] = useState({
    loading: true,
    data: null,
    error: null,
  });

  const [profileState, setProfileState] = useState({
    loading: true,
    data: authUser || null,
    error: null,
  });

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

  const dbConnected = Boolean(healthState.data?.database?.connected);
  const systemBadgeVariant = healthState.error
    ? 'danger'
    : dbConnected
      ? 'success'
      : 'warning';
  const systemStatusLabel = healthState.loading
    ? 'Checking...'
    : healthState.error
      ? 'Unavailable'
      : dbConnected
        ? 'Online'
        : 'Degraded';

  const shortcuts = [
    {
      to: '/seats',
      title: 'Browse Study Seats',
      desc: 'Check live seat availability and join priority queues.',
      icon: Armchair,
    },
    {
      to: '/resources',
      title: 'Explore Resources',
      desc: 'Search books and lab equipment across departments.',
      icon: BookMarked,
    },
    {
      to: '/reservations',
      title: 'View Reservations',
      desc: 'Manage active bookings and return items on time.',
      icon: CalendarClock,
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Student Workspace"
        title={`Good to see you, ${firstName}.`}
        description="Your SmartLib workspace keeps your department, upcoming examinations, and library shortcuts in one place."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Department
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {department || '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Registered department</p>
        </Card>

        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Academic Year
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {year || '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Current academic year</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              System Status
            </p>
            <Badge variant={systemBadgeVariant}>{systemStatusLabel}</Badge>
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {healthState.data?.uptime || '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {healthState.error
              ? 'Health endpoint unreachable'
              : dbConnected
                ? 'API & database connected'
                : 'Checking service status'}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card
            header={
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-[#5a4636]" aria-hidden="true" />
                  <h2 className="text-lg font-semibold text-[#211f1c]">
                    Department Examination Status
                  </h2>
                </div>
                <Badge
                  variant={
                    activeExams.length > 0
                      ? 'warning'
                      : upcomingExams.length > 0
                        ? 'info'
                        : 'neutral'
                  }
                >
                  {activeExams.length > 0
                    ? 'Exam Priority Active'
                    : upcomingExams.length > 0
                      ? 'Upcoming'
                      : 'Normal'}
                </Badge>
              </div>
            }
          >
            {examsState.loading ? (
              <LoadingState message="Checking your department's examination schedule..." />
            ) : examsState.error ? (
              <ErrorState
                title="Could not load exams"
                message={examsState.error}
                onRetry={fetchExams}
              />
            ) : !department ? (
              <EmptyState
                title="No department assigned"
                description="Your profile does not have a department assigned yet."
              />
            ) : activeExams.length === 0 && upcomingExams.length === 0 ? (
              <EmptyState
                title="No active or upcoming exams"
                description={`No examinations are currently scheduled for ${department}${year ? ` (${year})` : ''}. Standard priority rules apply.`}
              />
            ) : (
              <div className="divide-y divide-slate-200">
                {[...activeExams, ...upcomingExams].map((exam) => (
                  <div
                    key={exam.id || exam._id}
                    className="flex flex-col justify-between gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{exam.name}</p>
                      <p className="text-xs text-slate-500">
                        {exam.department} · {exam.year || 'All Years'}
                        {exam.venue ? ` · ${exam.venue}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-600">
                      {formatDate(exam.startDate)} — {formatDate(exam.endDate)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card
          header={
            <h2 className="text-lg font-semibold text-slate-900">
              Quick Access
            </h2>
          }
        >
          <div className="space-y-3">
            {shortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-start justify-between gap-3 rounded border border-[rgba(23,22,20,0.14)] p-3.5 transition-colors hover:border-[#8c7763] hover:bg-[#f3efe7]"
                >
                  <div className="flex items-start gap-3">
                    <Icon
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#5a4636]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card
          header={
            <h2 className="text-base font-semibold text-slate-900">
              Student Profile
            </h2>
          }
        >
          {profileState.error && (
            <div className="mb-4">
              <ErrorState
                title="Profile sync failed"
                message={profileState.error}
                onRetry={fetchProfile}
              />
            </div>
          )}
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="mt-1 font-medium text-slate-900 break-all">
                {activeUser.email || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Role</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {activeUser.role || 'student'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Student ID</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {activeUser.studentId || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Roll Number</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {activeUser.rollNumber || '—'}
              </dd>
            </div>
          </dl>
        </Card>

        <Card
          header={
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#5a4636]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-slate-900">
                  Library Service Health
                </h2>
              </div>
              <Badge variant={systemBadgeVariant}>{systemStatusLabel}</Badge>
            </div>
          }
        >
          {healthState.loading ? (
            <LoadingState message="Checking service health..." />
          ) : healthState.error ? (
            <ErrorState
              title="Health check failed"
              message={healthState.error}
              onRetry={fetchHealth}
            />
          ) : (
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">API Status</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {healthState.data?.status || 'ok'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Database</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {dbConnected ? 'Connected' : 'Disconnected'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Uptime</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {healthState.data?.uptime || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Last Checked</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {formatTime(healthState.data?.timestamp)}
                </dd>
              </div>
            </dl>
          )}
        </Card>
      </div>
    </PageContainer>
  );
}
