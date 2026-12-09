import { ArrowRight, BookOpen, CalendarCheck2, Clock, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { getRoleHomePath } from '../../context/AuthContext';
import useAuth from '../../hooks/useAuth';

const FEATURES = [
  {
    number: '01',
    label: 'Discover',
    title: 'Find Your Space',
    description:
      'Discover study spaces designed around your academic needs, whether you are looking for quiet focus or collaborative study.',
    icon: Compass,
  },
  {
    number: '02',
    label: 'Reserve',
    title: 'Reserve Smarter',
    description:
      'Reserve seats, study rooms, and library resources without unnecessary queues or confusion.',
    icon: CalendarCheck2,
  },
  {
    number: '03',
    label: 'Prioritise',
    title: 'Priority When It Matters',
    description:
      'SmartLib considers academic urgency during examination periods to create a fairer reservation experience.',
    icon: Clock,
  },
];

export default function LandingPage() {
  const { isAuthenticated, role } = useAuth();
  const dashboardPath = getRoleHomePath(role);

  return (
    <div className="min-h-screen bg-[#f3efe7] text-[#211f1c]">
      <header className="sticky top-0 z-30 border-b border-[rgba(243,239,231,0.15)] bg-[#171614] text-[#f3efe7]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 text-sm font-semibold tracking-[0.22em] text-[#f3efe7]">
            <span className="flex h-8 w-8 items-center justify-center border border-[#b59a68] text-[#b59a68]">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>SMARTLIB</span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-[rgba(243,239,231,0.72)] md:flex">
            <a href="#about" className="hover:text-[#f3efe7]">
              About
            </a>
            <a href="#features" className="hover:text-[#f3efe7]">
              Features
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to={dashboardPath}>
                <Button size="sm" className="bg-[#f3efe7] text-[#171614] hover:bg-[#b59a68]">
                  Open Workspace
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-[rgba(243,239,231,0.35)] bg-transparent text-[#f3efe7] hover:border-[#b59a68] hover:bg-transparent hover:text-[#b59a68]"
                  >
                    Login
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button size="sm" className="bg-[#f3efe7] text-[#171614] hover:bg-[#b59a68]">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="border-b border-[rgba(243,239,231,0.15)] bg-[#171614] text-[#f3efe7]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#b59a68]">
              Smart Library Experience
            </p>
            <h1 className="mt-3 max-w-3xl font-['Playfair_Display',Georgia,serif] text-3xl font-normal tracking-tight text-[#f3efe7] sm:text-5xl">
              Your space to think, study, and achieve.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[rgba(243,239,231,0.68)]">
              A smarter university library experience designed to make studying,
              reserving seats, and accessing academic resources simpler.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to={isAuthenticated ? dashboardPath : '/signup'}>
                <Button size="lg" className="bg-[#f3efe7] text-[#171614] hover:bg-[#b59a68]">
                  {isAuthenticated ? 'Go to Workspace' : 'Get Started'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/login">
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-[rgba(243,239,231,0.35)] bg-transparent text-[#f3efe7] hover:border-[#b59a68] hover:bg-transparent hover:text-[#b59a68]"
                  >
                    Sign In
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </section>

        <section id="about" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-8 md:grid-cols-2 md:items-start">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#5a4636]">
                01 / About SmartLib
              </p>
              <h2 className="mt-2 font-['Playfair_Display',Georgia,serif] text-2xl font-normal tracking-tight text-[#211f1c] sm:text-3xl">
                More than a library. A smarter way to study.
              </h2>
            </div>
            <div className="space-y-4 text-sm leading-relaxed text-[#746b61]">
              <p>
                SmartLib brings the university library experience into one
                organised platform for students, faculty, and library
                administrators.
              </p>
              <p>
                From finding the right study space to managing reservations and
                department exam schedules, SmartLib is built around how students
                actually study.
              </p>
            </div>
          </div>
        </section>

        <section id="features" className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                The SmartLib Experience
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Built around your academic needs.
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card key={feature.number}>
                    <div className="mb-4 flex items-center justify-between">
                      <span className="rounded-lg bg-blue-50 p-2 text-blue-600">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-semibold text-slate-400">
                        {feature.number} · {feature.label}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {feature.description}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:px-6">
          <div>
            <span className="font-semibold text-white">SmartLib</span>
            <span className="ml-3 text-slate-400">
              University Library Management System
            </span>
          </div>
          <p className="text-xs text-slate-400">
            © 2026 SmartLib. Built for smarter learning.
          </p>
        </div>
      </footer>
    </div>
  );
}
