// The methods of String that have no counterpart in TypeScript.
import { $Builder, $builderDecimal, $builderPoint, $builderText } from "./builders.ts";
import { $Pipeline } from "./pipelines.ts";

export function $charUnit(s: any, i: number): number {
  return Array.isArray(s) ? s[i] : typeof s === "string" ? s.charCodeAt(i) : s.charAt(i);
}
export function $javaPoint(s: any, i: number, end: number): number {
  const a = $charUnit(s, i);
  if (a >= 55296 && a < 56320 && i + 1 < end) {
    const b = $charUnit(s, i + 1);
    if (b >= 56320 && b < 57344) return (a - 55296) * 1024 + b + 9216;
  }
  return a;
}
export function $javaPrevious(s: any, start: number, i: number): number {
  const low = $charUnit(s, (i - 1) | 0);
  if (low >= 56320 && low < 57344 && i - start >= 2) {
    const high = $charUnit(s, i - 2);
    if (high >= 55296 && high < 56320) return i - 2;
  }
  return i - 1;
}
export function $javaSpace(c: number): boolean {
  return (
    c === 32 ||
    c === 160 ||
    c === 5760 ||
    (c >= 8192 && c <= 8202) ||
    c === 8232 ||
    c === 8233 ||
    c === 8239 ||
    c === 8287 ||
    c === 12288
  );
}
export function $javaWhitespace(c: number): boolean {
  return (
    (c >= 9 && c <= 13) ||
    (c >= 28 && c <= 31) ||
    ($javaSpace(c) && c !== 160 && c !== 8199 && c !== 8239)
  );
}
export function $characterOp(op: string, ...args: any[]): any {
  const x = args[0];
  const y = args[1];
  const z = args[2];
  if (op === "isValidCodePoint") return x >= 0 && x <= 1114111;
  if (op === "isBmpCodePoint") return x >= 0 && x < 65536;
  if (op === "isSupplementaryCodePoint") return x >= 65536 && x <= 1114111;
  if (op === "isSurrogate") return x >= 55296 && x < 57344;
  if (op === "isHighSurrogate") return x >= 55296 && x < 56320;
  if (op === "isLowSurrogate") return x >= 56320 && x < 57344;
  if (op === "isSurrogatePair") return x >= 55296 && x < 56320 && y >= 56320 && y < 57344;
  if (op === "isWhitespace") return $javaWhitespace(x);
  if (op === "isSpaceChar") return $javaSpace(x);
  if (op === "isSpace") return x === 32 || (x >= 9 && x <= 13 && x !== 11);
  if (op === "isISOControl") return (x >= 0 && x <= 31) || (x >= 127 && x <= 159);
  if (op === "charCount") return x >= 65536 ? 2 : 1;
  if (op === "highSurrogate") return ((x >>> 10) + 55232) & 65535;
  if (op === "lowSurrogate") return 56320 + (x & 1023);
  if (op === "toCodePoint") return (x - 55296) * 1024 + y + 9216;
  if (op === "forDigit") return x < 0 || x >= y || y < 2 || y > 36 ? 0 : x < 10 ? x + 48 : x + 87;
  if (op === "toChars") {
    if (x < 0 || x > 1114111) throw new Error("IllegalArgumentException");
    const a = x < 65536 ? [x] : [55232 + (x >>> 10), 56320 + (x & 1023)];
    if (args.length === 1) return a;
    if (z < 0 || z + a.length > y.length) throw new Error("IndexOutOfBoundsException");
    for (let i = 0; i < a.length; i++) y[z + i] = a[i];
    return a.length;
  }
  const array = Array.isArray(x);
  const len = array || typeof x === "string" ? x.length : x.length();
  if (op === "codePointAt") {
    const end = args.length === 3 ? z : len;
    if (y < 0 || y >= end || end > len) throw new Error("IndexOutOfBoundsException");
    return $javaPoint(x, y, end);
  }
  if (op === "codePointBefore") {
    const start = args.length === 3 ? z : 0;
    if (start < 0 || y <= start || y > len) throw new Error("IndexOutOfBoundsException");
    return $javaPoint(x, $javaPrevious(x, start, y), y);
  }
  if (op === "codePointCount") {
    const end = array ? y + z : z;
    if (y < 0 || end < y || end > len) throw new Error("IndexOutOfBoundsException");
    let n = 0;
    for (let i = y; i < end; i += $javaPoint(x, i, end) > 65535 ? 2 : 1) n++;
    return n;
  }
  const start = array ? y : 0;
  const end = array ? y + z : len;
  let i = array ? args[3] : y;
  let n = array ? args[4] : z;
  if (start < 0 || end > len || i < start || i > end) throw new Error("IndexOutOfBoundsException");
  while (n < 0) {
    if (i <= start) throw new Error("IndexOutOfBoundsException");
    i = $javaPrevious(x, start, i);
    n++;
  }
  while (n > 0) {
    if (i >= end) throw new Error("IndexOutOfBoundsException");
    i += $javaPoint(x, i, end) > 65535 ? 2 : 1;
    n--;
  }
  return i;
}
export function $stringEncoding(name: any): number {
  if (name === null) throw new Error("NullPointerException");
  const encoding = name.toString().toUpperCase();
  if (encoding === "UTF-8") return 8;
  const key = encoding.replaceAll("-", "").replaceAll("_", "").replaceAll(":", "");
  if (key === "UTF8" || key === "UNICODE11UTF8") return 8;
  if (key === "UTF16" || key === "UNICODE" || key === "UNICODEBIG") return 16;
  if (key === "UTF16BE" || key === "UNICODEBIGUNMARKED" || key === "XUTF16BE") return 17;
  if (key === "UTF16LE" || key === "UNICODELITTLEUNMARKED" || key === "XUTF16LE") return 18;
  if (key === "UTF32") return 32;
  if (key === "UTF32BE" || key === "XUTF32BE") return 33;
  if (key === "UTF32LE" || key === "XUTF32LE") return 34;
  if (key === "USASCII" || key === "ASCII" || key === "ISO646US" || key === "646" || key === "US")
    return 7;
  if (
    key === "ISO88591" ||
    key === "LATIN1" ||
    key === "L1" ||
    key === "CP819" ||
    key === "IBM819" ||
    key === "88591" ||
    key === "819" ||
    key === "CSISOLATIN1"
  )
    return 1;
  throw new Error("UnsupportedEncodingException: " + name);
}
export function $decodeString(data: number[], from: number, end: number, mode: number): string {
  let out = "";
  let i = from;
  if (mode >= 32) {
    let le = mode === 34;
    if (mode === 32 && i + 3 < end) {
      const m =
        (data[i] & 255) * 16777216 +
        ((data[i + 1] & 255) << 16) +
        ((data[i + 2] & 255) << 8) +
        (data[i + 3] & 255);
      if (m === 65279 || m === 4294836224) {
        le = m !== 65279;
        i += 4;
      }
    }
    for (; i + 3 < end; i += 4) {
      const c =
        (data[i + (le ? 3 : 0)] & 255) * 16777216 +
        ((data[i + (le ? 2 : 1)] & 255) << 16) +
        ((data[i + (le ? 1 : 2)] & 255) << 8) +
        (data[i + (le ? 0 : 3)] & 255);
      out += c > 1114111 || (c >= 55296 && c < 57344) ? "�" : $builderPoint(c);
    }
    return i < end ? out + "�" : out;
  }
  if (mode >= 16) {
    let le = mode === 18;
    if (mode === 16 && i + 1 < end) {
      const marker = ((data[i] & 255) << 8) | (data[i + 1] & 255);
      if (marker === 65279 || marker === 65534) {
        le = marker === 65534;
        i += 2;
      }
    }
    while (i + 1 < end) {
      const c = ((data[i + (le ? 1 : 0)] & 255) << 8) | (data[i + (le ? 0 : 1)] & 255);
      i += 2;
      if (c >= 55296 && c < 56320) {
        if (i + 1 >= end) {
          out += "�";
          i = end;
          break;
        }
        const d = ((data[i + (le ? 1 : 0)] & 255) << 8) | (data[i + (le ? 0 : 1)] & 255);
        i += 2;
        out += d >= 56320 && d < 57344 ? String.fromCharCode(c, d) : "�";
      } else out += c >= 56320 && c < 57344 ? "�" : String.fromCharCode(c);
    }
    return i < end ? out + "�" : out;
  }
  while (i < end) {
    const c = data[i++] & 255;
    if (c < 128 || mode === 1) {
      out += String.fromCharCode(c);
      continue;
    }
    if (mode === 7 || c < 194 || c > 244) {
      out += "�";
      continue;
    }
    const n = c < 224 ? 1 : c < 240 ? 2 : 3;
    let value = c & (63 >> n);
    let used = 0;
    while (used < n && i < end) {
      const d = data[i] & 255;
      if (
        d < 128 ||
        d >= 192 ||
        (used === 0 && ((c === 224 && d < 160) || (c === 240 && d < 144) || (c === 244 && d > 143)))
      )
        break;
      value = value * 64 + (d & 63);
      used++;
      i++;
    }
    out += used !== n || (value >= 55296 && value < 57344) ? "�" : $builderPoint(value);
  }
  return out;
}
export function $encodeString(s: string, mode: number): number[] {
  const a: number[] = [];
  if (mode >= 32) {
    for (let i = 0; i < s.length; i++) {
      let c = $javaPoint(s, i, s.length);
      if (c > 65535) i++;
      else if (c >= 55296 && c < 57344) c = 65533;
      const p = [0, c >> 16, (c << 16) >> 24, (c << 24) >> 24];
      if (mode === 34) p.reverse();
      a.push(...p);
    }
    return a;
  }
  if (mode >= 16) {
    if (mode === 16 && s.length) a.push(-2, -1);
    const le = mode === 18;
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (
        (c >= 55296 && c < 56320 && !($javaPoint(s, i, s.length) > 65535)) ||
        (c >= 56320 &&
          c < 57344 &&
          (i === 0 || s.charCodeAt(i - 1) < 55296 || s.charCodeAt(i - 1) >= 56320))
      )
        c = 65533;
      const high = (c << 16) >> 24;
      const low = (c << 24) >> 24;
      a.push(le ? low : high, le ? high : low);
    }
    return a;
  }
  for (let i = 0; i < s.length; i++) {
    const c = $javaPoint(s, i, s.length);
    if (c > 65535) i++;
    if (c < 128 || (mode === 1 && c < 256)) a.push(c);
    else if ((c >= 55296 && c < 57344) || mode !== 8) a.push(63);
    else {
      if (c < 2048) a.push(192 | (c >> 6));
      else {
        if (c < 65536) a.push(224 | (c >> 12));
        else a.push(240 | (c >> 18), 128 | ((c >> 12) & 63));
        a.push(128 | ((c >> 6) & 63));
      }
      a.push(128 | (c & 63));
    }
  }
  for (let i = 0; i < a.length; i++) a[i] = (a[i] << 24) >> 24;
  return a;
}
export function $stringFactory(op: string, ...a: any[]): any {
  const type = a.pop();
  const x = a[0];
  if (op === "compare") return new $Builder(x).compareTo(new $Builder(a[1]));
  if (op === "join") {
    if (x === null) throw new Error("NullPointerException");
    let parts = a.length === 2 && Array.isArray(a[1]) ? a[1] : a.slice(1);
    if (a.length === 2 && a[1] !== null && typeof a[1].iterator === "function") {
      parts = [];
      for (const i = a[1].iterator(); i.hasNext();) parts.push(i.next());
    }
    let result = "";
    for (let i = 0; i < parts.length; i++) {
      if (i) result += $builderText(x);
      result += $builderText(parts[i]);
    }
    return result;
  }
  if (!a.length) return "";
  if (x === null && op !== "valueOf") throw new Error("NullPointerException");
  if (type === "char") return String.fromCharCode(x);
  if (type === "float" || type === "double") return $builderDecimal(x);
  if (!Array.isArray(x)) return $builderText(x);
  const high =
    type === "byte[]" &&
    ((a.length === 2 && typeof a[1] === "number") || (a.length === 4 && typeof a[3] === "number"));
  const start = a.length >= 3 ? a[high ? 2 : 1] : 0;
  const end = a.length >= 3 ? start + a[high ? 3 : 2] : x.length;
  if (start < 0 || end < start || end > x.length)
    throw new Error("StringIndexOutOfBoundsException");
  if (type === "byte[]" && !high)
    return $decodeString(x, start, end, a.length % 2 === 0 ? $stringEncoding(a[a.length - 1]) : 8);
  let out = "";
  for (let i = start; i < end; i++)
    out +=
      type === "int[]"
        ? $builderPoint(x[i])
        : String.fromCharCode(high ? ((a[1] & 255) << 8) | (x[i] & 255) : x[i]);
  return out;
}
export function $stripBounds(s: string, trim: boolean): number[] {
  let i = 0;
  let j = s.length;
  while (i < j && (trim ? s.charCodeAt(i) <= 32 : $javaWhitespace(s.charCodeAt(i)))) i++;
  while (j > i && (trim ? s.charCodeAt(j - 1) <= 32 : $javaWhitespace(s.charCodeAt(j - 1)))) j--;
  return [i, j];
}
export function $stringLines(s: string): string[] {
  const lines: string[] = [];
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 10 || c === 13) {
      lines.push(s.substring(start, i));
      if (c === 13 && s.charCodeAt(i + 1) === 10) i++;
      start = i + 1;
    }
  }
  if (start < s.length) lines.push(s.substring(start));
  return lines;
}
export function $indentLines(s: string, op: string, n: number): string {
  const lines = $stringLines(s);
  let result = "";
  const strip = op === "stripIndent";
  const trailing = s.endsWith("\n") || s.endsWith("\r");
  let width = trailing ? 0 : s.length;
  if (strip && !trailing)
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const begin = $stripBounds(line, false)[0];
      if (begin < line.length || i + 1 === lines.length) width = Math.min(width, begin);
    }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const b = $stripBounds(line, false);
    if (strip) result += b[0] === line.length ? "" : line.substring(Math.min(width, b[0]), b[1]);
    else result += n > 0 ? " ".repeat(n) + line : line.substring(Math.min(-n, b[0]));
    if (!strip || trailing || i + 1 < lines.length) result += "\n";
  }
  return result;
}
export function $translateEscapes(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) !== 92) {
      out += s.charAt(i);
      continue;
    }
    i++;
    if (i >= s.length) throw new Error("IllegalArgumentException");
    let c = s.charCodeAt(i);
    if (c === 10) continue;
    if (c === 13) {
      if (s.charCodeAt(i + 1) === 10) i++;
      continue;
    }
    if (c >= 48 && c <= 55) {
      let n = c - 48;
      const limit = n <= 3 ? 2 : 1;
      for (let j = 0; j < limit && i + 1 < s.length; j++) {
        c = s.charCodeAt(i + 1);
        if (c < 48 || c > 55) break;
        n = n * 8 + c - 48;
        i++;
      }
      out += String.fromCharCode(n);
      continue;
    }
    const k = "btnfrs".indexOf(s.charAt(i));
    if (k >= 0) out += String.fromCharCode([8, 9, 10, 12, 13, 32][k]);
    else if (c === 34 || c === 39 || c === 92) out += s.charAt(i);
    else throw new Error("IllegalArgumentException");
  }
  return out;
}
export function $stringOp(op: string, value: any, ...a: any[]): any {
  if (value === null) throw new Error("NullPointerException");
  const s = typeof value === "string" ? value : value.toString();
  const x = a[0];
  const y = a[1];
  const z = a[2];
  if (op === "isEmpty") return s.length === 0;
  if (op === "intern") return s;
  if (op === "transform") return x.apply(s);
  if (op === "translateEscapes") return $translateEscapes(s);
  if (op === "regionMatches") {
    const i = a.length === 5 ? 1 : 0;
    const from = a[i];
    const other = a[i + 1];
    const start = a[i + 2];
    const n = a[i + 3];
    if (from < 0 || start < 0 || from + n > s.length || start + n > other.length) return false;
    if (n <= 0) return true;
    const left = s.substring(from, from + n);
    const right = other.substring(start, start + n);
    return i && x
      ? left.toUpperCase().toLowerCase() === right.toUpperCase().toLowerCase()
      : left === right;
  }
  if (op === "getBytes" && a.length < 4) return $encodeString(s, a.length ? $stringEncoding(x) : 8);
  if (op === "getChars" || op === "getBytes") {
    new $Builder(s).getChars(x, y, z, a[3]);
    if (op === "getBytes") for (let i = a[3]; i < a[3] + y - x; i++) z[i] = (z[i] << 24) >> 24;
    return;
  }
  if (op === "lines") return new $Pipeline("", "of", $stringLines(s));
  if (op === "indent" || op === "stripIndent") return $indentLines(s, op, a.length ? x : 0);
  if (op === "chars" || op === "codePoints") {
    const data: number[] = [];
    for (let i = 0; i < s.length; i++) {
      const c = op === "codePoints" ? $javaPoint(s, i, s.length) : s.charCodeAt(i);
      if (c > 65535) i++;
      data.push(c);
    }
    return new $Pipeline("Int", "of", data);
  }
  return a.length === 1 ? $characterOp(op, s, x) : $characterOp(op, s, x, y);
}
