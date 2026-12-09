import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { getRoleHomePath } from '../context/AuthContext';
import useAuth from '../hooks/useAuth';

export default function NotFoundPage() {
  const { isAuthenticated, role } = useAuth();
  const target = isAuthenticated ? getRoleHomePath(role) : '/';

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5a4636]">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">
          We couldn&apos;t find that page.
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you requested does not exist or may have been moved.
        </p>
        <div className="mt-6">
          <Link to={target}>
            <Button>
              {isAuthenticated ? 'Return to Workspace' : 'Back to Home'}
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
