import { ExternalLink, ShieldAlert } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { API_DOCS_URL } from '../api/batches';
import { useHealthQuery } from '../api/queries';
import { useServerWaking } from '../api/wakeTracker';
import { Banner } from '../components/Banner';

function navLinkClass({ isActive }: { isActive: boolean }): string {
  const base =
    'whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';
  return isActive
    ? `${base} bg-slate-900 text-white`
    : `${base} text-slate-600 hover:bg-slate-100 hover:text-slate-900`;
}

export function Layout() {
  const healthQuery = useHealthQuery();
  const isWaking = useServerWaking();
  const health = healthQuery.data;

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
            {health ? (
              <span className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] text-slate-600 sm:inline-flex">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    health.model_is_stub ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
                v{health.model_version}
              </span>
            ) : null}
            <a
              href={API_DOCS_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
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

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="space-y-3">
          {isWaking ? (
            <Banner
              variant="info"
              title="Waking up the server, free hosting sleeps when idle."
              testId="server-waking-banner"
            >
              Initial startup may take up to 30 seconds before scoring begins.
            </Banner>
          ) : null}

          {health?.model_is_stub ? (
            <Banner
              variant="warning"
              title={`Placeholder model active (${health.model_version})`}
              testId="stub-model-banner"
            >
              Scores and explanations currently come from a synthetic stub
              model, not trained production weights.
            </Banner>
          ) : null}
        </div>

        <main className={isWaking || health?.model_is_stub ? 'mt-5' : ''}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
