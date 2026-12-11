import { formatDuration, initials, timeAgo } from './format.js';

describe('formatDuration', () => {
  it.each([
    [0, '0m'],
    [45, '45m'],
    [60, '1h'],
    [135, '2h 15m'],
    [1440, '1d'],
    [1500, '1d 1h'],
  ])('%i minutes -> %s', (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected);
  });

  it('shows a dash when there is no value yet (e.g. no resolved incidents)', () => {
    expect(formatDuration(null)).toBe('—');
  });

  it('never shows negative durations (clock skew)', () => {
    expect(formatDuration(-5)).toBe('0m');
  });
});

describe('timeAgo', () => {
  const now = new Date('2026-12-11T12:00:00Z');
  it.each([
    ['2026-12-11T11:59:40Z', 'just now'],
    ['2026-12-11T11:55:00Z', '5m ago'],
    ['2026-12-11T09:00:00Z', '3h ago'],
    ['2026-12-09T12:00:00Z', '2d ago'],
  ])('%s -> %s', (date, expected) => {
    expect(timeAgo(date, now)).toBe(expected);
  });
});

describe('initials', () => {
  it('uses the first letters of up to two words', () => {
    expect(initials('Alice Chen')).toBe('AC');
    expect(initials('alice')).toBe('A');
    expect(initials('Mary Jane Watson')).toBe('MJ');
  });
});
