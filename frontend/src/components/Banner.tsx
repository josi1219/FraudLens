import { AlertTriangle, Clock, Info, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

type BannerVariant = 'warning' | 'info' | 'error';

interface BannerProps {
  variant: BannerVariant;
  title: string;
  children?: ReactNode;
  role?: 'status' | 'alert';
  testId?: string;
}

const VARIANT_CLASSES: Record<BannerVariant, string> = {
  warning: 'border-amber-200 bg-amber-50 text-amber-950',
  info: 'border-indigo-200 bg-indigo-50 text-indigo-950',
  error: 'border-rose-200 bg-rose-50 text-rose-950',
};

const ICON_CLASSES: Record<BannerVariant, string> = {
  warning: 'text-amber-600',
  info: 'text-indigo-700',
  error: 'text-rose-600',
};

function BannerIcon({ variant }: { variant: BannerVariant }) {
  const iconClass = `h-4 w-4 shrink-0 ${ICON_CLASSES[variant]}`;
  if (variant === 'warning') {
    return <AlertTriangle className={iconClass} aria-hidden="true" />;
  }
  if (variant === 'error') {
    return <XCircle className={iconClass} aria-hidden="true" />;
  }
  return <Info className={iconClass} aria-hidden="true" />;
}

export function Banner({
  variant,
  title,
  children,
  role = 'status',
  testId,
}: BannerProps) {
  return (
    <div
      role={role}
      aria-live={role === 'alert' ? 'assertive' : 'polite'}
      data-testid={testId}
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${VARIANT_CLASSES[variant]}`}
    >
      <div className="mt-0.5">
        {variant === 'info' ? (
          <Clock
            className={`h-4 w-4 shrink-0 ${ICON_CLASSES[variant]}`}
            aria-hidden="true"
          />
        ) : (
          <BannerIcon variant={variant} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-medium leading-snug">{title}</p>
        {children ? (
          <div className="mt-0.5 text-xs opacity-90">{children}</div>
        ) : null}
      </div>
    </div>
  );
}
