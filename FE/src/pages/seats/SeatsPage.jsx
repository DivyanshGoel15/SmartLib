import PageContainer from '../../components/Layout/PageContainer';
import PageHeader from '../../components/Layout/PageHeader';
import SeatMapPage from '../../features/seats/SeatMapPage';
import useAuth from '../../hooks/useAuth';

export default function SeatsPage() {
  const { user } = useAuth();
  const displayName = user?.name || 'SmartLib User';
  const departmentLabel = user?.department ? ` (${user.department})` : '';

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Study Seats & Priority Queue"
        title="Library Seat Map."
        description={`Signed in as ${displayName}${departmentLabel}. Reserve an available seat or join an occupied seat's exam-priority waiting queue.`}
      />

      <SeatMapPage />
    </PageContainer>
  );
}
