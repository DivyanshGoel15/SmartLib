import { CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import PageContainer from '../../components/Layout/PageContainer';
import PageHeader from '../../components/Layout/PageHeader';
import Button from '../../components/ui/Button';
import FacultyPortalFeature from '../../features/faculty-portal/FacultyPortalPage';
import useAuth from '../../hooks/useAuth';

export default function FacultyDashboardPage() {
  const { user } = useAuth();
  const [addModalSignal, setAddModalSignal] = useState(0);

  const displayName = user?.name || 'Faculty';
  const departmentLabel = user?.department ? ` (${user.department})` : '';

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Faculty Workspace"
        title="Faculty Portal."
        description={`Signed in as ${displayName}${departmentLabel}. Schedule examinations, coordinate departmental calendars, and activate study-seat priority windows.`}
        actions={
          <Button
            type="button"
            variant="primary"
            onClick={() => setAddModalSignal((count) => count + 1)}
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            Schedule Exam
          </Button>
        }
      />

      <FacultyPortalFeature addModalSignal={addModalSignal} />
    </PageContainer>
  );
}
