import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import PageContainer from '../../components/Layout/PageContainer';
import PageHeader from '../../components/Layout/PageHeader';
import Button from '../../components/ui/Button';
import AdminDashboardFeature from '../../features/admin-portal/AdminDashboardPage';
import useAuth from '../../hooks/useAuth';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [addModalSignal, setAddModalSignal] = useState(0);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Library Administration"
        title="Admin Overview."
        description={`Signed in as ${user?.name || 'Administrator'}. Manage registered student accounts and access SmartLib resource and portal modules.`}
        actions={
          <Button
            type="button"
            variant="primary"
            onClick={() => setAddModalSignal((count) => count + 1)}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Add Student
          </Button>
        }
      />

      <AdminDashboardFeature addModalSignal={addModalSignal} />
    </PageContainer>
  );
}
