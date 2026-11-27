import { ExternalLink, ShieldAlert } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';

function navLinkClass({ isActive }: { isActive: boolean }): string {
  const base =
    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';
  return isActive
    ? `${base} bg-slate-900 text-white`
    : `${base} text-slate-600 hover:bg-slate-100 hover:text-slate-900`;
}

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-md text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-sky-400">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-semibold tracking-tight">
                FraudLens
              </span>
            </Link>
            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-1"
            >
              <NavLink to="/" end className={navLinkClass}>
                Upload & Demo
              </NavLink>
              <NavLink to="/model" className={navLinkClass}>
                Model Card
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/api/docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              API Docs
              <ExternalLink
                className="h-3 w-3 text-slate-400"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
