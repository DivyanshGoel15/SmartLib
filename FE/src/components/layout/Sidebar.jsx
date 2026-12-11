import {
  Armchair,
  BookMarked,
  CalendarClock,
  FolderCog,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';

function getNavItems(role) {
  if (role === 'library_admin' || role === 'admin') {
    return [
      { to: '/admin', label: 'Admin Portal', icon: ShieldCheck },
      { to: '/manage-resources', label: 'Manage Resources', icon: FolderCog },
      { to: '/faculty', label: 'Faculty Portal', icon: GraduationCap },
      { to: '/seats', label: 'Study Seats', icon: Armchair },
      { to: '/resources', label: 'Resources', icon: BookMarked },
      { to: '/reservations', label: 'Reservations', icon: CalendarClock },
    ];
  }

  if (role === 'faculty') {
    return [
      { to: '/faculty', label: 'Faculty Portal', icon: GraduationCap },
      { to: '/seats', label: 'Study Seats', icon: Armchair },
      { to: '/resources', label: 'Resources', icon: BookMarked },
      { to: '/reservations', label: 'Reservations', icon: CalendarClock },
    ];
  }

  return [
    { to: '/student', label: 'Overview', icon: LayoutDashboard },
    { to: '/seats', label: 'Study Seats', icon: Armchair },
    { to: '/resources', label: 'Resources', icon: BookMarked },
    { to: '/reservations', label: 'Reservations', icon: CalendarClock },
  ];
}

/**
 * Role-aware responsive Sidebar navigation.
 *
 * @param {Object} props
 * @param {boolean} [props.isOpen=false]
 * @param {Function} [props.onClose]
 */
export default function Sidebar({ isOpen = false, onClose }) {
  const { role } = useAuth();
  const items = getNavItems(role);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-[rgba(23,22,20,0.14)] bg-[#faf8f3] pt-4 transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav className="space-y-1 px-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#171614] text-[#f3efe7]'
                      : 'text-[#5a4636] hover:bg-[#f3efe7] hover:text-[#171614]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
