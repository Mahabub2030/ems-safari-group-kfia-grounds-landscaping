"use client"; // needed in Next.js App Router (uses useState). Remove if you use plain React.

import { useMemo, useState, useEffect } from "react";

/* ------------------------------------------------------------------ *
 *  Employees view – same look as the Fleet Dashboard "Operators" view
 *  KPIs · Key Points · filters · flip cards · table · detail window
 *
 *  Use:  <EmployeesView employees={data} />
 *  Next.js:  app/employees/page.tsx  ->  export { default } from "./EmployeesView"
 *            (or fetch your API there and pass the list as `employees`)
 * ------------------------------------------------------------------ */

export type Employee = {
  _id: string;
  name: string;
  email?: string;
  phoneNumber?: string;
  jobTitle?: string;
  idNumber?: string;
  employeeId?: string;
  dacoId?: string;
  group?: string;
  joiningDate?: string;
  nationality?: string;
  companyName?: string;
  status?: "ACTIVE" | "INACTIVE" | "ON_LEAVE" | string;
  remark?: string;
};

type Tone = "" | "a" | "w"; // normal | amber | red
type View = "cards" | "table";

/* ---------- helpers ---------- */
const clean = (v: unknown) => String(v ?? "").trim();
const missing = (v: unknown) => {
  const s = clean(v);
  return !s || s.toUpperCase() === "N/A";
};
const title = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const mask = (id?: string) => (id && id.length > 4 ? "••••••" + id.slice(-4) : id || "–"); // ID number masked, like the dashboard
const initials = (n: string) =>
  n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
const fmtDate = (s?: string) => {
  if (!s) return "–";
  const d = new Date(s);
  return isNaN(+d) ? "–" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};
const STATUS: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: "Active", cls: "c-ok" },
  INACTIVE: { label: "Inactive", cls: "c-r" },
  ON_LEAVE: { label: "On leave", cls: "c-a" },
};
const stat = (s?: string) => STATUS[clean(s)] ?? { label: clean(s) || "Unknown", cls: "c-g" };

