// scripts/wpDump.ts
//
// Minimal, dependency-free parser for mysqldump output. Handles the subset
// produced by UpdraftPlus: CREATE TABLE schemas plus INSERT statements with
// MySQL string escapes, NULL, numbers and hex literals.

export type SqlValue = string | number | null;

export interface DumpTable {
  name: string;
  columns: string[];
  rows: Record<string, SqlValue>[];
}

function unescape(value: string): string {
  switch (value) {
    case '0': return '\0';
    case "'": return "'";
    case '"': return '"';
    case 'b': return '\b';
    case 'n': return '\n';
    case 'r': return '\r';
    case 't': return '\t';
    case 'Z': return '\x1a';
    case '\\': return '\\';
    case '%': return '%';
    case '_': return '_';
    default: return value;
  }
}

function parseValue(sql: string, start: number): { value: SqlValue; next: number } {
  let i = start;
  const length = sql.length;

  if (sql.startsWith('_binary', i)) {
    i += 7;
    while (i < length && /\s/.test(sql[i])) i += 1;
  }

  if (sql[i] === "'" || sql[i] === '"') {
    const quote = sql[i];
    i += 1;
    let buffer = '';
    while (i < length) {
      const char = sql[i];
      if (char === '\\') {
        buffer += unescape(sql[i + 1] ?? '');
        i += 2;
        continue;
      }
      if (char === quote) {
        if (sql[i + 1] === quote) {
          buffer += quote;
          i += 2;
          continue;
        }
        i += 1;
        break;
      }
      buffer += char;
      i += 1;
    }
    return { value: buffer, next: i };
  }

  if (sql.startsWith('NULL', i)) return { value: null, next: i + 4 };

  // Number, hex literal, or bare token.
  let end = i;
  while (end < length && sql[end] !== ',' && sql[end] !== ')') end += 1;
  const raw = sql.slice(i, end).trim();
  if (/^0x[0-9a-f]+$/i.test(raw)) {
    const bytes = Buffer.from(raw.slice(2), 'hex');
    return { value: bytes.toString('latin1'), next: end };
  }
  const number = Number(raw);
  return { value: raw !== '' && Number.isFinite(number) ? number : raw, next: end };
}

export function parseDump(sql: string, wanted: Set<string>): Map<string, DumpTable> {
  const schema = new Map<string, string[]>();
  const createPattern = /CREATE TABLE `([^`]+)` \(([\s\S]*?)\n\) ENGINE/g;
  let createMatch: RegExpExecArray | null;
  while ((createMatch = createPattern.exec(sql))) {
    const columns = [...createMatch[2].matchAll(/^\s*`([^`]+)`\s/gm)].map((match) => match[1]);
    schema.set(createMatch[1], columns);
  }

  const result = new Map<string, DumpTable>();
  for (const name of wanted) {
    result.set(name, { name, columns: schema.get(name) || [], rows: [] });
  }

  const insertPattern = /INSERT INTO `([^`]+)`(?: \(([^)]*)\))? VALUES /g;
  let insertMatch: RegExpExecArray | null;
  while ((insertMatch = insertPattern.exec(sql))) {
    const table = insertMatch[1];
    if (!wanted.has(table)) continue;

    const target = result.get(table)!;
    const columns = insertMatch[2]
      ? [...insertMatch[2].matchAll(/`([^`]+)`/g)].map((match) => match[1])
      : target.columns;

    let i = insertPattern.lastIndex;
    while (i < sql.length) {
      while (i < sql.length && /[\s,]/.test(sql[i])) i += 1;
      if (sql[i] === ';') {
        i += 1;
        break;
      }
      if (sql[i] !== '(') break;
      i += 1;

      const values: SqlValue[] = [];
      while (i < sql.length) {
        while (i < sql.length && /\s/.test(sql[i])) i += 1;
        if (sql[i] === ')') {
          i += 1;
          break;
        }
        if (sql[i] === ',') {
          i += 1;
          continue;
        }
        const parsed = parseValue(sql, i);
        values.push(parsed.value);
        i = parsed.next;
      }

      const row: Record<string, SqlValue> = {};
      columns.forEach((column, index) => {
        row[column] = values[index] ?? null;
      });
      target.rows.push(row);
    }
    insertPattern.lastIndex = i;
  }

  return result;
}

/** Parses a PHP-serialized value into JS (used by usermeta / options). */
export function unserializePhp(raw: SqlValue): unknown {
  if (typeof raw !== 'string' || !raw) return raw;
  let index = 0;
  // PHP counts string length in UTF-8 bytes, while JS indexes UTF-16 code
  // units. Consume exactly `length` bytes so emoji / accented text can't drift
  // the parser out of sync.
  function read(length: number): string {
    let out = '';
    let bytes = 0;
    while (bytes < length && index < raw.length) {
      const codePoint = raw.codePointAt(index)!;
      const piece = codePoint > 0xffff ? raw.slice(index, index + 2) : raw[index];
      out += piece;
      bytes += Buffer.byteLength(piece, 'utf8');
      index += piece.length;
    }
    return out;
  }
  function parse(): unknown {
    const type = raw[index];
    index += 1;
    if (type === 'N') {
      index += 1;
      return null;
    }
    if (type === 'b') {
      index += 1;
      const value = read(1) === '1';
      index += 1;
      return value;
    }
    if (type === 'i') {
      index += 1;
      const end = raw.indexOf(';', index);
      const value = Number(raw.slice(index, end));
      index = end + 1;
      return value;
    }
    if (type === 'd') {
      index += 1;
      const end = raw.indexOf(';', index);
      const value = Number(raw.slice(index, end));
      index = end + 1;
      return value;
    }
    if (type === 's') {
      index += 1; // skip ':'
      const secondColon = raw.indexOf(':', index);
      const length = Number(raw.slice(index, secondColon));
      index = secondColon + 1;
      if (raw[index] === '"') index += 1; // opening quote
      const value = read(length);
      index += 2; // closing ";
      return value;
    }
    if (type === 'a') {
      index += 1;
      const colon = raw.indexOf(':', index);
      const count = Number(raw.slice(index, colon));
      index = colon + 2; // skip ":{"
      const out: Record<string, unknown> | unknown[] = {};
      const array: unknown[] = [];
      for (let n = 0; n < count; n += 1) {
        const key = parse();
        const value = parse();
        array.push(value);
        if (typeof key === 'number') out[String(key)] = value;
        else (out as Record<string, unknown>)[String(key)] = value;
      }
      index += 1; // }
      // Return a plain array when keys are sequential integers.
      const keys = Object.keys(out);
      const isSequential = keys.every((key, idx) => String(idx) === key);
      return isSequential ? array.slice(0, keys.length) : out;
    }
    return null;
  }
  try {
    return parse();
  } catch {
    return raw;
  }
}
