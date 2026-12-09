import { BookOpen, LogOut, Menu, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getRoleHomePath } from '../../context/AuthContext';
import useAuth from '../../hooks/useAuth';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

function formatRoleLabel(role) {
  if (role === 'library_admin' || role === 'admin') return 'Admin';
  if (role === 'faculty') return 'Faculty';
  return 'Student';
}

/**
 * Top application Navbar with brand link, mobile sidebar toggle, user info, and logout.
 *
 * @param {Object} props
 * @param {boolean} [props.sidebarOpen=false]
 * @param {Function} [props.onToggleSidebar]
 */
export default function Navbar({ sidebarOpen = false, onToggleSidebar }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[rgba(243,239,231,0.15)] bg-[#171614] px-4 text-[#f3efe7] sm:px-6">
      <div className="flex items-center gap-3">
        {typeof onToggleSidebar === 'function' && (
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={sidebarOpen}
            className="rounded p-2 text-[#f3efe7] hover:bg-[#24211e] lg:hidden"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        )}

        <Link
          to={getRoleHomePath(role)}
          className="flex items-center gap-2.5 text-sm font-semibold tracking-[0.22em] text-[#f3efe7] uppercase"
        >
          <span className="flex h-8 w-8 items-center justify-center border border-[#b59a68] text-[#b59a68]">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>SMARTLIB</span>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 sm:flex">
          <span className="text-sm font-medium text-[#f3efe7]">
            {user?.name || 'User'}
          </span>
          <Badge variant="info" className="border-[rgba(181,154,104,0.45)] bg-transparent text-[#b59a68]">
            {formatRoleLabel(role)}
          </Badge>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          className="border-[rgba(243,239,231,0.3)] bg-transparent text-[#f3efe7] hover:border-[#b59a68] hover:bg-transparent hover:text-[#b59a68]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Logout</span>
        </Button>
      </div>
    </header>
  );
}
