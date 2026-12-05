import { describe, expect, it } from 'vitest';
import {
  formatDecimal,
  formatElapsedTime,
  formatFeatureValue,
  formatInteger,
  formatMoney,
  formatPercent,
  formatProbability,
  formatSignedNumber,
  formatWholeMoney,
} from './format';

describe('formatMoney', () => {
  it('formats positive, zero, and negative USD amounts with two decimals', () => {
    expect(formatMoney(1250)).toBe('$1,250.00');
    expect(formatMoney(0)).toBe('$0.00');
    expect(formatMoney(-42.5)).toBe('-$42.50');
    expect(formatMoney(-0)).toBe('$0.00');
  });

  it('returns em dash for non-finite values', () => {
    expect(formatMoney(Number.NaN)).toBe('—');
    expect(formatMoney(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('formatWholeMoney', () => {
  it('formats rounded whole USD values without cents', () => {
    expect(formatWholeMoney(6433.32)).toBe('$6,433');
    expect(formatWholeMoney(5)).toBe('$5');
  });
});

describe('formatPercent', () => {
  it('formats ratios as percentages and handles nullables', () => {
    expect(formatPercent(0.0038)).toBe('0.38%');
    expect(formatPercent(0.315789)).toBe('31.58%');
    expect(formatPercent(1)).toBe('100.00%');
    expect(formatPercent(0.5, 1)).toBe('50.0%');
    expect(formatPercent(null)).toBe('—');
    expect(formatPercent(undefined)).toBe('—');
  });
});

describe('formatProbability', () => {
  it('formats probabilities to two decimals by default', () => {
    expect(formatProbability(0.91)).toBe('0.91');
    expect(formatProbability(0.974)).toBe('0.97');
    expect(formatProbability(0.22, 1)).toBe('0.2');
    expect(formatProbability(Number.NaN)).toBe('—');
  });
});

describe('formatDecimal and formatSignedNumber', () => {
  it('formats fixed decimals and signed log-odds values', () => {
    expect(formatDecimal(0.78, 3)).toBe('0.780');
    expect(formatDecimal(0.0004, 4)).toBe('0.0004');
    expect(formatDecimal(-0.001, 2)).toBe('0.00');
    expect(formatSignedNumber(3.41)).toBe('+3.41');
    expect(formatSignedNumber(-0.18)).toBe('-0.18');
    expect(formatSignedNumber(0)).toBe('0.00');
    expect(formatSignedNumber(-0.001)).toBe('0.00');
  });
});

describe('formatInteger', () => {
  it('formats grouped integers', () => {
    expect(formatInteger(10000)).toBe('10,000');
    expect(formatInteger(38)).toBe('38');
  });
});

describe('formatElapsedTime', () => {
  it('converts elapsed seconds to Day N HH:MM format', () => {
    expect(formatElapsedTime(0)).toBe('Day 1 00:00');
    expect(formatElapsedTime(50580)).toBe('Day 1 14:03');
    expect(formatElapsedTime(41200)).toBe('Day 1 11:26');
    expect(formatElapsedTime(86399)).toBe('Day 1 23:59');
    expect(formatElapsedTime(86400)).toBe('Day 2 00:00');
    expect(formatElapsedTime(98213)).toBe('Day 2 03:16');
  });

  it('returns em dash for negative or non-finite seconds', () => {
    expect(formatElapsedTime(-1)).toBe('—');
    expect(formatElapsedTime(Number.NaN)).toBe('—');
  });
});

describe('formatFeatureValue', () => {
  it('formats Amount as USD, Time as elapsed time, and PCA features to 2 decimals', () => {
    expect(formatFeatureValue('Amount', 1250)).toBe('$1,250.00');
    expect(formatFeatureValue('Time', 50580)).toBe('Day 1 14:03');
    expect(formatFeatureValue('hour_of_day', 14)).toBe('14');
    expect(formatFeatureValue('V14', -9.523)).toBe('-9.52');
  });
});
