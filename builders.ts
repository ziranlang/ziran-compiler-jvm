// StringBuilder, StringBuffer and the text of a number.

export function $builderDecimal(n: number): string {
  if (n === 0) return 1 / n < 0 ? "-0.0" : "0.0";
  if (!Number.isFinite(n)) return String(n);
  const sign = n < 0 ? "-" : "";
  const value = n < 0 ? -n : n;
  let s = String(value);
  if (value < 1e-321 && s.indexOf(".") < 0) s = value.toExponential(1);
  if (value >= 0.001 && value < 10000000) return sign + s + (value % 1 === 0 ? ".0" : "");
  const e = s.indexOf("e");
  let exp = e < 0 ? 0 : Number(s.substring(e + 1));
  if (e >= 0) s = s.substring(0, e);
  let dot = s.indexOf(".");
  if (dot < 0) dot = s.length;
  else s = s.substring(0, dot) + s.substring(dot + 1);
  exp += dot - 1;
  while (s.length > 1 && s.startsWith("0")) {
    s = s.substring(1);
    exp--;
  }
  while (s.length > 1 && s.endsWith("0")) s = s.substring(0, s.length - 1);
  return sign + s.charAt(0) + "." + (s.length === 1 ? "0" : s.substring(1)) + "E" + exp;
}
export function $builderText(v: any): string {
  if (Array.isArray(v)) {
    let s = "";
    for (let i = 0; i < v.length; i++) s += String.fromCharCode(v[i]);
    return s;
  }
  if (v instanceof $Builder) return v.toString();
  return String(v);
}
export function $builderPoint(n: number): string {
  if (n < 0 || n > 1114111) throw new Error("IllegalArgumentException");
  if (n < 65536) return String.fromCharCode(n);
  n -= 65536;
  return String.fromCharCode(55296 + (n >> 10), 56320 + (n & 1023));
}
export class $Builder {
  /** The characters, unless UNITS holds newer ones. */
  text: string = "";
  units: Uint16Array | null = null;
  cap: number = 16;
  get s(): string {
    if (this.units !== null) {
      const units = this.units;
      let s = "";
      for (let k = 0; k < units.length; k += 1024)
        s += String.fromCharCode(...units.subarray(k, k + 1024));
      this.text = s;
      this.units = null;
    }
    return this.text;
  }
  set s(v: string) {
    this.text = v;
    this.units = null;
  }
  get $javaName(): string {
    return "java.lang.StringBuilder";
  }
  constructor(v: any = "") {
    if (v === null) throw new Error("NullPointerException");
    if (typeof v === "number") {
      if (v < 0) throw new Error("NegativeArraySizeException");
      this.cap = v;
    } else {
      this.s = $builderText(v);
      this.cap += this.s.length;
    }
  }
  toString(): string {
    return this.s;
  }
  length(): number {
    return this.text.length;
  }
  capacity(): number {
    return this.cap;
  }
  ensureCapacity(n: number) {
    if (n > this.cap) {
      this.cap = this.cap * 2 + 2;
      if (this.cap < n) this.cap = n;
    }
  }
  trimToSize() {
    this.cap = this.s.length;
  }
  check(a: number, b: number) {
    if (a < 0 || b < a || b > this.s.length)
      throw new Error(
        "StringIndexOutOfBoundsException: Range [" +
          a +
          ", " +
          b +
          ") out of bounds for " +
          "length " +
          this.s.length
      );
  }
  at(i: number) {
    if (i < 0 || i >= this.text.length)
      throw new Error(
        "StringIndexOutOfBoundsException: Index " +
          i +
          " out of bounds for length " +
          this.text.length
      );
  }
  substring(a: number, b: number = this.s.length): string {
    this.check(a, b);
    return this.s.substring(a, b);
  }
  subSequence(a: number, b: number): string {
    return this.substring(a, b);
  }
  charAt(i: number): number {
    this.at(i);
    return this.units !== null ? this.units[i] : this.text.charCodeAt(i);
  }
  getChars(a: number, b: number, d: number[], p: number) {
    this.check(a, b);
    if (p < 0 || p + b - a > d.length) throw new Error("IndexOutOfBoundsException");
    for (let i = a; i < b; i++) d[p + i - a] = this.s.charCodeAt(i);
  }
  compareTo(v: $Builder): number {
    let t = v.toString();
    for (let i = 0; i < this.s.length && i < t.length; i++) {
      let d = this.s.charCodeAt(i) - t.charCodeAt(i);
      if (d !== 0) return d;
    }
    return this.s.length - t.length;
  }
  indexOf(v: string, i: number = 0): number {
    return this.s.indexOf(v, i);
  }
  lastIndexOf(v: string, i: number = this.s.length): number {
    if (i < 0) return -1;
    return this.s.lastIndexOf(v, i);
  }
  replace(a: number, b: number, v: string): $Builder {
    if (b > this.s.length) b = this.s.length;
    this.check(a, b);
    if (v === null) throw new Error("NullPointerException");
    this.ensureCapacity(this.s.length + a - b + v.length);
    this.s = this.s.substring(0, a) + v + this.s.substring(b);
    return this;
  }
  delete(a: number, b: number): $Builder {
    return this.replace(a, b, "");
  }
  deleteCharAt(i: number): $Builder {
    this.at(i);
    return this.replace(i, i + 1, "");
  }
  setCharAt(i: number, c: number) {
    this.at(i);
    if (this.text.length < 64) {
      this.text = this.text.substring(0, i) + String.fromCharCode(c) + this.text.substring(i + 1);
    } else {
      /* A loop often sets one character after the other. */
      if (this.units === null) {
        const units = new Uint16Array(this.text.length);
        for (let k = 0; k < units.length; k++) units[k] = this.text.charCodeAt(k);
        this.units = units;
      }
      this.units[i] = c;
    }
  }
  setLength(n: number) {
    if (n < 0) throw new Error("StringIndexOutOfBoundsException: String index out of range: " + n);
    this.ensureCapacity(n);
    if (n < this.s.length) this.s = this.s.substring(0, n);
    else this.s += String.fromCharCode(0).repeat(n - this.s.length);
  }
  insert(i: number, v: any, a?: number, b?: number): $Builder {
    let s = $builderText(v);
    if (a !== undefined && b !== undefined) {
      let end = Array.isArray(v) ? a + b : b;
      if (a < 0 || end < a || end > s.length) throw new Error("IndexOutOfBoundsException");
      s = s.substring(a, end);
    }
    this.check(i, this.s.length);
    return this.replace(i, i, s);
  }
  append(v: any, a?: number, b?: number): $Builder {
    if (a !== undefined) return this.insert(this.s.length, v, a, b);
    if (this.units !== null) this.s = this.s;
    this.text += typeof v === "string" ? v : $builderText(v);
    if (this.text.length > this.cap) this.ensureCapacity(this.text.length);
    return this;
  }
  appendCodePoint(c: number): $Builder {
    return this.append($builderPoint(c));
  }
  repeat(v: any, n: number): $Builder {
    if (n < 0) throw new Error("IllegalArgumentException");
    let s = typeof v === "number" ? $builderPoint(v) : $builderText(v);
    return this.append(s.repeat(n));
  }
  pair(i: number): boolean {
    if (i < 0 || i + 1 >= this.s.length) return false;
    let a = this.s.charCodeAt(i),
      b = this.s.charCodeAt(i + 1);
    return a >= 55296 && a < 56320 && b >= 56320 && b < 57344;
  }
  codePointAt(i: number): number {
    let a = this.charAt(i);
    return this.pair(i) ? 65536 + (a - 55296) * 1024 + this.s.charCodeAt(i + 1) - 56320 : a;
  }
  codePointBefore(i: number): number {
    return this.pair(i - 2) ? this.codePointAt(i - 2) : this.charAt(i - 1);
  }
  codePointCount(a: number, b: number): number {
    this.check(a, b);
    let n = 0;
    while (a < b) {
      n++;
      a += a + 1 < b && this.pair(a) ? 2 : 1;
    }
    return n;
  }
  offsetByCodePoints(i: number, n: number): number {
    this.check(i, i);
    while (n > 0) {
      i += this.pair(i) ? 2 : 1;
      n--;
      this.check(i, i);
    }
    while (n < 0) {
      i -= this.pair(i - 2) ? 2 : 1;
      n++;
      this.check(i, i);
    }
    return i;
  }
  reverse(): $Builder {
    let r = "",
      i = this.s.length;
    while (i > 0) {
      let k = i - (this.pair(i - 2) ? 2 : 1);
      r += this.s.substring(k, i);
      i = k;
    }
    this.s = r;
    return this;
  }
}

/** StringBuffer, which only differs by its name: a program has one thread at a time. */
export class $Buffer extends $Builder {
  get $javaName(): string {
    return "java.lang.StringBuffer";
  }
}