/** remove people listed twice (same employee ID, or same ID number when employee ID is N/A) */
function dedupe(list: Employee[]) {
  const seen = new Set<string>();
  return list.filter((e) => {
    const k = missing(e.employeeId) ? "i:" + clean(e.idNumber) : "e:" + clean(e.employeeId);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function count<T>(arr: T[], fn: (x: T) => string) {
  const m: Record<string, number> = {};
  arr.forEach((x) => { const k = fn(x); m[k] = (m[k] || 0) + 1; });
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}

/** Key Points – same style as the fleet dashboard: [html-free text parts, tone] */
function keyPoints(P: Employee[], removed: number): { t: React.ReactNode; tone: Tone }[] {
  const T = P.length;
  const act = P.filter((s) => s.status === "ACTIVE").length;
  const ina = P.filter((s) => s.status === "INACTIVE").length;
  const lv = P.filter((s) => s.status === "ON_LEAVE").length;
  const pc = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
  const out: { t: React.ReactNode; tone: Tone }[] = [];

  out.push({ tone: "", t: <><b>{T} staff</b> · {act} active ({pc(act, T)}%), {ina} inactive{lv ? `, ${lv} on leave` : ""}. By company: {count(P, (s) => clean(s.companyName) || "Unknown").map(([k, v]) => `${k} ${v}`).join(", ")}.</> });

  const gr = count(P, (s) => clean(s.group) || "Unknown");
  out.push({ tone: "", t: <>Largest groups: {gr.slice(0, 4).map(([k, v], i) => <span key={k}>{i ? ", " : ""}<b>{k}</b> {v}</span>)}. {gr.length} groups in total.</> });

  const fl = P.filter((s) => clean(s.group) === "Fleet Management");
  if (fl.length) {
    const jt = count(fl, (s) => title(clean(s.jobTitle))).map(([k, v]) => `${v} ${k}`).join(", ");
    const off = fl.filter((s) => s.status !== "ACTIVE").length;
    out.push({ tone: "", t: <><b>Fleet Management team: {fl.length}</b> ({jt}){off ? ` · ${off} not active` : ""}.</> });
  }

  const na = count(P, (s) => clean(s.nationality) || "Unknown");
  const sa = P.filter((s) => /saudi/i.test(clean(s.nationality))).length;
  if (na.length >= 3)
    out.push({ tone: "", t: <>Nationality: <b>{na[0][0]}</b> {na[0][1]} ({pc(na[0][1], T)}%), {na[1][0]} {na[1][1]}, {na[2][0]} {na[2][1]}. Saudi staff: <b>{sa}</b> ({pc(sa, T)}%).</> });

  const tp = P.filter((s) => /transfer pending/i.test(clean(s.remark)));
  if (tp.length) out.push({ tone: "a", t: <><b>{tp.length} staff marked “Transfer Pending”</b> ({tp.filter((s) => s.status === "ACTIVE").length} still active).</> });

  const lf = P.filter((s) => s.status === "ACTIVE" && /terminat|left|final exit|rejected/i.test(clean(s.remark)));
  if (lf.length) out.push({ tone: "w", t: <><b>Status mismatch:</b> {lf.map((s) => s.name).join(", ")} still ACTIVE but the remark says they left.</> });

  const q: string[] = [];
  if (removed) q.push(`${removed} duplicate row(s) removed`);
  const noD = P.filter((s) => missing(s.dacoId)).length; if (noD) q.push(`${noD} without DACO ID`);
  const noE = P.filter((s) => missing(s.employeeId)).length; if (noE) q.push(`${noE} without employee ID`);
  const noC = P.filter((s) => !clean(s.email) || !clean(s.phoneNumber)).length; if (noC) q.push(`${noC} missing email or phone`);
  const old = P.filter((s) => s.joiningDate && new Date(s.joiningDate).getUTCFullYear() < 2020);
  if (old.length) q.push(`joining date before 2020: ${old.map((s) => s.name).join(", ")}`);
  if (q.length) out.push({ tone: "a", t: <><b>Data to fix:</b> {q.join(" · ")}.</> });
  return out;
}

/* ================================================================== */

/* ================================================================== *
 *  Excel (.xlsx) -> Employee[]   (runs in the browser, no packages)
 *  Same reader idea as the Fleet Dashboard "Update from Excel".
 * ================================================================== */
async function unzip(buf: ArrayBuffer) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf), td = new TextDecoder();
  let e = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--)
    if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("This is not an .xlsx Excel file.");
  const n = dv.getUint16(e + 10, true);
  const F: Record<string, { m: number; c: number; o: number }> = {};
  let p = dv.getUint32(e + 16, true);
  for (let k = 0; k < n && dv.getUint32(p, true) === 0x02014b50; k++) {
    const nl = dv.getUint16(p + 28, true);
    F[td.decode(u8.subarray(p + 46, p + 46 + nl))] = { m: dv.getUint16(p + 10, true), c: dv.getUint32(p + 20, true), o: dv.getUint32(p + 42, true) };
    p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  return async (name: string): Promise<string | null> => {
    const z = F[name]; if (!z) return null;
    const st = z.o + 30 + dv.getUint16(z.o + 26, true) + dv.getUint16(z.o + 28, true);
    const data = u8.subarray(st, st + z.c);
    if (z.m === 0) return td.decode(data);
    if (typeof DecompressionStream === "undefined") throw new Error("This browser cannot read Excel files – use a current Chrome, Edge, Safari or Firefox.");
    const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return td.decode(await new Response(stream).arrayBuffer());
  };
}

type Cell = string | number | boolean | null;
async function readXlsx(buf: ArrayBuffer): Promise<Record<string, Cell[][]>> {
  const get = await unzip(buf);
  const X = (t: string) => new DOMParser().parseFromString(t, "application/xml");
  const A = (el: Document | Element, n: string) => Array.from(el.getElementsByTagName(n));
  const wbx = await get("xl/workbook.xml"); if (!wbx) throw new Error("Workbook not found in this file.");
  const wb = X(wbx), rl = X((await get("xl/_rels/workbook.xml.rels")) || "<r/>"), rm: Record<string, string> = {};
  A(rl, "Relationship").forEach((r) => (rm[r.getAttribute("Id") || ""] = r.getAttribute("Target") || ""));
  const ssx = await get("xl/sharedStrings.xml");
  const SS = ssx ? A(X(ssx), "si").map((si) => A(si, "t").map((t) => t.textContent).join("")) : [];
  const col = (r: string) => { let c = 0; for (const ch of r.replace(/\d+/g, "")) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; };
  const out: Record<string, Cell[][]> = {};
  for (const sh of A(wb, "sheet")) {
    let t = rm[sh.getAttribute("r:id") || ""]; if (!t) continue;
    t = t.startsWith("/") ? t.slice(1) : "xl/" + t.replace(/^\.\//, "");
    const x = await get(t); if (!x) continue;
    const rows: Cell[][] = [];
    A(X(x), "row").forEach((r) => {
      const a: Cell[] = [];
      A(r, "c").forEach((c) => {
        const ty = c.getAttribute("t"), v = c.getElementsByTagName("v")[0];
        let val: Cell = null;
        if (ty === "s") val = v ? SS[+(v.textContent || 0)] : null;
        else if (ty === "inlineStr") val = A(c, "t").map((t2) => t2.textContent).join("");
        else if (ty === "str") val = v ? v.textContent : null;
        else if (ty === "b") val = v ? v.textContent === "1" : null;
        else if (ty !== "e" && v) val = +(v.textContent || 0);
        a[col(c.getAttribute("r") || "A1")] = val;
      });
      rows[+(r.getAttribute("r") || 1) - 1] = a;
    });
    out[(sh.getAttribute("name") || "Sheet").trim()] = rows;
  }
  return out;
}

/** Excel column names we accept (any capital letters / spaces / symbols) */
const ALIAS: Record<string, string[]> = {
  name: ["name", "employeename", "fullname", "employee", "staffname"],
  email: ["email", "emailaddress", "mail"],
  phoneNumber: ["phonenumber", "phone", "mobile", "mobilenumber", "contactnumber", "contact", "phoneno"],
  jobTitle: ["jobtitle", "title", "position", "designation", "job"],
  idNumber: ["idnumber", "idiqamanumber", "iqama", "iqamanumber", "iqamano", "iqamaid", "nationalid", "idno"],
  employeeId: ["employeeid", "emplyeeid", "empid", "employeeno", "employeenumber", "emplyeeno", "empno", "staffid", "employeecode", "empcode"],
  dacoId: ["dacoid", "daco", "dacono", "dacopass", "dacoidnumber"],
  group: ["group", "department", "section", "team", "subsection", "unit"],
  joiningDate: ["joiningdate", "joindate", "dateofjoining", "doj", "joined", "startdate"],
  nationality: ["nationality", "country"],
  companyName: ["companyname", "company", "contractor", "contractorname", "employer"],
  status: ["status", "employeestatus"],
  remark: ["remark", "remarks", "comment", "comments", "note", "notes"],
};
const norm = (v: unknown) => String(v ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const LABEL: Record<string, string> = { name: "Name", email: "Email", phoneNumber: "Phone Number", jobTitle: "Job Title", idNumber: "ID / Iqama Number", employeeId: "Employee ID", dacoId: "DACO ID", group: "Group", joiningDate: "Joining Date", nationality: "Nationality", companyName: "Company Name", status: "Status", remark: "Remark" };
/** exact name first; otherwise the longest known word found inside the header, e.g. "Job Title (Designation)" -> jobTitle */
function matchKey(h: unknown): string {
  const n = norm(h); if (!n) return "";
  let best = "", len = 0;
  for (const [k, list] of Object.entries(ALIAS))
    for (const a of list) {
      if (n === a) return k;
      if (a.length >= 4 && n.includes(a) && a.length > len) { best = k; len = a.length; }
    }
  return best;
}

const toText = (v: Cell) => (v == null ? "" : typeof v === "number" ? String(v) : String(v).trim().replace(/\s+/g, " "));
const toIsoDate = (v: Cell): string => {
  if (v == null || v === "") return "";
  if (typeof v === "number") return v > 20000 && v < 80000 ? new Date(Math.round((v - 25569) * 864e5)).toISOString() : "";
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}T00:00:00.000Z`;
  m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/); // day / month / year (Saudi & UK style)
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}T00:00:00.000Z`;
  const d = new Date(s + " UTC"); return isNaN(+d) ? "" : d.toISOString();
};
const toStatus = (v: Cell) => {
  const s = norm(v);
  return !s ? "ACTIVE" : s.startsWith("act") ? "ACTIVE" : s.startsWith("inact") || s.startsWith("left") || s.startsWith("term") ? "INACTIVE" : s.includes("leave") ? "ON_LEAVE" : String(v).toUpperCase().replace(/[\s-]+/g, "_");
};

type Converted = { list: Employee[]; sheet: string; rows: number; skipped: number; unknownCols: string[]; missing: string[] };
/** Find the sheet + header row that has a Name column and convert every row to the Employee JSON shape */
async function excelToEmployees(buf: ArrayBuffer): Promise<Converted> {
  const sheets = await readXlsx(buf);
  for (const [sheet, all] of Object.entries(sheets)) {
    const rows = all.filter(Boolean);
    const hi = rows.slice(0, 10).findIndex((r) => r.some((c) => ALIAS.name.includes(norm(c))));
    if (hi < 0) continue;
    const head = rows[hi], idx: Record<string, number> = {}, unknownCols: string[] = [];
    head.forEach((h, i) => {
      const k = matchKey(h);
      if (k && !(k in idx)) idx[k] = i; else if (h != null && String(h).trim()) unknownCols.push(String(h).trim());
    });
    const missing = Object.keys(ALIAS).filter((k) => !(k in idx)).map((k) => LABEL[k]);
    let skipped = 0;
    const list: Employee[] = [];
    rows.slice(hi + 1).forEach((r, n) => {
      if (!r.some((c) => c != null && c !== "")) return;           // empty row
      const g = (k: string) => (k in idx ? r[idx[k]] : null);
      const name = toText(g("name"));
      if (!name) { skipped++; return; }
      let phone = toText(g("phoneNumber")); if (/^5\d{8}$/.test(phone)) phone = "0" + phone; // Excel drops the leading 0
      const emp = toText(g("employeeId"));
      list.push({
        _id: `x${n}-${emp || name}`,
        name, email: toText(g("email")), phoneNumber: phone, jobTitle: toText(g("jobTitle")),
        idNumber: toText(g("idNumber")), employeeId: emp, dacoId: toText(g("dacoId")),
        group: toText(g("group")), joiningDate: toIsoDate(g("joiningDate")), nationality: toText(g("nationality")),
        companyName: toText(g("companyName")), status: toStatus(g("status")), remark: toText(g("remark")),
      });
    });
    if (!list.length) throw new Error(`Sheet “${sheet}” has the columns but no employee rows.`);
    return { list, sheet, rows: rows.length - hi - 1, skipped, unknownCols, missing };
  }
  throw new Error("No sheet with a “Name” column was found. Expected columns: Name, Job Title, Group, Company Name, Status, Employee ID, DACO ID, ID Number, Nationality, Joining Date, Phone Number, Email, Remark.");
}

const LSK = "employees-upload-v1";
const DEFAULT_DATA_URL = "/data/employees.json"; // where the saved JSON is read from (public/data/employees.json)
const ROW_CHOICES = [10, 25, 50, 100, 0];         // 0 = all rows

/** 1 2 3 4 5 … 25  |  1 … 11 [12] 13 … 25  |  1 … 21 22 23 24 25 */
function pageNums(cur: number, pages: number): (number | "…")[] {
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  if (pages <= 7) return range(1, pages);
  if (cur <= 4) return [...range(1, 5), "…", pages];
  if (cur >= pages - 3) return [1, "…", ...range(pages - 4, pages)];
  return [1, "…", cur - 1, cur, cur + 1, "…", pages];
}

/** accept a plain list, or a wrapper like { data: [...] } / { employees: [...] } */
const toList = (x: unknown): Employee[] =>
  Array.isArray(x) ? x
  : x && typeof x === "object"
    ? ((x as any).data ?? (x as any).employees ?? (x as any).items ?? [])
    : [];

/**
 *  <EmployeesView />                         – loads /data/employees.json, saves Excel uploads there
 *  <EmployeesView employees={list} />        – or pass the list yourself
 *  <EmployeesView url="/api/employees" />    – or load it from another URL
 *  saveUrl: where a converted Excel file is POSTed (default /api/employees, see vite-plugin-save-json.ts)
 */
export default function EmployeesView({ employees, url, saveUrl = "/api/employees" }: { employees?: Employee[]; url?: string; saveUrl?: string }) {
  type Up = { file: string; at: string; list: Employee[] };
  const [up, setUp] = useState<Up | null>(() => {
    try { return JSON.parse(localStorage.getItem(LSK) || "null"); } catch { return null; }
  });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ t: string; bad?: boolean } | null>(null);
  const [drag, setDrag] = useState(false);
  const [fetched, setFetched] = useState<Employee[]>([]);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (employees) return;                     // list passed in – nothing to load
    const src = url ?? DEFAULT_DATA_URL;
    let off = false;
    fetch(src, { cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j) => !off && setFetched(toList(j)))
      .catch((e) => { if (!off && url) setErr(`Could not load ${url}: ${e.message}`); }); // default file may not exist yet – stay quiet
    return () => { off = true; };
  }, [url, employees]);

  const all = useMemo(() => (up ? up.list : employees ? toList(employees) : fetched), [up, employees, fetched]);
  const P = useMemo(() => dedupe(all), [all]);
  const removed = all.length - P.length;

  const [size, setSize] = useState(10);   // rows per page, 0 = all
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [company, setCompany] = useState("");
  const [status, setStatus] = useState("");
  const [view, setView] = useState<View>("cards");
  const [open, setOpen] = useState<Employee | null>(null);
  const [flipped, setFlipped] = useState<string | null>(null); // for touch screens

  const groups = useMemo(() => count(P, (s) => clean(s.group) || "Unknown"), [P]);
  const companies = useMemo(() => count(P, (s) => clean(s.companyName) || "Unknown").map(([k]) => k), [P]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return P.filter((e) =>
      (!group || (clean(e.group) || "Unknown") === group) &&
      (!company || (clean(e.companyName) || "Unknown") === company) &&
      (!status || e.status === status) &&
      (!t || [e.name, e.jobTitle, e.employeeId, e.dacoId, e.nationality, e.remark, e.group, e.companyName, e.phoneNumber, e.email].some((x) => clean(x).toLowerCase().includes(t)))
    ).sort((a, b) => clean(a.name).localeCompare(clean(b.name)));
  }, [P, q, group, company, status]);

  const kp = useMemo(() => (P.length ? keyPoints(P, removed) : []), [P, removed]);
  useEffect(() => setPage(1), [q, group, company, status, size, all]);   // back to page 1 when the list changes
  const pages = size ? Math.max(1, Math.ceil(list.length / size)) : 1;
  const cur = Math.min(page, pages);
  const rows = size ? list.slice((cur - 1) * size, cur * size) : list;
  const from = list.length ? (size ? (cur - 1) * size + 1 : 1) : 0;
  const to = size ? Math.min(cur * size, list.length) : list.length;
  const act = P.filter((e) => e.status === "ACTIVE").length;
  const tp = P.filter((e) => /transfer pending/i.test(clean(e.remark))).length;
  const canHover = typeof window !== "undefined" && window.matchMedia?.("(hover:hover)").matches;

  // Esc closes the detail window
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  /** Excel -> JSON -> table (automatic) */
  async function loadFile(file?: File | null) {
    if (!file) return;
    if (!/\.xlsx$/i.test(file.name)) { setNote({ t: "Please choose an .xlsx Excel file.", bad: true }); return; }
    setBusy(true); setNote(null);
    try {
      const r = await excelToEmployees(await file.arrayBuffer());
      const next: Up = { file: file.name, at: new Date().toLocaleString("en-GB"), list: r.list };
      setUp(next);

      // save the JSON into the project data folder (needs the dev-server plugin) – otherwise download it
      let saved = "";
      try {
        const res = await fetch(saveUrl, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(r.list, null, 2) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok || !j.ok) throw new Error(j.error || `HTTP ${res.status}`);
        saved = `JSON saved to ${j.path}`;
        setFetched(r.list);                                    // the saved file is now the main data
        try { localStorage.removeItem(LSK); } catch { /* ignore */ }
      } catch {
        try { localStorage.setItem(LSK, JSON.stringify(next)); } catch { /* storage full / blocked – still works */ }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(r.list, null, 2)], { type: "application/json" }));
        a.download = "employees.json"; a.click(); URL.revokeObjectURL(a.href);
        saved = "could not save to the data folder (save plugin not running), so employees.json was downloaded – put it in public/data/";
      }
      setView("table"); setQ(""); setGroup(""); setCompany(""); setStatus("");
      setNote({ t: `Updated from ${file.name}: ${r.list.length} employees read from sheet “${r.sheet}”` + (r.skipped ? ` · ${r.skipped} row(s) skipped (no name)` : "") + (r.unknownCols.length ? ` · ignored columns: ${r.unknownCols.join(", ")}` : "") + (r.missing.length ? ` · no column found for: ${r.missing.join(", ")}${r.missing.includes("Status") ? " (everyone is set to Active)" : ""}` : "") + ` · ${saved}.` });
    } catch (e) {
      setNote({ t: "Could not read this file: " + (e instanceof Error ? e.message : String(e)), bad: true });
    } finally { setBusy(false); }
  }
  const useOriginal = () => { try { localStorage.removeItem(LSK); } catch { /* ignore */ } setUp(null); setNote({ t: "Back to the original data." }); };
  const downloadJson = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(P, null, 2)], { type: "application/json" }));
    a.download = "employees.json"; a.click(); URL.revokeObjectURL(a.href);
  };

  const onCard = (e: Employee) => {
    if (!canHover && flipped !== e._id) return setFlipped(e._id); // touch: 1st tap flips, 2nd opens
    setOpen(e);
  };

  return (
    <div className={"emp" + (drag ? " drop" : "")}
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDrag(true); } }}
      onDragLeave={(e) => { if (!e.relatedTarget) setDrag(false); }}
      onDrop={(e) => { e.preventDefault(); setDrag(false); loadFile(e.dataTransfer.files[0]); }}>
      <style>{CSS}</style>

      <header className="eh">
        <div>
          <h1>Employees</h1>
          <div className="sub">STAFF DIRECTORY · {P.length} PEOPLE</div>
        </div>
      </header>

      <main>
        {note && <div className={"card note" + (note.bad ? " bad" : "")} role="status">{note.t}</div>}
        {up && (
          <div className="card note">
            Showing uploaded file <b>{up.file}</b> · loaded {up.at} ·{" "}
            <button className="lnk" onClick={useOriginal}>Use original data</button>
          </div>
        )}
        {err && <div className="card" style={{ color: "var(--r)" }}>{err}</div>}
        {!err && !P.length && <div className="card mut">No employee data yet. Pass <code>employees</code> or <code>url</code> to this component.</div>}

        {/* KPIs */}
        <div className="kpis">
          <Kpi cls="k1" color="#7b5ea7" label="Total Employees" n={P.length} p={`${groups.length} groups`} />
          <Kpi cls="k2" color="#22a54a" label="Active" n={act} p={`${Math.round((act / (P.length || 1)) * 100)}%`} pc="#1b9a42" />
          <Kpi cls="k4" color="#e5383b" label="Inactive" n={P.filter((e) => e.status === "INACTIVE").length} p="not working" pc="#c0392b" />
          <Kpi cls="k3" color="#f5a30a" label="Transfer Pending" n={tp} p="remark" pc="#d98a00" />
          <Kpi cls="k5" color="#5b49ad" label="Companies" n={companies.length} p={companies.join(" · ")} />
          <Kpi cls="k7" color="#2a9d8f" label="Fleet Management" n={P.filter((e) => e.group === "Fleet Management").length} p="team" />
        </div>

        {/* Key points */}
        <div className="card">
          <h2>Key Points</h2>
          <ul className="ins">
            {kp.map((k, i) => <li key={i} className={k.tone}>{k.t}</li>)}
          </ul>
        </div>

        {/* Directory */}
        <div className="card">
          <div className="hd">
            <h2>Employees<small> {list.length} shown{group ? ` · ${group}` : ""}</small></h2>
            <div className="ctl">
              <input id="emp-xf" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden
                onChange={(e) => { loadFile(e.target.files?.[0]); e.target.value = ""; }} />
              <button className="xb" disabled={busy} onClick={() => document.getElementById("emp-xf")?.click()} title="Choose an .xlsx file, or drop it anywhere on this page">
                {busy ? "Reading…" : "⬆ Update from Excel"}
              </button>
              <button className="xb alt" disabled={!P.length} onClick={downloadJson} title="Save the current list as employees.json">⬇ JSON</button>
              <div className="tg">
                <button className={view === "cards" ? "on" : ""} onClick={() => setView("cards")}>Flip cards</button>
                <button className={view === "table" ? "on" : ""} onClick={() => setView("table")}>Table</button>
              </div>
              <select className="f" value={company} onChange={(e) => setCompany(e.target.value)} aria-label="Company">
                <option value="">All companies</option>
                {companies.map((c) => <option key={c}>{c}</option>)}
              </select>
              <select className="f" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
                <option value="">All status</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="ON_LEAVE">On leave</option>
              </select>
            </div>
          </div>

          <div className="tg bg rolef">
            <button className={!group ? "on" : ""} onClick={() => setGroup("")}>All ({P.length})</button>
            {groups.map(([g, n]) => (
              <button key={g} className={group === g ? "on" : ""} onClick={() => setGroup(group === g ? "" : g)}>{g} ({n})</button>
            ))}
          </div>

          <div className="bar">
            <div className="sr">
              <span aria-hidden="true">🔍</span>
              <input type="search" placeholder="Search name, ID, job title, group, company…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search employees" />
              {q && <button className="clr" onClick={() => setQ("")} aria-label="Clear search">✕</button>}
            </div>
            {view === "table" && (
              <label className="rp">Show
                <select className="f" value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Rows per page">
                  {ROW_CHOICES.map((n) => <option key={n} value={n}>{n ? `${n} rows` : "All rows"}</option>)}
                </select>
              </label>
            )}
            <span className="cnt">{view === "table" ? `Showing ${from}–${to} of ${list.length}` : `${list.length} shown`}</span>
          </div>

          {view === "cards" ? (
            <>
              <div className="opgrid">
                {list.map((e) => {
                  const st = stat(e.status);
                  return (
                    <div key={e._id} className={"flip" + (flipped === e._id ? " on" : "")} tabIndex={0} role="button"
                      aria-label={`${e.name}, ${e.jobTitle ?? ""}`}
                      onClick={() => onCard(e)}
                      onKeyDown={(ev) => ev.key === "Enter" && setOpen(e)}>
                      <div className="flip-in">
                        <div className="face front">
                          <div className="av">{initials(clean(e.name))}</div>
                          <div className="on">{e.name}</div>
                          <div className="oid">{title(clean(e.jobTitle)) || "–"}</div>
                          <div className="rcs"><span className="rc">{clean(e.group) || "–"}</span><span className="rc">{clean(e.companyName) || "–"}</span></div>
                          <div className="fv">{clean(e.nationality) || "–"} · joined {fmtDate(e.joiningDate)}</div>
                          <div className="val"><span className={"chip " + st.cls}>{st.label}</span>
                            {clean(e.remark) && <span className="rm"> {clean(e.remark)}</span>}</div>
                        </div>
                        <div className="face back">
                          <h5>{e.name}</h5>
                          <div className="sb">{title(clean(e.jobTitle))} · {clean(e.group)}</div>
                          <div className="ci"><b>Employee ID</b><span>{clean(e.employeeId) || "–"}</span></div>
                          <div className="ci"><b>DACO ID</b><span>{missing(e.dacoId) ? "Not available" : e.dacoId}</span></div>
                          <div className="ci"><b>ID number</b><span>{mask(e.idNumber)}</span></div>
                          <div className="ci"><b>Phone</b><span>{clean(e.phoneNumber) || "–"}</span></div>
                          <div className="go">Full details →</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {!list.length && <small className="mut">No employees match.</small>}
              <div className="ohint">{canHover ? "Hover a card to turn it over; click it for full details." : "Tap a card to turn it over, tap again for full details."}</div>
            </>
          ) : (
            <div className="tw">
              <table>
                <thead><tr><th>#</th><th className="l">Name</th><th className="l">Job title</th><th className="l">Group</th><th className="l">Company</th><th>Employee ID</th><th>DACO ID</th><th className="l">Nationality</th><th>Joined</th><th>Status</th><th className="l">Remark</th></tr></thead>
                <tbody>
                  {rows.map((e, i) => (
                    <tr key={e._id}>
                      <td>{(size ? (cur - 1) * size : 0) + i + 1}</td>
                      <td className="l"><button className="lnk" onClick={() => setOpen(e)}>{e.name}</button></td>
                      <td className="l">{title(clean(e.jobTitle))}</td>
                      <td className="l">{e.group}</td>
                      <td className="l">{e.companyName}</td>
                      <td>{e.employeeId}</td>
                      <td>{missing(e.dacoId) ? "–" : e.dacoId}</td>
                      <td className="l">{e.nationality}</td>
                      <td>{fmtDate(e.joiningDate)}</td>
                      <td><span className={"chip " + stat(e.status).cls}>{stat(e.status).label}</span></td>
                      <td className="l">{e.remark}</td>
                    </tr>
                  ))}
                  {!rows.length && <tr><td colSpan={11} className="mut" style={{ padding: 18 }}>No employees match.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
          {view === "table" && size > 0 && pages > 1 && (
            <nav className="pg" aria-label="Pages">
              <button disabled={cur === 1} onClick={() => setPage(cur - 1)}>‹ Prev</button>
              {pageNums(cur, pages).map((n, i) => n === "…"
                ? <span key={"e" + i} className="dots">…</span>
                : <button key={n} className={n === cur ? "on" : ""} aria-current={n === cur ? "page" : undefined} onClick={() => setPage(n)}>{n}</button>)}
              <button disabled={cur === pages} onClick={() => setPage(cur + 1)}>Next ›</button>
            </nav>
          )}
        </div>
      </main>

      {/* Detail window */}
      {open && (
        <div className="vp" onClick={() => setOpen(null)}>
          <div className="vpb" role="dialog" aria-modal="true" aria-label={open.name} onClick={(e) => e.stopPropagation()}>
            <div className="vph">
              <div className="av sm">{initials(clean(open.name))}</div>
              <h3>{open.name}</h3>
              <span className="sp" />
              <span className={"chip " + stat(open.status).cls}>{stat(open.status).label}</span>
              <button className="x" onClick={() => setOpen(null)} aria-label="Close">✕</button>
            </div>
            <dl className="dl">
              <Row k="Job title" v={title(clean(open.jobTitle))} />
              <Row k="Group" v={open.group} />
              <Row k="Company" v={open.companyName} />
              <Row k="Employee ID" v={open.employeeId} />
              <Row k="DACO ID" v={missing(open.dacoId) ? "Not available" : open.dacoId} />
              <Row k="ID number" v={mask(open.idNumber)} />
              <Row k="Nationality" v={open.nationality} />
              <Row k="Joining date" v={fmtDate(open.joiningDate)} />
              <Row k="Phone" v={open.phoneNumber} />
              <Row k="Email" v={open.email} />
              <Row k="Remark" v={open.remark} />
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- small parts ---------- */
function Kpi(p: { cls: string; color: string; label: string; n: number; p: string; pc?: string }) {
  return (
    <div className={"kpi " + p.cls}>
      <div className="ic" style={{ ["--icb" as string]: p.color }}>●</div>
      <div className="b">
        <div className="l">{p.label}</div>
        <div className="v"><span className="n">{p.n}</span><span className="p" style={{ color: p.pc || "var(--mut)" }}>{p.p}</span></div>
      </div>
    </div>
  );
}
const Row = ({ k, v }: { k: string; v?: string }) => (<><dt>{k}</dt><dd>{clean(v) || "–"}</dd></>);

/* ---------- styles (copied from the fleet dashboard) ---------- */
const CSS = `
.emp{--bg:#f5f4f9;--ink:#2a2740;--mut:#64607a;--line:#e7e3f0;--navy:#2b2169;--bar:#7b5ea7;--sel2:#4a3a94;--g:#22a54a;--a:#f5a30a;--r:#e5383b;--grey:#8a97a8;
  background:var(--bg);color:var(--ink);font:14px/1.4 "Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;min-height:100vh}
.emp *{box-sizing:border-box}
.eh{background:linear-gradient(90deg,#211958,#2b2169 40%,#4634a0);color:#fff;padding:14px 22px;border-bottom:4px solid var(--bar)}
.eh h1{margin:0;font-size:25px}.eh .sub{font-size:13px;letter-spacing:.6px;opacity:.9;margin-top:2px}
.emp main{padding:14px 16px 24px;display:grid;gap:14px;max-width:1600px;margin:auto}
.card{background:linear-gradient(180deg,#fff,#fcfbfe);border:1px solid #e4dff0;border-radius:12px;padding:14px 18px;min-width:0;box-shadow:0 1px 0 #dcd5eb,0 12px 24px -16px rgba(43,33,105,.45)}
.emp h2{margin:0 0 8px;font-size:16px;color:var(--navy)}.emp h2 small{font-weight:400;color:var(--mut);font-size:12.5px}
.hd{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}.hd h2{margin:0}
.ctl{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
.kpi{border-radius:12px;padding:12px 14px;display:flex;align-items:center;gap:12px;min-width:0;border:1px solid rgba(43,33,105,.08);min-height:88px;background:linear-gradient(180deg,#fff,var(--kt));box-shadow:0 3px 0 var(--ke),0 12px 20px -14px rgba(43,33,105,.55)}
.kpi .ic{width:44px;height:44px;display:grid;place-items:center;flex:none;border-radius:50%;color:#fff;font-size:16px;background:var(--icb)}
.kpi .b{flex:1;min-width:0}.kpi .l{font-size:13.5px;font-weight:600}.kpi .v{display:flex;align-items:baseline;justify-content:space-between;gap:6px;flex-wrap:wrap}
.kpi .n{font-size:29px;font-weight:700;color:var(--navy)}.kpi .p{font-size:12px;font-weight:700;text-align:right}
.k1{--kt:#efeaf9;--ke:#ddd4f0}.k2{--kt:#e5f5e9;--ke:#c9e8d1}.k3{--kt:#fff3d9;--ke:#f3e0b3}.k4{--kt:#fde9ea;--ke:#f4cdd0}.k5{--kt:#e9e3f6;--ke:#d6cbee}.k7{--kt:#e0f2ef;--ke:#c3e4de}
.ins{margin:0;padding:0;list-style:none}.ins li{padding:7px 0 7px 22px;border-bottom:1px solid var(--line);position:relative;font-size:13.3px}.ins li:last-child{border:0}
.ins li:before{content:"";position:absolute;left:3px;top:12px;width:9px;height:9px;border-radius:50%;background:var(--bar)}.ins li.w:before{background:var(--r)}.ins li.a:before{background:var(--a)}
.tg{display:flex;flex-wrap:wrap}.tg button{border:1px solid #cfc6e6;background:#fff;color:var(--sel2);padding:6px 13px;font:inherit;font-size:12.5px;cursor:pointer;margin-left:-1px}
.tg button:first-child{border-radius:5px 0 0 5px;margin-left:0}.tg button:last-child{border-radius:0 5px 5px 0}.tg button.on{background:var(--sel2);color:#fff;border-color:var(--sel2)}
.tg.bg{gap:6px}.tg.bg button{border-radius:999px!important;margin:0}
.rolef{margin:2px 0 12px}
.f{border:1px solid #cfc6e6;border-radius:6px;padding:6px 9px;font:inherit;font-size:13px;background:#fff;color:var(--ink)}
.opgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr));gap:16px}
.flip{perspective:1100px;cursor:pointer;height:300px;outline:none}
.flip-in{position:relative;display:block;width:100%;height:100%;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.2,.8,.2,1)}
@media (hover:hover){.flip:hover .flip-in{transform:rotateY(180deg)}}.flip.on .flip-in,.flip:focus-visible .flip-in{transform:rotateY(180deg)}
.face{position:absolute;inset:0;-webkit-backface-visibility:hidden;backface-visibility:hidden;border-radius:14px;border:1px solid #e1dbef;padding:16px;display:flex;flex-direction:column;gap:7px;overflow:hidden;box-shadow:0 3px 0 #e2dbf0,0 14px 24px -16px rgba(43,33,105,.55)}
.face.front{background:linear-gradient(180deg,#ece6f8,#fff 46%);align-items:center;text-align:center}
.face.back{transform:rotateY(180deg);background:linear-gradient(160deg,#2b2169,#4a3a94);color:#fff;border-color:#2b2169}
.av{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;font-size:26px;font-weight:700;color:#fff;background:linear-gradient(140deg,#8c70c2,#4a3a94);border:3px solid #fff;box-shadow:0 10px 20px -10px rgba(43,33,105,.65);flex:none}
.av.sm{width:40px;height:40px;font-size:15px;border-width:2px}
.face .on{font-weight:700;font-size:15px;color:var(--navy);line-height:1.25}.face .oid{font-size:12.5px;color:var(--mut)}
.rcs{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}.rc{font-size:11.5px;background:#fff;border:1px solid #d6cdee;color:var(--navy);border-radius:999px;padding:2px 9px}
.fv{font-size:12px;color:var(--mut)}.val{margin-top:auto;width:100%;font-size:11.5px;color:var(--mut)}.rm{display:block;margin-top:4px}
.chip{display:inline-block;border-radius:4px;padding:1px 7px;font-size:11.5px;font-weight:700;color:#fff;white-space:nowrap}.c-r{background:var(--r)}.c-a{background:var(--a)}.c-g{background:var(--grey)}.c-ok{background:var(--g)}
.face.back h5{margin:0;font-size:14px}.face.back .sb{font-size:11.5px;color:#cfc4ee}
.face.back .ci{border-top:1px solid rgba(255,255,255,.18);padding-top:6px;font-size:12px;color:#e7e0f7}.face.back .ci b{display:block;color:#fff;font-weight:600}.face.back .ci span{font-family:ui-monospace,Consolas,monospace;font-size:11.5px}
.face.back .go{margin-top:auto;font-size:12px;color:#fff;font-weight:600;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:6px 10px;text-align:center}
.ohint{font-size:12px;color:var(--mut);margin-top:10px}.mut{color:var(--mut)}
.tw{overflow:auto;max-height:640px;border:1px solid var(--line);border-radius:8px}
.tw table{border-collapse:collapse;width:100%;font-size:13px}.tw th,.tw td{padding:7px 10px;text-align:center;border-bottom:1px solid var(--line);white-space:nowrap}
.tw th{position:sticky;top:0;background:#efeaf9;color:var(--navy);z-index:1}.tw .l{text-align:left}
.lnk{background:none;border:0;color:var(--sel2);font:inherit;font-weight:600;cursor:pointer;padding:0;text-decoration:underline}
.vp{position:fixed;inset:0;background:rgba(28,22,66,.55);display:grid;place-items:center;padding:16px;z-index:50}
.vpb{background:#fff;border-radius:14px;width:min(560px,100%);max-height:90vh;overflow:auto;box-shadow:0 30px 60px -20px rgba(0,0,0,.5)}
.vph{display:flex;align-items:center;gap:10px;padding:14px 18px;background:linear-gradient(90deg,#2b2169,#4a3a94);color:#fff;position:sticky;top:0}
.vph h3{margin:0;font-size:16px}.sp{flex:1}.x{background:rgba(255,255,255,.15);border:0;color:#fff;border-radius:6px;width:30px;height:30px;cursor:pointer}
.dl{display:grid;grid-template-columns:130px 1fr;gap:0;margin:0;padding:6px 18px 16px}.dl dt{color:var(--mut);padding:8px 0;border-bottom:1px solid var(--line)}.dl dd{margin:0;padding:8px 0;border-bottom:1px solid var(--line);font-weight:600;word-break:break-word}
.xb{border:0;background:var(--sel2);color:#fff;border-radius:6px;padding:7px 12px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}.xb.alt{background:#fff;color:var(--sel2);border:1px solid #cfc6e6}.xb:disabled{opacity:.6;cursor:default}
.note{padding:10px 16px;font-size:13px;border-left:4px solid var(--bar)}.note.bad{border-left-color:var(--r);color:#a32024}
.emp.drop:after{content:"Drop the Excel file here";position:fixed;inset:10px;border:3px dashed var(--bar);border-radius:14px;background:rgba(123,94,167,.12);display:grid;place-items:center;font-size:22px;font-weight:700;color:var(--navy);z-index:60;pointer-events:none}
.bar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:0 0 10px}
.sr{display:flex;align-items:center;gap:8px;flex:1 1 280px;max-width:460px;border:1px solid #cfc6e6;border-radius:8px;background:#fff;padding:0 10px}
.sr input{flex:1;border:0;outline:0;font:inherit;padding:8px 0;background:transparent;min-width:0}.sr:focus-within{border-color:var(--sel2);box-shadow:0 0 0 3px rgba(74,58,148,.15)}
.clr{border:0;background:none;color:var(--mut);cursor:pointer;font-size:14px}
.rp{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--mut)}.cnt{margin-left:auto;font-size:12.5px;color:var(--mut)}
.pg{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.pg button{min-width:34px;border:1px solid #cfc6e6;background:#fff;color:var(--sel2);border-radius:6px;padding:6px 10px;font:inherit;font-size:13px;cursor:pointer}
.pg button.on{background:var(--sel2);color:#fff;border-color:var(--sel2)}.pg button:disabled{opacity:.45;cursor:default}.pg .dots{padding:6px 4px;color:var(--mut)}
@media(max-width:1100px){.kpis{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:600px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.opgrid{grid-template-columns:minmax(0,1fr)}.dl{grid-template-columns:100px 1fr}}
`;
