const months = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];

export function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function label(value) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function rowKey(row) {
  if (![row?.programme, row?.semester, row?.paperCode].every(hasText)) return null;
  return JSON.stringify([label(row.programme), label(row.semester), row.paperCode.trim()]);
}

export function examDate(value) {
  if (!hasText(value)) return null;
  const text = label(value);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const english = /^(\d{1,2}) ([a-z]+) (\d{4})$/.exec(text);
  if (!iso && !english) return null;

  const year = iso ? iso[1] : english[3];
  const month = iso ? Number(iso[2]) : months.indexOf(english[2]) + 1;
  const day = Number(iso ? iso[3] : english[1]);
  if (year === '0000' || month < 1 || month > 12 || day < 1) return null;
  const lastDay = new Date(year + '-01-01T00:00:00Z');
  lastDay.setUTCMonth(month, 0);
  if (day > lastDay.getUTCDate()) return null;
  return [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}

export function startMinute(value) {
  if (!hasText(value)) return null;
  const match = /^(\d{1,2}):([0-5]\d) ?(am|pm|\(24h\)|24h)?$/.exec(label(value));
  if (!match) return null;
  let hour = Number(match[1]);
  const suffix = match[3];
  if (suffix === 'am' || suffix === 'pm') {
    if (hour < 1 || hour > 12) return null;
    hour = hour % 12 + (suffix === 'pm' ? 12 : 0);
  } else if (hour > 23 || (!suffix && hour >= 1 && hour <= 12)) {
    return null;
  }
  return hour * 60 + Number(match[2]);
}

export function timestamp(value) {
  if (!hasText(value)) return NaN;
  const parts = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(value);
  return parts && examDate(parts[1]) ? Date.parse(value) : NaN;
}
