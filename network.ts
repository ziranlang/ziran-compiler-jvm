// The values of java.net: addresses, URI and URL.
import { $builderPoint } from "./builders.ts";
import { $decodeString, $encodeString, $javaPoint, $javaSpace, $stringEncoding } from "./text.ts";

/** What a program sets: how a URL opens its connection, and the port of a packet without one. */
export const $network: { open: ((url: any) => any) | null; port: number } = { open: null, port: 0 };

export function $percent(v: number): string {
  const digits = "0123456789ABCDEF";
  return "%" + digits.charAt((v >>> 4) & 15) + digits.charAt(v & 15);
}
export function $uriQuote(s: string, allowed: string, encoding: number, ascii: boolean): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = $javaPoint(s, i, s.length);
    const text = s.substring(i, i + (c > 65535 ? 2 : 1));
    if (c > 65535) i++;
    if (
      (c >= 65 && c <= 90) ||
      (c >= 97 && c <= 122) ||
      (c >= 48 && c <= 57) ||
      allowed.indexOf(text) >= 0 ||
      (!ascii && c > 159 && !$javaSpace(c))
    )
      out += text;
    else if (c === 32 && allowed === ".-*_") out += "+";
    else {
      const bytes = $encodeString(text, encoding);
      for (let k = 0; k < bytes.length; k++) out += $percent(bytes[k]);
    }
  }
  return out;
}
export function $uriUnquote(s: any, form: boolean = false, encoding: number = 8): any {
  if (s === null) return null;
  let out = "";
  let i = 0;
  const hex = "0123456789abcdef";
  while (i < s.length) {
    if (s.charAt(i) !== "%") {
      out += form && s.charAt(i) === "+" ? " " : s.charAt(i);
      i++;
      continue;
    }
    const data: number[] = [];
    while (i < s.length && s.charAt(i) === "%") {
      if (i + 3 > s.length) throw new Error("IllegalArgumentException");
      const hi = hex.indexOf(s.charAt(i + 1).toLowerCase());
      const lo = hex.indexOf(s.charAt(i + 2).toLowerCase());
      if (hi < 0 || lo < 0) throw new Error("IllegalArgumentException");
      data.push(16 * hi + lo);
      i += 3;
    }
    out += $decodeString(data, 0, data.length, encoding);
  }
  return out;
}
export function $urlForm(encode: boolean, s: string, encoding: any = "UTF-8"): string {
  const mode = $stringEncoding(encoding);
  return encode ? $uriQuote(s, ".-*_", mode, true) : $uriUnquote(s, true, mode);
}
export function $uriPath(s: string): string {
  const parts = s.split("/");
  const out: string[] = [];
  let changed = false;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part || part === ".") {
      if ((i > 0 && i + 1 < parts.length) || part === ".") changed = true;
      continue;
    }
    if (part === ".." && out.length && out[out.length - 1] !== "..") {
      out.pop();
      changed = true;
    } else out.push(part);
  }
  if (!changed) return s;
  const absolute = s.startsWith("/");
  let result = (absolute ? "/" : "") + out.join("/");
  if (!absolute && out.length && out[0].indexOf(":") >= 0) result = "./" + result;
  if (
    result.length &&
    !result.endsWith("/") &&
    (s.endsWith("/") || s.endsWith("/.") || (s.endsWith("/..") && out[out.length - 1] !== ".."))
  )
    result += "/";
  return result;
}
export function $uriPart(prefix: string, s: any): string {
  return s === null ? "" : prefix + s;
}
export function $uriBuild(args: any[]): string {
  if (args.length === 1) return args[0];
  const scheme = args[0];
  const legal = "-_.!~*'();/?:@&=+$,[]";
  const base = scheme === null ? "" : scheme + ":";
  const fragment = args[args.length - 1];
  const tail = fragment === null ? "" : "#" + $uriQuote(fragment, legal, 8, false);
  if (args.length === 3) return base + $uriQuote(args[1], legal, 8, false) + tail;
  let authority = "";
  if (args.length === 5) {
    if (args[1] !== null) authority = "//" + $uriQuote(args[1], "-_.!~*'();:@&=+$,[]", 8, false);
  } else {
    const host = args.length === 4 ? args[1] : args[2];
    if (host !== null) {
      authority = "//";
      if (args.length === 7 && args[1] !== null)
        authority += $uriQuote(args[1], "-_.!~*'();:&=+$,", 8, false) + "@";
      authority += host.indexOf(":") >= 0 && !host.startsWith("[") ? "[" + host + "]" : host;
      if (args.length === 7 && args[3] !== -1) authority += ":" + args[3];
    }
  }
  const path = args.length === 7 ? args[4] : args[2];
  const query = args.length === 7 ? args[5] : args.length === 5 ? args[3] : null;
  if (base && path && !path.startsWith("/")) throw new Error("URISyntaxException");
  return (
    base +
    authority +
    (path === null ? "" : $uriQuote(path, "-_.!~*'();/:@&=+$,", 8, false)) +
    (query === null ? "" : "?" + $uriQuote(query, legal, 8, false)) +
    tail
  );
}
export function $validScheme(s: string): boolean {
  if (!s.length) return false;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) continue;
    if (!i || !((c >= 48 && c <= 57) || c === 43 || c === 45 || c === 46)) return false;
  }
  return true;
}
export function $uriCompare(a: any, b: any, fold: boolean): number {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  let escaped = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const left = a.charAt(i);
    const right = b.charAt(i);
    const x = fold || escaped ? left.toLowerCase() : left;
    const y = fold || escaped ? right.toLowerCase() : right;
    if (x !== y) return x.charCodeAt(0) - y.charCodeAt(0);
    if (left === "%") escaped = 2;
    else if (escaped) escaped--;
  }
  return a.length - b.length;
}
export class $JavaURI {
  text: string = "";
  scheme: any = null;
  auth: any = null;
  user: any = null;
  host: any = null;
  port: number = -1;
  path: any = null;
  query: any = null;
  frag: any = null;
  ssp: string = "";
  get $javaName(): string {
    return "java.net.URI";
  }
  constructor(...args: any[]) {
    this.parse($uriBuild(args));
  }
  parse(raw: string): void {
    if (raw === null) throw new Error("NullPointerException");
    this.text = raw;
    const hash = raw.indexOf("#");
    if (hash >= 0) {
      this.frag = raw.substring(hash + 1);
      raw = raw.substring(0, hash);
    }
    for (let i = 0; i < this.text.length; i++) {
      const c = this.text.charAt(i);
      if (
        (c === "#" && i !== hash) ||
        c.charCodeAt(0) < 33 ||
        $javaSpace(c.charCodeAt(0)) ||
        '<>"{}|^`'.indexOf(c) >= 0 ||
        c.charCodeAt(0) === 92
      )
        throw new Error("URISyntaxException");
      if (c === "%") $uriUnquote(this.text.substring(i, i + 3));
    }
    const colon = raw.indexOf(":");
    const slash = raw.indexOf("/");
    const mark = raw.indexOf("?");
    if (colon >= 0 && (slash < 0 || slash > colon) && (mark < 0 || mark > colon)) {
      this.scheme = raw.substring(0, colon);
      if (!$validScheme(this.scheme)) throw new Error("URISyntaxException");
      raw = raw.substring(colon + 1);
      if (!raw.length) throw new Error("URISyntaxException");
    }
    this.ssp = raw;
    if (this.scheme !== null && !raw.startsWith("/")) return;
    const q = raw.indexOf("?");
    if (q >= 0) {
      this.query = raw.substring(q + 1);
      raw = raw.substring(0, q);
    }
    if (raw.startsWith("//")) {
      let cut = raw.indexOf("/", 2);
      if (cut < 0) cut = raw.length;
      if (cut > 2) this.auth = raw.substring(2, cut);
      else if (raw.length === 2 && this.query === null && this.frag === null)
        throw new Error("URISyntaxException");
      raw = raw.substring(cut);
    }
    this.path = raw;
    if (this.auth === null) return;
    const at = this.auth.indexOf("@");
    let host = this.auth.substring(at + 1);
    const sep = host.lastIndexOf(":");
    let port = -1;
    if (sep >= 0 && sep > host.lastIndexOf("]")) {
      const digits = host.substring(sep + 1);
      if (digits.length) {
        port = 0;
        for (let i = 0; i < digits.length; i++) {
          const c = digits.charCodeAt(i) - 48;
          if (c < 0 || c > 9) return;
          port = port * 10 + c;
          if (port > 2147483647) return;
        }
      }
      host = host.substring(0, sep);
    }
    if (!host.length) return;
    if (host.startsWith("[")) {
      if (!host.endsWith("]") || host.indexOf(":") < 0) throw new Error("URISyntaxException");
    } else {
      for (let i = 0; i < host.length; i++) {
        const c = host.charCodeAt(i);
        if (!(
          c === 45 ||
          c === 46 ||
          (c >= 48 && c <= 57) ||
          (c >= 65 && c <= 90) ||
          (c >= 97 && c <= 122)
        ))
          return;
      }
      if (
        host.startsWith("-") ||
        host.endsWith("-") ||
        host.startsWith(".") ||
        host.indexOf("..") >= 0
      )
        return;
    }
    if (at >= 0) this.user = this.auth.substring(0, at);
    this.host = host;
    this.port = port;
  }
  getScheme(): any {
    return this.scheme;
  }
  getRawSchemeSpecificPart(): string {
    return this.ssp;
  }
  getSchemeSpecificPart(): string {
    return $uriUnquote(this.ssp);
  }
  getRawAuthority(): any {
    return this.auth;
  }
  getAuthority(): any {
    return $uriUnquote(this.auth);
  }
  getRawUserInfo(): any {
    return this.user;
  }
  getUserInfo(): any {
    return $uriUnquote(this.user);
  }
  getHost(): any {
    return this.host;
  }
  getPort(): number {
    return this.port;
  }
  getPath(): any {
    return $uriUnquote(this.path);
  }
  getRawPath(): any {
    return this.path;
  }
  getRawQuery(): any {
    return this.query;
  }
  getQuery(): any {
    return $uriUnquote(this.query);
  }
  getRawFragment(): any {
    return this.frag;
  }
  getFragment(): any {
    return $uriUnquote(this.frag);
  }
  isAbsolute(): boolean {
    return this.scheme !== null;
  }
  isOpaque(): boolean {
    return this.path === null;
  }
  parseServerAuthority(): $JavaURI {
    if (this.auth !== null && this.host === null) throw new Error("URISyntaxException");
    return this;
  }
  toString(): string {
    return this.text;
  }
  toASCIIString(): string {
    let out = "";
    for (let i = 0; i < this.text.length; i++) {
      const c = $javaPoint(this.text, i, this.text.length);
      if (c < 128) out += this.text.charAt(i);
      else out += $uriQuote($builderPoint(c), "", 8, true);
      if (c >= 65536) i++;
    }
    return out;
  }
  base(): string {
    return (this.scheme === null ? "" : this.scheme + ":") + $uriPart("//", this.auth);
  }
  end(): string {
    return $uriPart("?", this.query) + $uriPart("#", this.frag);
  }
  normalize(): $JavaURI {
    if (this.isOpaque()) return this;
    const path = $uriPath(this.path);
    return path === this.path ? this : new $JavaURI(this.base() + path + this.end());
  }
  resolve(value: any): $JavaURI {
    const child = typeof value === "string" ? new $JavaURI(value) : value;
    if (this.isOpaque() || child.isAbsolute()) return child;
    if (child.auth !== null)
      return new $JavaURI((this.scheme === null ? "" : this.scheme + ":") + child.text);
    if (child.path === "" && child.query === null && child.frag !== null)
      return new $JavaURI(this.base() + this.path + $uriPart("?", this.query) + child.end());
    let path = child.path;
    if (!path.startsWith("/")) {
      const i = this.path.lastIndexOf("/");
      path = $uriPath((i < 0 && this.auth !== null ? "/" : this.path.substring(0, i + 1)) + path);
    }
    return new $JavaURI(this.base() + path + child.end());
  }
  relativize(child: $JavaURI): $JavaURI {
    if (
      this.isOpaque() ||
      child.isOpaque() ||
      $uriCompare(this.scheme, child.scheme, true) !== 0 ||
      $uriCompare(this.auth, child.auth, false) !== 0
    )
      return child;
    let path = $uriPath(this.path);
    const other = $uriPath(child.path);
    if (path !== other) {
      if (!path.endsWith("/")) path += "/";
      if (!other.startsWith(path)) return child;
    }
    return new $JavaURI(other.substring(path.length) + child.end());
  }
  compareTo(b: $JavaURI): number {
    let n = $uriCompare(this.scheme, b.scheme, true);
    if (n) return n;
    if (this.isOpaque() !== b.isOpaque()) return this.isOpaque() ? 1 : -1;
    if (this.isOpaque()) n = $uriCompare(this.ssp, b.ssp, false);
    else {
      if (this.host !== null && b.host !== null) {
        n = $uriCompare(this.user, b.user, false);
        if (!n) n = $uriCompare(this.host, b.host, true);
        if (!n) n = this.port - b.port;
      } else n = $uriCompare(this.auth, b.auth, false);
      if (!n) n = $uriCompare(this.path, b.path, false);
      if (!n) n = $uriCompare(this.query, b.query, false);
    }
    return n ? n : $uriCompare(this.frag, b.frag, false);
  }
  equals(b: any): boolean {
    return b instanceof $JavaURI && this.compareTo(b) === 0;
  }
  toURL(): any {
    if (!this.isAbsolute()) throw new Error("IllegalArgumentException");
    return new $JavaURL(this.text);
  }
}
export function $urlBad(message: string): never {
  throw { name: "MalformedURLException", message, cause: null } as any;
}
export function $urlOf(text: any): $JavaURI {
  if (text === null) $urlBad("null");
  return new $JavaURI(text.trim());
}
export class $JavaURL {
  openConnection(): any {
    if ($network.open === null) throw new Error("UnsupportedOperationException");
    return $network.open(this);
  }
  openStream(): any {
    return this.openConnection().getInputStream();
  }
  u: $JavaURI;
  protocol: string;
  get $javaName(): string {
    return "java.net.URL";
  }
  constructor(...args: any[]) {
    let uri: any = null;
    if (args.length === 1) uri = $urlOf(args[0]);
    else if (args[0] instanceof $JavaURL || args[0] === null) {
      if (args.length > 2 && args[2] !== null) throw new Error("Unsupported URLStreamHandler");
      uri = args[0] === null ? $urlOf(args[1]) : args[0].u.resolve(args[1].trim());
    } else {
      if (args.length > 4 && args[4] !== null) throw new Error("Unsupported URLStreamHandler");
      const port = args.length >= 4 ? args[2] : -1;
      if (port < -1) throw new Error("MalformedURLException");
      const host = args[1];
      const authority =
        host === null
          ? ""
          : "//" +
            (host.indexOf(":") >= 0 && !host.startsWith("[") ? "[" + host + "]" : host) +
            (port === -1 ? "" : ":" + port);
      uri = new $JavaURI(args[0] + ":" + authority + args[args.length >= 4 ? 3 : 2]);
    }
    if (uri.scheme === null) $urlBad("no protocol: " + uri);
    this.u = uri;
    this.protocol = uri.scheme.toLowerCase();
    if (
      this.protocol !== "http" &&
      this.protocol !== "https" &&
      this.protocol !== "file" &&
      this.protocol !== "ftp"
    )
      $urlBad("unknown protocol: " + this.protocol);
  }
  getProtocol(): string {
    return this.protocol;
  }
  getAuthority(): any {
    return this.u.auth;
  }
  getUserInfo(): any {
    return this.u.user;
  }
  getHost(): string {
    return this.u.host === null ? "" : this.u.host;
  }
  getPort(): number {
    return this.u.port;
  }
  getDefaultPort(): number {
    return this.protocol === "https"
      ? 443
      : this.protocol === "http"
        ? 80
        : this.protocol === "ftp"
          ? 21
          : -1;
  }
  getPath(): string {
    return this.u.isOpaque() ? this.u.ssp : this.u.path;
  }
  getQuery(): any {
    return this.u.query;
  }
  getRef(): any {
    return this.u.frag;
  }
  getFile(): string {
    return this.getPath() + $uriPart("?", this.u.query);
  }
  toExternalForm(): string {
    return this.protocol + ":" + this.u.ssp + $uriPart("#", this.u.frag);
  }
  toString(): string {
    return this.toExternalForm();
  }
  toURI(): $JavaURI {
    return new $JavaURI(this.toExternalForm());
  }
  effectivePort(): number {
    return this.u.port === -1 ? this.getDefaultPort() : this.u.port;
  }
  sameFile(b: $JavaURL): boolean {
    return (
      this.protocol === b.protocol &&
      this.getHost().toLowerCase() === b.getHost().toLowerCase() &&
      this.effectivePort() === b.effectivePort() &&
      this.getFile() === b.getFile()
    );
  }
  equals(b: any): boolean {
    return b instanceof $JavaURL && this.getRef() === b.getRef() && this.sameFile(b);
  }
}
export function $uriURL(u: $JavaURI, handler: any): $JavaURL {
  if (handler !== null) throw new Error("Unsupported URLStreamHandler");
  return u.toURL();
}
export function $cookieDomain(domain: any, host: any): boolean {
  if (domain === null || host === null) return false;
  const d = domain.toLowerCase();
  const h = host.toLowerCase();
  const dot = d.indexOf(".", d.startsWith(".") ? 1 : 0);
  if (d !== ".local" && (dot < 0 || dot === d.length - 1)) return false;
  if (h.indexOf(".") < 0 && (d === ".local" || d === h + ".local")) return true;
  if (h === d || d === "." + h) return true;
  return (
    h.length > d.length && h.endsWith(d) && h.substring(0, h.length - d.length).indexOf(".") < 0
  );
}
export function $cookieHash(s: any): number {
  let h = 0;
  if (s !== null) for (let i = 0; i < s.length; i++) h = (31 * h + s.charCodeAt(i)) | 0;
  return h;
}
export class $JavaCookie {
  name: string;
  value: any;
  comment: any = null;
  commentURL: any = null;
  portlist: any = null;
  domain: any = null;
  path: any = null;
  secure: boolean = false;
  httpOnly: boolean = false;
  version: number = 1;
  age: number = -1;
  discard: boolean = false;
  time: number;
  constructor(name: string, value: any) {
    this.name = name.trim();
    this.value = value;
    this.time = Date.now();
    if (!this.name.length || this.name.startsWith("$")) throw new Error("IllegalArgumentException");
    for (let i = 0; i < this.name.length; i++) {
      const c = this.name.charCodeAt(i);
      if (c < 32 || c >= 127 || c === 44 || c === 59 || c === 32)
        throw new Error("IllegalArgumentException");
    }
  }
  getName(): string {
    return this.name;
  }
  getValue(): any {
    return this.value;
  }
  setValue(v: any): void {
    this.value = v;
  }
  getDomain(): any {
    return this.domain;
  }
  setDomain(d: any): void {
    this.domain = d === null ? null : d.toLowerCase();
  }
  getPath(): any {
    return this.path;
  }
  setPath(p: any): void {
    this.path = p;
  }
  getComment(): any {
    return this.comment;
  }
  setComment(c: any): void {
    this.comment = c;
  }
  getCommentURL(): any {
    return this.commentURL;
  }
  setCommentURL(c: any): void {
    this.commentURL = c;
  }
  getDiscard(): boolean {
    return this.discard;
  }
  setDiscard(v: boolean): void {
    this.discard = v;
  }
  getPortlist(): any {
    return this.portlist;
  }
  setPortlist(v: any): void {
    this.portlist = v;
  }
  getSecure(): boolean {
    return this.secure;
  }
  setSecure(v: boolean): void {
    this.secure = v;
  }
  isHttpOnly(): boolean {
    return this.httpOnly;
  }
  setHttpOnly(v: boolean): void {
    this.httpOnly = v;
  }
  getVersion(): number {
    return this.version;
  }
  setVersion(v: number): void {
    if (v !== 0 && v !== 1) throw new Error("IllegalArgumentException");
    this.version = v;
  }
  getMaxAge(): number {
    return this.age;
  }
  setMaxAge(v: number): void {
    this.age = v;
  }
  hasExpired(): boolean {
    return (
      this.age === 0 || (this.age > 0 && Math.floor((Date.now() - this.time) / 1000) > this.age)
    );
  }
  clone(): $JavaCookie {
    const c = new $JavaCookie(this.name, this.value);
    c.time = this.time;
    c.comment = this.comment;
    c.commentURL = this.commentURL;
    c.portlist = this.portlist;
    c.domain = this.domain;
    c.path = this.path;
    c.secure = this.secure;
    c.httpOnly = this.httpOnly;
    c.version = this.version;
    c.age = this.age;
    c.discard = this.discard;
    return c;
  }
  equals(b: any): boolean {
    return (
      b instanceof $JavaCookie &&
      this.name.toLowerCase() === b.name.toLowerCase() &&
      this.domain === b.domain &&
      this.path === b.path
    );
  }
  hashCode(): number {
    return (
      ($cookieHash(this.name.toLowerCase()) + $cookieHash(this.domain) + $cookieHash(this.path)) | 0
    );
  }
  toString(): string {
    if (!this.version) return this.name + "=" + this.value;
    let s = this.name + '="' + this.value + '"';
    if (this.path !== null) s += ';$Path="' + this.path + '"';
    if (this.domain !== null) s += ';$Domain="' + this.domain + '"';
    if (this.portlist !== null) s += ';$Port="' + this.portlist + '"';
    return s;
  }
}
export function $ipZero(a: number[], n: number) {
  for (let i = 0; i < n; i++) if (a[i] !== 0) return false;
  return true;
}
export class $IP {
  a: number[];
  host: any;
  scope: number;
  constructor(host: any, a: number[], scope: number = -1) {
    if (!a || (a.length !== 4 && a.length !== 16)) throw new Error("UnknownHostException");
    this.host =
      host !== null && host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
    this.a = a.slice();
    this.scope = scope;
  }
  getAddress() {
    return this.a.slice();
  }
  getScopeId() {
    return this.scope < 0 ? 0 : this.scope;
  }
  getScopedInterface() {
    return null;
  }
  getHostAddress() {
    let s = "";
    const a = this.a;
    if (a.length === 4) {
      for (let i = 0; i < 4; i++) s += (i ? "." : "") + (a[i] & 255);
    } else {
      for (let i = 0; i < 16; i += 2)
        s += (i ? ":" : "") + (((a[i] & 255) << 8) | (a[i + 1] & 255)).toString(16);
      if (this.scope >= 0) s += "%" + this.scope;
    }
    return s;
  }
  getHostName() {
    if (this.host === null) throw new Error("UnsupportedOperationException");
    return this.host;
  }
  toString() {
    return (this.host || "") + "/" + this.getHostAddress();
  }
  equals(b: any) {
    if (!(b instanceof $IP) || this.a.length !== b.a.length) return false;
    for (let i = 0; i < this.a.length; i++) if (this.a[i] !== b.a[i]) return false;
    return true;
  }
  hashCode() {
    let h = 0;
    for (let i = 0; i < this.a.length; i += 4) {
      let w = 0;
      for (let j = 0; j < 4; j++)
        w = (w << 8) + (this.a.length === 4 ? this.a[j] & 255 : this.a[i + j]);
      h = (h + w) | 0;
    }
    return h;
  }
  isAnyLocalAddress() {
    return $ipZero(this.a, this.a.length);
  }
  isLoopbackAddress() {
    return this.a.length === 4 ? this.a[0] === 127 : $ipZero(this.a, 15) && this.a[15] === 1;
  }
  isIPv4CompatibleAddress() {
    return this.a.length === 16 && $ipZero(this.a, 12);
  }
  isLinkLocalAddress() {
    return this.a.length === 4
      ? this.a[0] === -87 && this.a[1] === -2
      : this.a[0] === -2 && (this.a[1] & 192) === 128;
  }
  isSiteLocalAddress() {
    const a = this.a;
    return a.length === 4
      ? a[0] === 10 || (a[0] === -84 && (a[1] & 240) === 16) || (a[0] === -64 && a[1] === -88)
      : a[0] === -2 && (a[1] & 192) === 192;
  }
  isMulticastAddress() {
    return this.a.length === 4 ? (this.a[0] & 240) === 224 : this.a[0] === -1;
  }
  mc(n: number) {
    return this.a[0] === -1 && (this.a[1] & 15) === n;
  }
  isMCGlobal() {
    const a = this.a;
    return a.length === 4
      ? this.isMulticastAddress() && a[0] !== -17 && (a[0] !== -32 || a[1] !== 0 || a[2] !== 0)
      : this.mc(14);
  }
  isMCNodeLocal() {
    return this.a.length === 16 && this.mc(1);
  }
  isMCLinkLocal() {
    const a = this.a;
    return a.length === 4 ? a[0] === -32 && a[1] === 0 && a[2] === 0 : this.mc(2);
  }
  isMCSiteLocal() {
    return this.a.length === 4 ? this.a[0] === -17 && this.a[1] === -1 : this.mc(5);
  }
  isMCOrgLocal() {
    return this.a.length === 4 ? this.a[0] === -17 && (this.a[1] & 252) === 192 : this.mc(8);
  }
}
export function $ipBytes(...args: any[]) {
  const host = args.length === 1 ? null : args[0];
  let a = args[args.length - 1];
  if (a && a.length === 16 && $ipZero(a, 10) && a[10] === -1 && a[11] === -1) a = a.slice(12);
  return new $IP(host, a);
}
export function $ipSix(host: any, a: number[], scope: any) {
  if (!a || a.length !== 16) throw new Error("UnknownHostException");
  if (scope !== null && typeof scope !== "number") throw new Error("UnsupportedOperationException");
  return new $IP(host, a, scope === null ? -1 : scope);
}
export function $ipLoop() {
  return new $IP("localhost", [127, 0, 0, 1]);
}
export function $ipDigits(s: string, base: number, max: number) {
  if (!s.length) throw new Error("UnknownHostException");
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const d = "0123456789abcdef".indexOf(s.charAt(i).toLowerCase());
    if (d < 0 || d >= base) throw new Error("UnknownHostException");
    n = n * base + d;
    if (n > max) throw new Error("UnknownHostException");
  }
  return n;
}
export function $ipParse(s: string): $IP {
  if (!s) return $ipLoop();
  const a: number[] = [];
  if (s.indexOf(":") < 0) {
    const v = s.split(".");
    if (v.length > 4) throw new Error("UnknownHostException");
    for (let i = 0; i < v.length; i++) {
      const k = i + 1 === v.length ? 4 - i : 1;
      const n = $ipDigits(v[i], 10, Math.pow(256, k) - 1);
      for (let j = k - 1; j >= 0; j--) a.push(((n >>> (8 * j)) << 24) >> 24);
    }
    return new $IP(null, a);
  }
  if (s.startsWith("[") && s.endsWith("]")) s = s.slice(1, -1);
  let scope = -1;
  const pct = s.indexOf("%");
  if (pct >= 0) {
    scope = $ipDigits(s.slice(pct + 1), 10, 2147483647);
    s = s.slice(0, pct);
  }
  const sides = s.split("::");
  if (sides.length > 2) throw new Error("UnknownHostException");
  let gap = 0;
  for (let i = 0; i < sides.length; i++) {
    if (i === 1) gap = a.length;
    if (!sides[i]) continue;
    const parts = sides[i].split(":");
    for (let j = 0; j < parts.length; j++) {
      if (parts[j].indexOf(".") >= 0 && j === parts.length - 1 && i === sides.length - 1) {
        const b = $ipParse(parts[j]);
        for (let k = 0; k < 4; k++) a.push(b.a[k]);
        continue;
      }
      if (parts[j].length > 4) throw new Error("UnknownHostException");
      const n = $ipDigits(parts[j], 16, 65535);
      a.push((n << 16) >> 24, (n << 24) >> 24);
    }
  }
  if (sides.length === 2) {
    if (a.length >= 16) throw new Error("UnknownHostException");
    while (a.length < 16) a.splice(gap, 0, 0);
  }
  if (a.length !== 16) throw new Error("UnknownHostException");
  const ip = $ipBytes(a);
  if (ip.a.length === 16) ip.scope = scope;
  return ip;
}
export function $ipAll(s: string) {
  return [$ipParse(s)];
}
export function $ipPort(p: number) {
  if (p < 0 || p > 65535) throw new Error("IllegalArgumentException");
  return p;
}
export class $Endpoint {
  ip: any;
  host: any;
  port: number;
  constructor(...args: any[]) {
    this.port = $ipPort(args.length === 1 ? args[0] : args[1]);
    this.host = null;
    const v = args[0];
    if (args.length === 3) {
      if (v === null) throw new Error("IllegalArgumentException");
      this.host = v;
      this.ip = null;
    } else if (args.length === 1 || v === null) this.ip = new $IP("0.0.0.0", [0, 0, 0, 0]);
    else this.ip = typeof v === "string" ? $ipParse(v) : v;
  }
  getPort() {
    return this.port;
  }
  getAddress() {
    return this.ip;
  }
  isUnresolved() {
    return this.ip === null;
  }
  getHostName() {
    return this.ip === null ? this.host : this.ip.getHostName();
  }
  getHostString() {
    return this.ip === null
      ? this.host
      : this.ip.host === null
        ? this.ip.getHostAddress()
        : this.ip.host;
  }
  toString() {
    return (
      (this.ip === null
        ? this.host + "/<unresolved>"
        : this.ip.a.length === 4
          ? this.ip.toString()
          : (this.ip.host || "") + "/[" + this.ip.getHostAddress() + "]") +
      ":" +
      this.port
    );
  }
  equals(v: any) {
    return (
      v instanceof $Endpoint &&
      this.port === v.port &&
      (this.ip === null
        ? v.ip === null && this.host.toLowerCase() === v.host.toLowerCase()
        : this.ip.equals(v.ip))
    );
  }
  hashCode() {
    return (
      ((this.ip === null ? $cookieHash(this.host.toLowerCase()) : this.ip.hashCode()) + this.port) |
      0
    );
  }
}
export function $unresolved(h: string, p: number) {
  return new $Endpoint(h, p, true);
}
export class $Packet {
  data: number[] = [];
  offset = 0;
  len = 0;
  port = $network.port;
  ip: any = null;
  constructor(...v: any[]) {
    let k = v.length;
    if (v[k - 1] instanceof $Endpoint) this.setSocketAddress(v[--k]);
    else if (k >= 4) {
      this.setPort(v[--k]);
      this.setAddress(v[--k]);
    }
    this.setData(v[0], k === 2 ? 0 : v[1], v[k - 1]);
  }
  setData(a: number[], p: number = 0, n: number = a.length) {
    if (a === null) throw new Error("NullPointerException");
    if (p < 0 || n < 0 || p + n > a.length) throw new Error("IllegalArgumentException");
    this.data = a;
    this.offset = p;
    this.len = n;
  }
  getData() {
    return this.data;
  }
  getOffset() {
    return this.offset;
  }
  getLength() {
    return this.len;
  }
  setLength(n: number) {
    this.setData(this.data, this.offset, n);
  }
  getAddress() {
    return this.ip;
  }
  setAddress(v: any) {
    this.ip = v;
  }
  getPort() {
    return this.port;
  }
  setPort(n: number) {
    this.port = $ipPort(n);
  }
  getSocketAddress() {
    return new $Endpoint(this.ip, this.port);
  }
  setSocketAddress(e: any) {
    if (!(e instanceof $Endpoint) || e.isUnresolved()) throw new Error("IllegalArgumentException");
    this.ip = e.ip;
    this.port = e.port;
  }
}
export function $ipCast(v: any, n: number) {
  if (v !== null && (!(v instanceof $IP) || v.a.length !== n))
    throw new Error("ClassCastException");
  return v;
}
export function $cleanPath(text: string): string {
  let s = "";
  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    if (c === "\u0000") throw new Error("InvalidPathException");
    if (c !== "/" || !s.endsWith("/")) s += c;
  }
  return s.length > 1 && s.endsWith("/") ? s.substring(0, s.length - 1) : s;
}
export function $fileURIPath(u: $JavaURI): string {
  if (
    u.getScheme() === null ||
    u.getScheme().toLowerCase() !== "file" ||
    u.isOpaque() ||
    u.getAuthority() !== null ||
    u.getQuery() !== null ||
    u.getFragment() !== null ||
    !u.getPath()
  )
    throw new Error("IllegalArgumentException");
  return u.getPath();
}
export function $pathOf(first: any, ...rest: any[]): $UnixPath {
  if (first instanceof $JavaURI) return new $UnixPath($fileURIPath(first));
  if (rest.length === 1 && Array.isArray(rest[0])) rest = rest[0];
  let s = first;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === null) throw new Error("NullPointerException");
    if (rest[i].length) s += (s.length ? "/" : "") + rest[i];
  }
  return new $UnixPath(s);
}
export class $UnixFile {
  path: string;
  constructor(...args: any[]) {
    let v = args[0];
    if (v instanceof $JavaURI) v = $fileURIPath(v);
    if (args.length === 2) {
      const child = args[1];
      if (child === null) throw new Error("NullPointerException");
      if (v === null) v = child;
      else v = v.toString() + "/" + child;
    }
    if (v === null) throw new Error("NullPointerException");
    this.path = $cleanPath(v);
  }
  getName(): string {
    return this.path.substring(this.path.lastIndexOf("/") + 1);
  }
  getParent(): any {
    const i = this.path.lastIndexOf("/");
    if (i < 0 || this.path === "/") return null;
    return this.path.substring(0, i === 0 ? 1 : i);
  }
  getParentFile(): any {
    const p = this.getParent();
    return p === null ? null : new $UnixFile(p);
  }
  getPath(): string {
    return this.path;
  }
  isAbsolute(): boolean {
    return this.path.startsWith("/");
  }
  isHidden(): boolean {
    return this.getName().startsWith(".");
  }
  toString(): string {
    return this.path;
  }
  toPath(): $UnixPath {
    return new $UnixPath(this.path);
  }
  hashCode(): number {
    return $cookieHash(this.path) ^ 1234321;
  }
  equals(b: any): boolean {
    return b instanceof $UnixFile && b.path === this.path;
  }
  compareTo(b: $UnixFile): number {
    const a = this.path,
      c = b.path;
    for (let i = 0; i < a.length && i < c.length; i++)
      if (a.charCodeAt(i) !== c.charCodeAt(i)) return a.charCodeAt(i) - c.charCodeAt(i);
    return a.length - c.length;
  }
}
export class $UnixPath {
  path: string;
  names: string[];
  constructor(s: string) {
    this.path = $cleanPath(s);
    this.names = this.path === "/" ? [] : this.path.substring(this.isAbsolute() ? 1 : 0).split("/");
  }
  toString(): string {
    return this.path;
  }
  toFile(): $UnixFile {
    return new $UnixFile(this.path);
  }
  isAbsolute(): boolean {
    return this.path.startsWith("/");
  }
  getRoot(): any {
    return this.isAbsolute() ? new $UnixPath("/") : null;
  }
  getNameCount(): number {
    return this.names.length;
  }
  getName(i: number): $UnixPath {
    return this.subpath(i, i + 1);
  }
  getFileName(): any {
    return this.names.length ? this.getName(this.names.length - 1) : null;
  }
  getParent(): any {
    if (this.names.length < 2) return this.names.length ? this.getRoot() : null;
    return new $UnixPath(this.path.substring(0, this.path.lastIndexOf("/")));
  }
  subpath(start: number, end: number): $UnixPath {
    if (start < 0 || end > this.names.length || start >= end)
      throw new Error("IllegalArgumentException");
    return new $UnixPath(this.names.slice(start, end).join("/"));
  }
  normalize(): $UnixPath {
    const a: string[] = [];
    for (let i = 0; i < this.names.length; i++) {
      const x = this.names[i];
      if (x === ".") continue;
      if (x === "..") {
        if (a.length && a[a.length - 1] !== "..") {
          a.pop();
          continue;
        }
        if (this.isAbsolute()) continue;
      }
      a.push(x);
    }
    return new $UnixPath((this.isAbsolute() ? "/" : "") + a.join("/"));
  }
  resolve(other: any): $UnixPath {
    const b = typeof other === "string" ? new $UnixPath(other) : other;
    return b.isAbsolute() || !this.path.length
      ? b
      : !b.path.length
        ? this
        : new $UnixPath(this.path + "/" + b.path);
  }
  resolveSibling(other: any): $UnixPath {
    const b = typeof other === "string" ? new $UnixPath(other) : other;
    const parent = this.getParent();
    return parent === null ? b : parent.resolve(b);
  }
  relativize(other: $UnixPath): $UnixPath {
    if (this.isAbsolute() !== other.isAbsolute()) throw new Error("IllegalArgumentException");
    if (!this.path.length) return other;
    const a = this.normalize(),
      b = other.normalize();
    let i = 0;
    while (i < a.names.length && i < b.names.length && a.names[i] === b.names[i]) i++;
    const out: string[] = [];
    for (let k = i; k < a.names.length; k++) {
      if (a.names[k] === "..") throw new Error("IllegalArgumentException");
      if (a.names[k]) out.push("..");
    }
    return new $UnixPath(out.concat(b.names.slice(i)).join("/"));
  }
  startsWith(v: any): boolean {
    const b = typeof v === "string" ? new $UnixPath(v) : v;
    if (b.isAbsolute() !== this.isAbsolute() || b.names.length > this.names.length) return false;
    for (let i = 0; i < b.names.length; i++) if (this.names[i] !== b.names[i]) return false;
    return true;
  }
  endsWith(v: any): boolean {
    const b = typeof v === "string" ? new $UnixPath(v) : v;
    if (b.isAbsolute()) return this.equals(b);
    const start = this.names.length - b.names.length;
    if (start < 0) return false;
    for (let i = 0; i < b.names.length; i++) if (this.names[start + i] !== b.names[i]) return false;
    return true;
  }
  iterator(): any {
    let i = 0;
    const p = this;
    return {
      hasNext: () => i < p.names.length,
      next: () => {
        if (i === p.names.length) throw new Error("NoSuchElementException");
        return p.getName(i++);
      }
    };
  }
  equals(b: any): boolean {
    return b instanceof $UnixPath && b.path === this.path;
  }
  hashCode(): number {
    let h = 0;
    const bytes = $encodeString(this.path, 8);
    for (let i = 0; i < bytes.length; i++) h = (31 * h + (bytes[i] & 255)) | 0;
    return h;
  }
  compareTo(b: $UnixPath): number {
    const a = $encodeString(this.path, 8),
      c = $encodeString(b.path, 8);
    for (let i = 0; i < a.length && i < c.length; i++) {
      const diff = (a[i] & 255) - (c[i] & 255);
      if (diff) return diff;
    }
    return a.length - c.length;
  }
}
