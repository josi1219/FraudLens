import { useEffect } from 'react';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { API_DOCS_URL } from '../api/batches';
import { useHealthQuery } from '../api/queries';
import { useServerWaking } from '../api/wakeTracker';
import { Banner } from '../components/Banner';

const ACTIVE_BATCH_KEY = 'fraudlens:activeBatchId';

function navLinkClass({ isActive }: { isActive: boolean }): string {
  const base =
    'whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:px-3 sm:text-sm';
  return isActive
    ? `${base} bg-slate-900 text-white`
    : `${base} text-slate-600 hover:bg-slate-100 hover:text-slate-900`;
}

function getStoredBatchId(): string | null {
  try {
    return sessionStorage.getItem(ACTIVE_BATCH_KEY);
  } catch {
    return null;
  }
}

export function Layout() {
  const location = useLocation();
  const routeBatchId = location.pathname.match(/^\/batches\/([^/]+)/)?.[1];
  const healthQuery = useHealthQuery();
  const isWaking = useServerWaking();
  const health = healthQuery.data;
  const activeBatchId = routeBatchId ?? getStoredBatchId();

  useEffect(() => {
    if (!routeBatchId) {
      return;
    }

    try {
      sessionStorage.setItem(ACTIVE_BATCH_KEY, routeBatchId);
    } catch {
      return;
    }
  }, [routeBatchId]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto grid min-h-14 w-full max-w-7xl grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-2 sm:grid-cols-[auto_1fr_auto] sm:px-6 sm:py-0 lg:px-8">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 rounded-md text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-emerald-300">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight sm:text-base">
              FraudLens
            </span>
          </Link>
          <nav
            aria-label="Primary navigation"
            className="col-span-2 row-start-2 flex w-full items-center justify-between gap-1 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:justify-center"
          >
            <NavLink to="/" end className={navLinkClass}>
              Upload & Demo
            </NavLink>
            {activeBatchId ? (
              <NavLink
                to={`/batches/${encodeURIComponent(activeBatchId)}`}
                className={navLinkClass}
              >
                Review Queue
              </NavLink>
            ) : (
              <span
                aria-disabled="true"
                title="Load the demo or upload a batch to open its review queue."
                className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-400 sm:px-3 sm:text-sm"
              >
                Review Queue
              </span>
            )}
            <NavLink to="/model" className={navLinkClass}>
              Model Card
            </NavLink>
          </nav>
          <div className="col-start-2 row-start-1 flex items-center justify-end gap-2 sm:col-start-3 sm:row-start-1 sm:gap-3">
            {health ? (
              <span className="hidden items-center gap-1.5 font-mono text-[11px] text-slate-600 sm:inline-flex">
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
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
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

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8">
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
        <footer className="mt-auto border-t border-slate-200 pt-5 pb-2 text-xs text-slate-500">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Dataset:{' '}
              <a
                href="https://www.openml.org/d/1597"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-slate-900"
              >
                Worldline &amp; ULB
              </a>
            </p>
            <p>
              Educational demo only. Do not upload real customer or payment-card
              data.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
