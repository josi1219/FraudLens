const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const wholeUsdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const integerFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'UTC',
});

export function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '—';
  }
  const normalized = Object.is(amount, -0) ? 0 : amount;
  return usdFormatter.format(normalized);
}

export function formatWholeMoney(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '—';
  }
  const normalized = Object.is(amount, -0) ? 0 : amount;
  return wholeUsdFormatter.format(normalized);
}

export function formatPercent(
  ratio: number | null | undefined,
  decimals = 2,
): string {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) {
    return '—';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(ratio);
}

export function formatProbability(probability: number, decimals = 2): string {
  if (!Number.isFinite(probability)) {
    return '—';
  }
  return probability.toFixed(decimals);
}

export function formatDecimal(value: number, decimals = 3): string {
  if (!Number.isFinite(value)) {
    return '—';
  }
  const fixed = value.toFixed(decimals);
  const zeroPattern = `-${(0).toFixed(decimals)}`;
  return fixed === zeroPattern ? (0).toFixed(decimals) : fixed;
}

export function formatSignedNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) {
    return '—';
  }
  const clean = formatDecimal(value, decimals);
  const numeric = Number(clean);
  if (numeric > 0) {
    return `+${clean}`;
  }
  return clean;
}

export function formatInteger(value: number): string {
  if (!Number.isFinite(value)) {
    return '—';
  }
  return integerFormatter.format(Math.round(value));
}

export function formatElapsedTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '—';
  }
  const wholeSeconds = Math.floor(seconds);
  const day = Math.floor(wholeSeconds / 86_400) + 1;
  const remainder = wholeSeconds % 86_400;
  const hours = Math.floor(remainder / 3_600);
  const minutes = Math.floor((remainder % 3_600) / 60);
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  return `Day ${day} ${hh}:${mm}`;
}

export function formatFeatureValue(feature: string, value: number): string {
  if (feature === 'Amount') {
    return formatMoney(value);
  }
  if (feature === 'Time') {
    return formatElapsedTime(value);
  }
  if (feature === 'hour_of_day') {
    return formatInteger(value);
  }
  return formatDecimal(value, 2);
}

export function formatUtcDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return `${dateTimeFormatter.format(date)} UTC`;
}
