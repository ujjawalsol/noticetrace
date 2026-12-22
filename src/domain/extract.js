import { examDate, startMinute } from './normalize.js';

// Each token belongs to one page. Compare vertical centres to the first token
// of a band, never to a running average that can drift into the next row.
export function groupLines(tokens) {
  if (tokens.length > 6000) throw new Error('Too many text items');
  const lines = [];
  for (const token of [...tokens].sort((a, b) => a.y - b.y)) {
    if (!token.text.trim()) continue;
    const last = lines.at(-1);
    if (!last || token.y - last.y > Math.min(last.height, token.height) * 0.55) {
      lines.push({ y: token.y, height: token.height, parts: [token] });
    } else {
      last.parts.push(token);
    }
  }
  return lines.map(({ parts, y, height }) => {
    let text = '';
    const scores = [];
    for (const part of parts.sort((a, b) => a.x - b.x)) {
      if (text) text += ' ';
      const start = text.length;
      text += part.text.trim().replace(/\s+/g, ' ');
      if (Number.isFinite(part.confidence)) scores.push({ start, end: text.length, score: part.confidence });
    }
    return { text, y, height, scores };
  });
}

function confidence(line, value, start) {
  if (!value || !Number.isInteger(start) || start < 0) return null;
  const scores = line.scores.filter(word => word.start < start + value.length && word.end > start);
  return scores.length ? Math.min(...scores.map(word => word.score)) : null;
}

const datePattern = /\b(?:\d{4}-\d\d-\d\d|\d{1,2} [a-z]{3,9} \d{4}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4})\b/gi;
const timePattern = /\b\d{1,2}:\d\d(?: ?(?:am|pm|24h)\b| ?\(24h\))?(?!\d)/gi;
const codePattern = /^(?=[\w./-]*\d)(?:[A-Za-z][\w./-]*|\d[\w./-]{2,})$/;
const context = ['publisher', 'session', 'programme', 'semester'];

function header(lines, firstRow) {
  const found = [];
  const labels = {};
  for (const line of lines) {
    const { text } = line;
    if (text.length > 500) continue;
    // OCR can drop the separator dots. Only split an unlabelled line when
    // the institution suffix, month/year and semester anchor the boundaries.
    const plain = /^(.+? (?:Institute|University|College)) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4}) (.+?) Semester (\S+)$/i.exec(text);
    const parts = plain
      ? [plain[1], plain[2] + ' ' + plain[3], plain[4], 'Semester ' + plain[5]]
      : text.split(/\s*[·•|]\s*/);
    if (parts.length === 4 && /^semester\s+/i.test(parts[3])) {
      parts[3] = parts[3].replace(/^semester\s+/i, '');
      if (line.y >= firstRow) return {};
      let cursor = 0;
      found.push(Object.fromEntries(context.map((name, i) => {
        const value = parts[i];
        const start = name === 'semester' ? text.length - value.length : text.indexOf(value, cursor);
        cursor = start + value.length;
        return [name, { value, confidence: confidence(line, value, start) }];
      })));
    } else {
      const match = /^(Institution|University|Session|Programme|Semester)\s*:\s*(.+)$/i.exec(text);
      if (!match) continue;
      const field = /institution|university/i.test(match[1]) ? 'publisher' : match[1].toLowerCase();
      if (labels[field] || line.y >= firstRow) return {};
      labels[field] = { value: match[2], confidence: confidence(line, match[2], text.length - match[2].length) };
    }
  }
  if (Object.keys(labels).length) found.push(labels);
  return found.length === 1 ? found[0] : {};
}

function readRow(line) {
  const dates = [...line.text.matchAll(datePattern)];
  const times = [...line.text.matchAll(timePattern)];
  // Mask schedule cells without shifting the original OCR word offsets.
  const mask = match => ' '.repeat(match.length);
  const other = line.text.replace(datePattern, mask).replace(timePattern, mask);
  const codes = [...other.matchAll(/\S+/g)].filter(match => codePattern.test(match[0]));
  if (!times.length && !dates.length) return null;
  if ((!times.length || !dates.length) && !codePattern.test(line.text.split(' ')[0])) return null;
  const range = times.length === 2 && /^(?:-|–|—|to)$/i.test(
    line.text.slice(times[0].index + times[0][0].length, times[1].index).trim()
  );
  const multiple = codes.length > 1 || dates.length > 1 || (times.length > 1 && !range);
  const paperCode = multiple ? '' : codes[0]?.[0] ?? '';
  const dateText = multiple ? '' : dates[0]?.[0] ?? '';
  // Keep explicit time ranges, but never silently drop an alternate suffix
  // such as "AM/PM" or "PM or AM" from a single time.
  const first = times[0];
  const conflictingCue = first && /(?:am|pm)$/i.test(first[0]) &&
    /^\s*(?:[/|,–—-]|or)?\s*[ap]\.?m\b/i.test(line.text.slice(first.index + first[0].length));
  const startText = multiple || conflictingCue ? '' : first?.[0] ?? '';
  return {
    ...line, paperCode, dateText, startText,
    offsets: { paperCode: codes[0]?.index, dateText: dates[0]?.index, startText: times[0]?.index },
    ambiguous: !paperCode || !examDate(dateText) || startMinute(startText) === null,
  };
}

export function extractPage(tokens) {
  const lines = groupLines(tokens);
  const rows = lines.filter(line => line.text.length <= 500).map(readRow).filter(Boolean);
  if (rows.length > 100) throw new Error('Too many possible rows');
  return { rows, header: header(lines, rows[0]?.y ?? Infinity) };
}

// Never use the registry or a previous selection to fill gaps in the page.
export function proposedFields(page, row) {
  const fields = {};
  for (const field of [...context, 'paperCode', 'dateText', 'startText']) {
    const isHeader = context.includes(field);
    const source = isHeader ? page.header[field] : row;
    const proposal = (isHeader ? source?.value : row?.[field]) || '';
    fields[field] = {
      proposal, value: proposal,
      confidence: isHeader ? source?.confidence ?? null : confidence(row, proposal, row?.offsets?.[field]),
      review: 'pending', region: isHeader ? 'header' : 'row',
    };
  }
  return fields;
}
