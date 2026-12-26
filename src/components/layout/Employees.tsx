import { Button } from "@/components/ui/button";
import {
  DataTable,
  type Column,
  type FilterOption,
} from "@/components/ui/DataTable";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
<<<<<<< HEAD
import employeesJson from "@/data/employees.json";
import { USE_MOCK } from "@/hooks/useEmployees";
=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
import { useGetAllEmployeesQuery } from "@/redux/features/employees/employees.api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Briefcase,
  Building2,
  Camera,
  CalendarDays,
  Download,
  Edit,
  Eye,
  FileText,
  ImageOff,
  ImagePlus,
  LayoutGrid,
  List,
  MapPin,
  MoreHorizontal,
  Plane,
  Power,
  Trash2Icon,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import {
  deletePhoto,
  loadPhotos,
  photoKey,
  savePhotos,
  toPhoto,
} from "@/hooks/employeePhotos";

/* -------------------------------------------------------------------------- */
/*  Types                                                                      */
/* -------------------------------------------------------------------------- */

export type EMPLOYEE_STATUS = "ACTIVE" | "INACTIVE" | "ON_LEAVE" | "TERMINATED";

export interface IEmployee {
  _id: string;
  name: string;
  jobTitle: string;
  idNumber: string;
  employeeId: string | number;
  dacoId?: string | null;
  group: string;
  joiningDate: Date | string;
  nationality: string;
  companyName: string;
  status: EMPLOYEE_STATUS;
  email?: string;
  phoneNumber?: string;
  gender?: "male" | "female";
  workLocation?: string | null;
  images?: string[];
  remark?: string | null;
}

interface IMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

interface IEmployeesResponse {
  data: IEmployee[];
  meta?: IMeta;
}

/* -------------------------------------------------------------------------- */
/*  Data source                                                                */
/*  Data now comes ONLY from the API:                                          */
/*  GET http://localhost:5000/api/v1/employees/all-Employee                    */
/*  (set the URL in src/redux/features/employees/employees.api.ts)             */
/* -------------------------------------------------------------------------- */

<<<<<<< HEAD
// USE_MOCK = true  -> read from src/data/employees.json (no backend needed)
// USE_MOCK = false -> read from the API (useGetAllEmployeesQuery)
// USE_MOCK comes from "@/hooks/useEmployees": ONE switch for the list page AND the details page.

// Accepts employees.json as a bare [...] array or as { "data": [...] }.
const rawJson = employeesJson as unknown as
  | IEmployee[]
  | { data?: IEmployee[] };

const jsonRows: IEmployee[] = (
  Array.isArray(rawJson) ? rawJson : (rawJson.data ?? [])
).map((e, i) => ({
  ...e,
  _id: String(e._id ?? e.employeeId ?? i), // every card/row needs a unique id
  name: e.name ?? "",
  // "on leave" / "On-Leave" -> "ON_LEAVE"; a missing status counts as ACTIVE
  status: String(e.status || "ACTIVE")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_") as EMPLOYEE_STATUS,
}));

const MOCK_RESPONSE: IEmployeesResponse = {
  data: jsonRows,
  meta: {
    page: 1,
    limit: jsonRows.length,
    total: jsonRows.length,
    totalPage: 1,
  },
};

=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
// If your backend paginates (usually 10 per page), ask for everything.
// Change the param name to match your API (limit, pageSize, per_page...).
// If the hook takes no arguments, set this to undefined.
const FETCH_ARGS: { limit: number } | undefined = { limit: 1000 };

/* -------------------------------------------------------------------------- */
/*  Static config                                                              */
/* -------------------------------------------------------------------------- */

const statusBadge: Record<string, string> = {
  ACTIVE:
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  ON_LEAVE:
    "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20",
  TERMINATED:
    "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20",
  INACTIVE:
    "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/20",
};

const statusFilterOptions: FilterOption[] = [
  { label: "Active", value: "ACTIVE" },
  { label: "On leave", value: "ON_LEAVE" },
  { label: "Terminated", value: "TERMINATED" },
  { label: "Inactive", value: "INACTIVE" },
];

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const formatDate = (date: Date | string | undefined | null) => {
  if (!date) return "—";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC", // dates are stored as UTC midnight; avoids off-by-one days
  });
};

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

// status text colour on the card (green / amber / red)
const statusText: Record<string, string> = {
  ACTIVE: "emp-ok",
  ON_LEAVE: "emp-am",
  TERMINATED: "emp-rd",
  INACTIVE: "emp-gy",
};

/* Flip-card style (scoped with the emp- prefix). */
const EMP_CARD_CSS = `
.emp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}
.emp-wrap{position:relative}
.emp-flip{perspective:1100px;cursor:pointer;height:356px;outline:none;border-radius:14px}
.emp-flip:focus-visible{box-shadow:0 0 0 3px rgba(123,94,167,.45)}
.emp-in{position:relative;display:block;width:100%;height:100%;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.2,.8,.2,1)}
@media (hover:hover){.emp-flip:hover .emp-in{transform:rotateY(180deg)}}
.emp-flip.on .emp-in,.emp-flip:focus-visible .emp-in{transform:rotateY(180deg)}
.emp-face{position:absolute;inset:0;-webkit-backface-visibility:hidden;backface-visibility:hidden;border-radius:14px;border:1px solid #e1dbef;padding:16px;display:flex;flex-direction:column;gap:7px;overflow:hidden;box-shadow:0 3px 0 #e2dbf0,0 14px 24px -16px rgba(43,33,105,.55)}
.emp-front{background:linear-gradient(180deg,#ece6f8 0,#fff 46%);align-items:center;text-align:center}
.emp-back{gap:5px;transform:rotateY(180deg);background:linear-gradient(160deg,#2b2169 0%,#4a3a94 100%);color:#fff;border-color:#2b2169}
.emp-ph{width:92px;height:112px;object-fit:cover;border-radius:12px;border:3px solid #fff;box-shadow:0 10px 20px -10px rgba(43,33,105,.65);flex:none}
.emp-ph.ini{display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700;color:#fff;background:linear-gradient(140deg,#8c70c2,#4a3a94)}
.emp-no{position:absolute;top:12px;left:14px;font:600 11px ui-monospace,Consolas,monospace;color:#7b6fa3}
.emp-name{font-weight:700;font-size:15px;color:#2b2169;line-height:1.25;margin-top:2px}
.emp-oid{font-size:12px;color:#64607a}.emp-oid b{font-family:ui-monospace,Consolas,monospace;color:#2a2740;font-weight:600}
.emp-rcs{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}
.emp-rc{font-size:11.5px;background:#fff;border:1px solid #d6cdee;color:#2b2169;border-radius:999px;padding:2px 9px;box-shadow:0 1px 0 #e6e0f2;text-transform:capitalize}
.emp-fv{font-size:12px;color:#64607a;display:flex;align-items:center;gap:5px}.emp-fv svg{color:#7b5ea7;width:14px;height:14px}
.emp-val{margin-top:auto;width:100%;font-size:11.5px;color:#64607a;text-align:left}
.emp-vt{display:flex;justify-content:space-between;gap:6px}.emp-vt b{color:#1b9a42}.emp-vt b.emp-am{color:#c27c00}.emp-vt b.emp-rd{color:#e5383b}.emp-vt b.emp-gy{color:#64748b}
.emp-back h5{margin:0;font-size:14px;line-height:1.3;padding-right:26px}.emp-sb{font-size:11.5px;color:#cfc4ee;text-transform:capitalize;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.emp-ci{border-top:1px solid rgba(255,255,255,.18);padding-top:5px;font-size:11.5px;line-height:1.45;color:#e7e0f7}
.emp-ci b{display:block;color:#fff;font-weight:600}.emp-ci span{font-family:ui-monospace,Consolas,monospace;font-size:11.5px;word-break:break-all}
.emp-ci.rm{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.emp-go{margin-top:auto;font-size:12px;color:#fff;font-weight:600;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:6px 10px;text-align:center}
.emp-act{position:absolute;top:8px;right:8px;z-index:5}
.emp-hint{font-size:12px;color:#64607a;margin-top:2px}
/* dark theme */
.dark .emp-front{background:linear-gradient(180deg,#2a2450 0,#17142e 46%);border-color:#3a3367}
.dark .emp-name{color:#ece8ff}.dark .emp-oid,.dark .emp-fv,.dark .emp-val{color:#aaa4c8}.dark .emp-oid b{color:#fff}
.dark .emp-rc{background:#241f45;border-color:#3d3670;color:#e4defa}.dark .emp-no{color:#9a92c4}
@media(max-width:600px){.emp-grid{grid-template-columns:minmax(0,1fr)}}
`;

<<<<<<< HEAD
/* >>>>>>>>>> NEW: employee photos (helpers live in @/hooks/employeePhotos) <<<<<<<<<< */
const keyify = (v: unknown) =>
  String(v ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
/* >>>>>>>>>> END NEW <<<<<<<<<< */
=======
// photo helpers live in @/hooks/employeePhotos
const keyify = (v: unknown) => String(v ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302

/** 1 2 3 4 5 … 25  |  1 … 11 [12] 13 … 25  |  1 … 21 22 23 24 25 */
const pageNums = (cur: number, pages: number): (number | "…")[] => {
  const range = (a: number, b: number) =>
    Array.from({ length: b - a + 1 }, (_, i) => a + i);
  if (pages <= 7) return range(1, pages);
  if (cur <= 4) return [...range(1, 5), "…", pages];
  if (cur >= pages - 3) return [1, "…", ...range(pages - 4, pages)];
  return [1, "…", cur - 1, cur, cur + 1, "…", pages];
};

/** Case/space-insensitive key so "labor" and "Labor" are treated as the same value. */
const norm = (s?: string | null) => (s ?? "").trim().toLowerCase();

/** Fixes known typos in remarks for display, search and export. */
const cleanRemark = (remark?: string | null) => {
  const r = (remark ?? "").trim();
  if (!r) return "";
  if (norm(r) === "complted") return "Completed";
  return r;
};

/** Unique, case-insensitive dropdown options. Keeps the first spelling found. */
const buildOptions = (values: (string | null | undefined)[]) => {
  const map = new Map<string, string>();
  values.forEach((v) => {
    const label = (v ?? "").trim();
    if (label && !map.has(norm(label))) map.set(norm(label), label);
  });
  return [...map.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
};

/** Accepts `[...]`, `{ data: [...] }`, `{ data: { data: [...] } }`, `{ data: { employees: [...] } }` or `{ employees: [...] }`. */
const extractEmployees = (payload: unknown): IEmployee[] => {
  if (Array.isArray(payload)) return payload as IEmployee[];
<<<<<<< HEAD
  const data = (payload as IEmployeesResponse | undefined)?.data;
  return Array.isArray(data) ? data : [];
=======
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = payload as any;
  const list = p?.data?.data ?? p?.data?.employees ?? p?.data ?? p?.employees;
  return Array.isArray(list) ? list : [];
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
};

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function Employees() {
  // API shape:
  // { statusCode, success, message, meta: { page, limit, total, totalPage }, data: IEmployee[] }
  const {
<<<<<<< HEAD
    data: apiResponse,
    isLoading: apiLoading,
    isError: apiError,
  } = useGetAllEmployeesQuery(FETCH_ARGS as never, { skip: USE_MOCK }) as {
    data?: IEmployeesResponse | IEmployee[];
    isLoading: boolean;
    isError: boolean;
  };

  const response = USE_MOCK ? MOCK_RESPONSE : apiResponse;
  const isLoading = USE_MOCK ? false : apiLoading;
  const isError = USE_MOCK ? false : apiError;

  const employees: IEmployee[] = useMemo(
    () => extractEmployees(response),
    [response],
  );

  const serverMeta = Array.isArray(response) ? undefined : response?.meta;
  // True when the server has more rows than we received (server-side pagination).
  const isPartial =
    !!serverMeta && serverMeta.total > employees.length && employees.length > 0;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [pageSize, setPageSize] = useState(10); // 0 = show all
  const [page, setPage] = useState(1);
  /* >>>>>>>>>> NEW: photos state <<<<<<<<<< */
=======
    data: response,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetAllEmployeesQuery(FETCH_ARGS as never) as {
    data?: IEmployeesResponse | IEmployee[];
    isLoading: boolean;
    isError: boolean;
    error?: unknown;
    refetch: () => void;
  };

  const employees: IEmployee[] = useMemo(
    () => extractEmployees(response),
    [response],
  );

  const serverMeta = Array.isArray(response) ? undefined : response?.meta;
  // True when the server has more rows than we received (server-side pagination).
  const isPartial =
    !!serverMeta && serverMeta.total > employees.length && employees.length > 0;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [pageSize, setPageSize] = useState(10); // 0 = show all
  const [page, setPage] = useState(1);

  /* ----- photos ----- */
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const photoTarget = useRef<IEmployee | null>(null); // employee chosen in the ⋯ menu
  const onePhotoInput = useRef<HTMLInputElement>(null);
  const bulkPhotoInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
<<<<<<< HEAD
    loadPhotos()
      .then(setPhotos)
      .catch(() => {
        /* private mode etc. – photos just won't be remembered */
      });
  }, []);
  const photoOf = (e: IEmployee) => photos[photoKey(e)] || e.images?.[0] || "";
  /* >>>>>>>>>> END NEW <<<<<<<<<< */
  const [flippedId, setFlippedId] = useState<string | null>(null); // touch screens: 1st tap turns the card, 2nd opens it
  /* >>>>>>>>>> NEW: cards / table switch (remembered in this browser) <<<<<<<<<< */
  const [view, setViewState] = useState<"cards" | "table">(() => {
    try {
      return localStorage.getItem("employees-view") === "table"
        ? "table"
        : "cards";
=======
    loadPhotos().then(setPhotos).catch(() => { /* private mode etc. – photos just won't be remembered */ });
  }, []);
  const photoOf = (e: IEmployee) => photos[photoKey(e)] || e.images?.[0] || "";

  const [flippedId, setFlippedId] = useState<string | null>(null); // touch screens: 1st tap turns the card, 2nd opens it

  /* ----- cards / table switch (remembered in this browser) ----- */
  const [view, setViewState] = useState<"cards" | "table">(() => {
    try {
      return localStorage.getItem("employees-view") === "table" ? "table" : "cards";
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    } catch {
      return "cards";
    }
  });
  const setView = (v: "cards" | "table") => {
    setViewState(v);
<<<<<<< HEAD
    try {
      localStorage.setItem("employees-view", v);
    } catch {
      /* ignore */
    }
  };
  /* >>>>>>>>>> END NEW <<<<<<<<<< */
=======
    try { localStorage.setItem("employees-view", v); } catch { /* ignore */ }
  };
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302

  /* ----- Action Handlers ----- */

  const handleViewDetails = (employee: IEmployee) => {
<<<<<<< HEAD
    // toast.info(`Viewing details for ${employee.name}`);
    // Open View Modal or Navigate to route
=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    window.location.href = `/EmployeeDetails/${employee._id}`;
  };

  const handleEdit = (employee: IEmployee) => {
<<<<<<< HEAD
    // toast.info(`Editing employee ${employee.name}`);

=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    window.location.href = `/EmployeeDetails/${employee._id}`;
  };

  const handleToggleStatus = (employee: IEmployee) => {
    const newStatus = employee.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    toast.success(`Updated status for ${employee.name} to ${newStatus}`);
    // Trigger RTK Query update mutation here
  };

  const handleDelete = (employee: IEmployee) => {
    if (confirm(`Are you sure you want to delete ${employee.name}?`)) {
      toast.success(`Deleted ${employee.name}`);
      // Trigger RTK Query delete mutation here
    }
  };

<<<<<<< HEAD
  /* >>>>>>>>>> NEW: the action button, shared by the table and the cards <<<<<<<<<< */
=======
  /* ----- photo actions ----- */
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
  const rememberPhotos = async (items: [string, string][]) => {
    setPhotos((p) => ({ ...p, ...Object.fromEntries(items) }));
    try {
      await savePhotos(items);
    } catch {
<<<<<<< HEAD
      toast.error(
        "Photo shown, but this browser could not save it for next time",
      );
=======
      toast.error("Photo shown, but this browser could not save it for next time");
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    }
  };

  const addOnePhoto = async (file?: File) => {
    const e = photoTarget.current;
    if (!file || !e) return;
<<<<<<< HEAD
    if (!file.type.startsWith("image/"))
      return void toast.error("Please choose an image (JPG, PNG, WEBP)");
=======
    if (!file.type.startsWith("image/")) return void toast.error("Please choose an image (JPG, PNG, WEBP)");
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    try {
      await rememberPhotos([[photoKey(e), await toPhoto(file)]]);
      toast.success(`Photo updated for ${e.name}`);
    } catch (err) {
<<<<<<< HEAD
      toast.error(
        `Could not use this picture: ${err instanceof Error ? err.message : "error"}`,
      );
=======
      toast.error(`Could not use this picture: ${err instanceof Error ? err.message : "error"}`);
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    }
  };

  /** many pictures at once – file name = Employee ID, ID/Iqama, DACO ID or full name (e.g. 67621.jpg) */
  const addManyPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const lookup = new Map<string, IEmployee>();
    employees.forEach((e) => {
      [e.employeeId, e.idNumber, e.dacoId, e.name].forEach((v) => {
        const k = keyify(v);
        if (k && !lookup.has(k)) lookup.set(k, e);
      });
    });
    const items: [string, string][] = [];
    const unmatched: string[] = [];
    let bad = 0;
    for (const f of Array.from(files)) {
      const base = f.name.replace(/\.[^.]+$/, "");
      const emp = lookup.get(keyify(base));
<<<<<<< HEAD
      if (!emp) {
        unmatched.push(f.name);
        continue;
      }
      try {
        items.push([photoKey(emp), await toPhoto(f)]);
      } catch {
        bad++;
      }
    }
    if (items.length) await rememberPhotos(items);
    if (items.length)
      toast.success(
        `${items.length} photo${items.length > 1 ? "s" : ""} added`,
      );
    if (unmatched.length || bad)
      toast.error(
        `${unmatched.length + bad} file(s) not used` +
          (unmatched.length
            ? ` – no employee for: ${unmatched.slice(0, 4).join(", ")}${unmatched.length > 4 ? " …" : ""}`
            : "") +
          (bad ? ` · ${bad} not readable as image` : ""),
=======
      if (!emp) { unmatched.push(f.name); continue; }
      try { items.push([photoKey(emp), await toPhoto(f)]); } catch { bad++; }
    }
    if (items.length) await rememberPhotos(items);
    if (items.length) toast.success(`${items.length} photo${items.length > 1 ? "s" : ""} added`);
    if (unmatched.length || bad)
      toast.error(
        `${unmatched.length + bad} file(s) not used` +
        (unmatched.length ? ` – no employee for: ${unmatched.slice(0, 4).join(", ")}${unmatched.length > 4 ? " …" : ""}` : "") +
        (bad ? ` · ${bad} not readable as image` : ""),
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
      );
  };

  const removePhoto = async (e: IEmployee) => {
<<<<<<< HEAD
    setPhotos((p) => {
      const n = { ...p };
      delete n[photoKey(e)];
      return n;
    });
    try {
      await deletePhoto(photoKey(e));
    } catch {
      /* ignore */
    }
    toast.success(`Photo removed for ${e.name}`);
  };

=======
    setPhotos((p) => { const n = { ...p }; delete n[photoKey(e)]; return n; });
    try { await deletePhoto(photoKey(e)); } catch { /* ignore */ }
    toast.success(`Photo removed for ${e.name}`);
  };

  /* ----- the action button, shared by the table and the cards ----- */
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
  const renderActions = (e: IEmployee) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Open action menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[160px]">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => handleViewDetails(e)}>
          <Eye className="mr-2 h-4 w-4 text-muted-foreground" />
          View Details
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleEdit(e)}>
          <Edit className="mr-2 h-4 w-4 text-blue-500" />
          Edit Profile
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleToggleStatus(e)}>
          <Power className="mr-2 h-4 w-4 text-amber-500" />
          Toggle Status
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            photoTarget.current = e;
            onePhotoInput.current?.click();
          }}
        >
          <Camera className="mr-2 h-4 w-4 text-violet-500" />
          {photoOf(e) ? "Change Photo" : "Add Photo"}
        </DropdownMenuItem>
        {photos[photoKey(e)] && (
          <DropdownMenuItem onClick={() => removePhoto(e)}>
            <ImageOff className="mr-2 h-4 w-4 text-muted-foreground" />
            Remove Photo
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => handleDelete(e)}
          className="text-destructive focus:text-destructive"
        >
          <Trash2Icon className="mr-2 h-4 w-4" />
          Delete Record
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
<<<<<<< HEAD
  /* >>>>>>>>>> END NEW <<<<<<<<<< */

  const canHover =
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(hover:hover)").matches;
=======

  const canHover =
    typeof window !== "undefined" && !!window.matchMedia?.("(hover:hover)").matches;
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
  const onCardClick = (e: IEmployee) => {
    if (!canHover && flippedId !== e._id) return setFlippedId(e._id);
    handleViewDetails(e);
  };

  /* ----- dropdown options built from the data ----- */

  const groupOptions = useMemo(
    () => buildOptions(employees.map((e) => e.group)),
    [employees],
  );
  const positionOptions = useMemo(
    () => buildOptions(employees.map((e) => e.jobTitle)),
    [employees],
  );
  const companyOptions = useMemo(
    () => buildOptions(employees.map((e) => e.companyName)),
    [employees],
  );

  // Only show the work location column when at least one record has a value.
  const hasWorkLocation = useMemo(
    () => employees.some((e) => !!e.workLocation),
    [employees],
  );

  /* ----- summary stats + card config ----- */
  /* INACTIVE employees are NOT counted in "Total Employees" */
  const stats = useMemo(() => {
    const inactive = employees.filter((e) => e.status === "INACTIVE").length;
    const onLeave = employees.filter((e) => e.status === "ON_LEAVE").length;
    const active = employees.filter((e) => e.status === "ACTIVE").length;
    return {
      total: employees.length - inactive, // excludes inactive
      active,
      onLeave,
      inactive,
    };
  }, [employees]);

<<<<<<< HEAD
  /* >>>>>>>>>> CHANGED: card style (gradient, round icon, % of all records) <<<<<<<<<< */
=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
  const pct = (n: number) => {
    if (!employees.length || !n) return "0%";
    const p = Math.round((n / employees.length) * 100);
    return p === 0 ? "<1%" : `${p}%`;
  };

  const statCards = [
    {
<<<<<<< HEAD
      label: "Total Employees",
      value: stats.total,
      hint: "Excluding inactive",
      badge: pct(stats.total),
      icon: Users,
      filter: "all",
      card: "to-primary/10 border-primary/15 border-b-primary/30",
      iconBg: "bg-primary",
      badgeColor: "text-primary",
    },
    {
      label: "Active",
      value: stats.active,
      hint: "Currently working",
      badge: pct(stats.active),
      icon: UserCheck,
      filter: "ACTIVE",
      card: "to-emerald-500/10 border-emerald-500/15 border-b-emerald-500/40",
      iconBg: "bg-emerald-500",
      badgeColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "On Vacation",
      value: stats.onLeave,
      hint: "Currently on leave",
      badge: pct(stats.onLeave),
      icon: Plane,
      filter: "ON_LEAVE",
      card: "to-amber-500/10 border-amber-500/15 border-b-amber-500/40",
      iconBg: "bg-amber-500",
      badgeColor: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Inactive",
      value: stats.inactive,
      hint: "Not counted in total",
      badge: pct(stats.inactive),
      icon: UserX,
      filter: "INACTIVE",
      card: "to-slate-500/10 border-slate-500/15 border-b-slate-500/40",
      iconBg: "bg-slate-500",
      badgeColor: "text-slate-600 dark:text-slate-400",
    },
  ];
  /* >>>>>>>>>> END CHANGED <<<<<<<<<< */

  /* ----- filtering ----- */

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return employees.filter((e) => {
      const haystack = [
        e.name,
        e.email,
        String(e.employeeId ?? ""),
        e.idNumber,
        e.dacoId,
        e.jobTitle,
        e.group,
        e.companyName,
        e.nationality,
        e.workLocation,
        e.phoneNumber,
        cleanRemark(e.remark),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        (!q || haystack.includes(q)) &&
        (statusFilter === "all" || e.status === statusFilter) &&
        (groupFilter === "all" || norm(e.group) === groupFilter) &&
        (positionFilter === "all" || norm(e.jobTitle) === positionFilter) &&
        (companyFilter === "all" || norm(e.companyName) === companyFilter)
      );
    });
  }, [
    employees,
    search,
    statusFilter,
    groupFilter,
    positionFilter,
    companyFilter,
  ]);

  /* >>>>>>>>>> NEW: serial numbers (INACTIVE employees are skipped and show "--") <<<<<<<<<< */
  // Numbers the whole filtered list (not just this page), so page 2 continues
  // from where page 1 ended. Inactive employees get no number.
  const serialMap = useMemo(() => {
    const map = new Map<string, number>();
    let n = 0;
    filtered.forEach((e) => {
      if (e.status !== "INACTIVE") map.set(e._id, ++n);
    });
    return map;
  }, [filtered]);
  /* >>>>>>>>>> END NEW <<<<<<<<<< */

  /* ----- pagination (slices `filtered`, not the raw list) ----- */

  const paginated = useMemo(() => {
    if (pageSize === 0) return filtered;
    return filtered.slice((page - 1) * pageSize, page * pageSize);
  }, [filtered, page, pageSize]);

  const resetPage = () => setPage(1);
  /* >>>>>>>>>> NEW: page numbers for the cards view <<<<<<<<<< */
  const totalPages =
    pageSize === 0 ? 1 : Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  /* >>>>>>>>>> END NEW <<<<<<<<<< */

  /* ----- exports (always export the filtered set, not just this page) ----- */

  const exportExcel = () => {
    if (!filtered.length) {
      toast.error("Nothing to export with these filters");
      return;
    }

    const rows = filtered.map((e) => ({
      "Employee ID": e.employeeId,
      "ID / Iqama": e.idNumber,
      "DACO ID": e.dacoId ?? "",
      Name: e.name,
      Email: e.email ?? "",
      Phone: e.phoneNumber ?? "",
      Gender: e.gender ?? "",
      Position: e.jobTitle,
      Department: e.group,
      Company: e.companyName,
      Nationality: e.nationality,
      "Work location": e.workLocation ?? "",
      Status: e.status,
      Remark: cleanRemark(e.remark),
      "Joining date": formatDate(e.joiningDate),
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet["!cols"] = Object.keys(rows[0]).map(() => ({ wch: 18 }));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Employees");
    XLSX.writeFile(workbook, `employees-${Date.now()}.xlsx`);
    toast.success(`Exported ${filtered.length} employees to Excel`);
  };

  const exportPDF = () => {
    if (!filtered.length) {
      toast.error("Nothing to export with these filters");
      return;
    }

    const doc = new jsPDF("landscape");
    doc.setFontSize(14);
    doc.text("Employee directory", 14, 15);
    doc.setFontSize(9);
    doc.text(
      `${filtered.length} employees · generated ${formatDate(new Date())}`,
      14,
      21,
    );

    autoTable(doc, {
      startY: 26,
      head: [
        [
          "Emp ID",
          "ID / Iqama",
          "DACO ID",
          "Name",
          "Position",
          "Department",
          "Company",
          "Nationality",
          "Status",
          "Remark",
        ],
      ],
      body: filtered.map((e) => [
        String(e.employeeId),
        e.idNumber,
        e.dacoId ?? "—",
        e.name,
        e.jobTitle,
        e.group,
        e.companyName,
        e.nationality,
        e.status.replace(/_/g, " "),
        cleanRemark(e.remark) || "—",
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [34, 34, 34] },
    });

    doc.save(`employees-${Date.now()}.pdf`);
    toast.success(`Exported ${filtered.length} employees to PDF`);
  };

  /* ----- columns ----- */

  const columns: Column<IEmployee>[] = [
    /* >>>>>>>>>> CHANGED: "#" column shows "--" for INACTIVE employees <<<<<<<<<< */
=======
      label: "Total Employees", value: stats.total, hint: "Excluding inactive", badge: pct(stats.total),
      icon: Users, filter: "all",
      card: "to-primary/10 border-primary/15 border-b-primary/30",
      iconBg: "bg-primary", badgeColor: "text-primary",
    },
    {
      label: "Active", value: stats.active, hint: "Currently working", badge: pct(stats.active),
      icon: UserCheck, filter: "ACTIVE",
      card: "to-emerald-500/10 border-emerald-500/15 border-b-emerald-500/40",
      iconBg: "bg-emerald-500", badgeColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "On Vacation", value: stats.onLeave, hint: "Currently on leave", badge: pct(stats.onLeave),
      icon: Plane, filter: "ON_LEAVE",
      card: "to-amber-500/10 border-amber-500/15 border-b-amber-500/40",
      iconBg: "bg-amber-500", badgeColor: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Inactive", value: stats.inactive, hint: "Not counted in total", badge: pct(stats.inactive),
      icon: UserX, filter: "INACTIVE",
      card: "to-slate-500/10 border-slate-500/15 border-b-slate-500/40",
      iconBg: "bg-slate-500", badgeColor: "text-slate-600 dark:text-slate-400",
    },
  ];

  /* ----- filtering ----- */

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return employees.filter((e) => {
      const haystack = [
        e.name,
        e.email,
        String(e.employeeId ?? ""),
        e.idNumber,
        e.dacoId,
        e.jobTitle,
        e.group,
        e.companyName,
        e.nationality,
        e.workLocation,
        e.phoneNumber,
        cleanRemark(e.remark),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        (!q || haystack.includes(q)) &&
        (statusFilter === "all" || e.status === statusFilter) &&
        (groupFilter === "all" || norm(e.group) === groupFilter) &&
        (positionFilter === "all" || norm(e.jobTitle) === positionFilter) &&
        (companyFilter === "all" || norm(e.companyName) === companyFilter)
      );
    });
  }, [
    employees,
    search,
    statusFilter,
    groupFilter,
    positionFilter,
    companyFilter,
  ]);

  /* ----- serial numbers (INACTIVE employees are skipped and show "--") ----- */
  // Numbers the whole filtered list (not just this page), so page 2 continues
  // from where page 1 ended. Inactive employees get no number.
  const serialMap = useMemo(() => {
    const map = new Map<string, number>();
    let n = 0;
    filtered.forEach((e) => {
      if (e.status !== "INACTIVE") map.set(e._id, ++n);
    });
    return map;
  }, [filtered]);

  /* ----- pagination (slices `filtered`, not the raw list) ----- */

  const paginated = useMemo(() => {
    if (pageSize === 0) return filtered;
    return filtered.slice((page - 1) * pageSize, page * pageSize);
  }, [filtered, page, pageSize]);

  const resetPage = () => setPage(1);
  const totalPages =
    pageSize === 0 ? 1 : Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);

  /* ----- exports (always export the filtered set, not just this page) ----- */

  const exportExcel = () => {
    if (!filtered.length) {
      toast.error("Nothing to export with these filters");
      return;
    }

    const rows = filtered.map((e) => ({
      "Employee ID": e.employeeId,
      "ID / Iqama": e.idNumber,
      "DACO ID": e.dacoId ?? "",
      Name: e.name,
      Email: e.email ?? "",
      Phone: e.phoneNumber ?? "",
      Gender: e.gender ?? "",
      Position: e.jobTitle,
      Department: e.group,
      Company: e.companyName,
      Nationality: e.nationality,
      "Work location": e.workLocation ?? "",
      Status: e.status,
      Remark: cleanRemark(e.remark),
      "Joining date": formatDate(e.joiningDate),
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet["!cols"] = Object.keys(rows[0]).map(() => ({ wch: 18 }));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Employees");
    XLSX.writeFile(workbook, `employees-${Date.now()}.xlsx`);
    toast.success(`Exported ${filtered.length} employees to Excel`);
  };

  const exportPDF = () => {
    if (!filtered.length) {
      toast.error("Nothing to export with these filters");
      return;
    }

    const doc = new jsPDF("landscape");
    doc.setFontSize(14);
    doc.text("Employee directory", 14, 15);
    doc.setFontSize(9);
    doc.text(
      `${filtered.length} employees · generated ${formatDate(new Date())}`,
      14,
      21,
    );

    autoTable(doc, {
      startY: 26,
      head: [
        [
          "Emp ID",
          "ID / Iqama",
          "DACO ID",
          "Name",
          "Position",
          "Department",
          "Company",
          "Nationality",
          "Status",
          "Remark",
        ],
      ],
      body: filtered.map((e) => [
        String(e.employeeId),
        e.idNumber,
        e.dacoId ?? "—",
        e.name,
        e.jobTitle,
        e.group,
        e.companyName,
        e.nationality,
        e.status.replace(/_/g, " "),
        cleanRemark(e.remark) || "—",
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [34, 34, 34] },
    });

    doc.save(`employees-${Date.now()}.pdf`);
    toast.success(`Exported ${filtered.length} employees to PDF`);
  };

  /* ----- columns ----- */

  const columns: Column<IEmployee>[] = [
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    {
      key: "sr",
      label: "#",
      render: (e) => {
        const sr = serialMap.get(e._id);
        return (
          <span className="text-xs text-muted-foreground font-mono">
            {sr ?? "--"}
          </span>
        );
      },
    },
<<<<<<< HEAD
    /* >>>>>>>>>> END CHANGED <<<<<<<<<< */
=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    {
      key: "employeeId",
      label: "Emp ID / Iqama",
      render: (e) => (
        <div className="min-w-[110px]">
          <p className="font-semibold text-xs text-primary">{e.employeeId}</p>
          <p className="text-[11px] text-muted-foreground font-mono">
            {e.idNumber}
          </p>
        </div>
      ),
    },
    {
      key: "name",
      label: "Employee",
      render: (e) => (
        <div className="flex items-center gap-2.5 min-w-[190px]">
          {photoOf(e) ? (
            <img
              src={photoOf(e)}
              alt={e.name}
              className="h-8 w-8 rounded-full object-cover shrink-0 border border-border"
            />
          ) : (
            <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 font-bold text-xs border border-primary/20">
              {initials(e.name)}
            </div>
          )}
          <div className="truncate">
            <p className="font-medium text-xs leading-none text-foreground truncate">
              {e.name}
            </p>
            <p className="text-[11px] text-muted-foreground truncate mt-1">
              {e.email || e.phoneNumber || "—"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "jobTitle",
      label: "Position",
      render: (e) => (
        <div className="flex items-center gap-1.5 min-w-[130px]">
          <Briefcase className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-xs font-semibold bg-accent/50 px-2 py-0.5 rounded-md border border-accent capitalize">
            {e.jobTitle}
          </span>
        </div>
      ),
    },
    {
      key: "group",
      label: "Department",
      render: (e) => (
<<<<<<< HEAD
        <span className="text-xs font-medium min-w-[120px] block">
          {e.group}
        </span>
=======
        <span className="text-xs font-medium min-w-[120px] block">{e.group}</span>
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
      ),
    },
    {
      key: "companyName",
      label: "Company",
      render: (e) => (
        <div className="flex items-center gap-1.5 min-w-[110px]">
          <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-xs font-medium">{e.companyName}</span>
        </div>
      ),
    },
    {
      key: "dacoId",
      label: "DACO ID",
      render: (e) => (
        <span className="text-xs font-mono text-muted-foreground whitespace-nowrap">
          {e.dacoId || "—"}
        </span>
      ),
    },
    {
      key: "nationality",
      label: "Nationality",
      render: (e) => (
        <span className="text-xs font-medium whitespace-nowrap">
          {e.nationality}
        </span>
      ),
    },
    ...(hasWorkLocation
      ? [
<<<<<<< HEAD
          {
            key: "workLocation",
            label: "Work location",
            render: (e: IEmployee) => (
              <div className="flex items-center gap-1.5 min-w-[110px]">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs truncate">
                  {e.workLocation || "—"}
                </span>
              </div>
            ),
          } as Column<IEmployee>,
        ]
=======
        {
          key: "workLocation",
          label: "Work location",
          render: (e: IEmployee) => (
            <div className="flex items-center gap-1.5 min-w-[110px]">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-xs truncate">{e.workLocation || "—"}</span>
            </div>
          ),
        } as Column<IEmployee>,
      ]
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
      : []),
    {
      key: "joiningDate",
      label: "Joined",
      render: (e) => (
        <span className="text-xs text-muted-foreground font-mono whitespace-nowrap">
          {formatDate(e.joiningDate)}
        </span>
      ),
    },
<<<<<<< HEAD
    /* >>>>>>>>>> CHANGED: remark shows the full sentence (wraps, no truncate) <<<<<<<<<< */
=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    {
      key: "remark",
      label: "Remark",
      render: (e) => {
        const remark = cleanRemark(e.remark);
        return (
          <span
            className="text-xs text-muted-foreground italic block min-w-[180px] max-w-[300px] whitespace-normal break-words"
            title={remark}
          >
            {remark || "—"}
          </span>
        );
      },
    },
<<<<<<< HEAD
    /* >>>>>>>>>> END CHANGED <<<<<<<<<< */
=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    {
      key: "status",
      label: "Status",
      render: (e) => (
        <span
<<<<<<< HEAD
          className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold inline-block whitespace-nowrap ${
            statusBadge[e.status] ?? statusBadge.INACTIVE
          }`}
=======
          className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold inline-block whitespace-nowrap ${statusBadge[e.status] ?? statusBadge.INACTIVE
            }`}
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
        >
          {e.status.replace(/_/g, " ")}
        </span>
      ),
    },
<<<<<<< HEAD
    /* ====================================================================== */
    /*  ACTION BUTTON COLUMN                                                  */
    /* ====================================================================== */
=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    {
      key: "actions",
      label: "Actions",
      render: (e) => renderActions(e),
    },
  ];

  /* ----- loading / error ----- */

  if (isLoading) {
    return (
      <div className="p-6 space-y-3">
        <div className="h-7 w-52 rounded bg-muted animate-pulse" />
        <div className="h-64 w-full rounded-xl border bg-muted/40 animate-pulse" />
      </div>
    );
  }

  if (isError) {
<<<<<<< HEAD
=======
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const status = (error as any)?.status;
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    return (
      <div className="p-6">
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="text-sm font-medium text-destructive">
            The employee list could not load.
          </p>
          <p className="text-xs text-muted-foreground mt-1">
<<<<<<< HEAD
            Check your connection and refresh the page.
          </p>
=======
            {status === "FETCH_ERROR"
              ? "Cannot reach the server. Is it running on port 5000, and is CORS enabled?"
              : status === 401 || status === 403
                ? "Not authorised. Please log in again."
                : `Server error ${status ?? ""}`}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => refetch()}
          >
            Try again
          </Button>
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
        </div>
      </div>
    );
  }

  /* ----- render ----- */

  return (
    <div className="space-y-4 p-4 md:p-6">
      <div>
<<<<<<< HEAD
        <h1 className="text-2xl font-bold tracking-tight">
          Employee directory
        </h1>
        <p className="text-muted-foreground text-xs mt-0.5">
          <span className="font-semibold text-foreground">
            {filtered.length}
          </span>{" "}
          of {employees.length} employees
=======
        <h1 className="text-2xl font-bold tracking-tight">Employee directory</h1>
        <p className="text-muted-foreground text-xs mt-0.5">
          <span className="font-semibold text-foreground">{filtered.length}</span>{" "}
          of {stats.total} employees
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
        </p>
      </div>

      {/* Summary cards */}
<<<<<<< HEAD
      {/* >>>>>>>>>> CHANGED: employee card style <<<<<<<<<< */}
=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((c) => {
          const Icon = c.icon;
          const selected = statusFilter === c.filter && c.filter !== "all";
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => {
                setStatusFilter(c.filter);
                resetPage();
              }}
              className={`group text-left rounded-xl border border-b-[3px] bg-gradient-to-b from-card ${c.card} p-4 min-h-[92px] flex items-center gap-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${selected ? "ring-2 ring-primary/50" : ""}`}
            >
<<<<<<< HEAD
              <div
                className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 text-white shadow-md transition-transform duration-200 group-hover:scale-105 ${c.iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-tight">
                  {c.label}
                </p>
                <div className="flex items-baseline justify-between gap-2 mt-1">
                  <span className="text-3xl font-bold leading-none tracking-tight">
                    {c.value}
                  </span>
                  <span className={`text-xs font-bold ${c.badgeColor}`}>
                    {c.badge}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1.5 truncate">
                  {c.hint}
                </p>
=======
              <div className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 text-white shadow-md transition-transform duration-200 group-hover:scale-105 ${c.iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-tight">{c.label}</p>
                <div className="flex items-baseline justify-between gap-2 mt-1">
                  <span className="text-3xl font-bold leading-none tracking-tight">{c.value}</span>
                  <span className={`text-xs font-bold ${c.badgeColor}`}>{c.badge}</span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1.5 truncate">{c.hint}</p>
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
              </div>
            </button>
          );
        })}
      </div>
<<<<<<< HEAD
      {/* >>>>>>>>>> END CHANGED <<<<<<<<<< */}

      {isPartial && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-400">
          Showing {employees.length} of {serverMeta?.total} employees. The
          server is paginating, so filters and exports only cover the loaded
          rows. Raise the limit in FETCH_ARGS to load everyone.
=======

      {isPartial && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-400">
          Showing {employees.length} of {serverMeta?.total} employees. The server
          is paginating, so filters and exports only cover the loaded rows. Raise
          the limit in FETCH_ARGS to load everyone.
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-3 border rounded-xl shadow-sm">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
<<<<<<< HEAD
          {/* >>>>>>>>>> NEW: Cards / Table switch <<<<<<<<<< */}
          <div className="inline-flex rounded-md border bg-background p-0.5">
            {(
              [
                ["cards", "Cards", LayoutGrid],
                ["table", "Table", List],
              ] as const
            ).map(([v, label, Icon]) => (
=======
          {/* Cards / Table switch */}
          <div className="inline-flex rounded-md border bg-background p-0.5">
            {([
              ["cards", "Cards", LayoutGrid],
              ["table", "Table", List],
            ] as const).map(([v, label, Icon]) => (
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 h-7 text-xs font-medium transition ${view === v ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
<<<<<<< HEAD
          {/* >>>>>>>>>> END NEW <<<<<<<<<< */}
          {/* >>>>>>>>>> NEW: add many photos at once <<<<<<<<<< */}
=======

          {/* add many photos at once */}
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => bulkPhotoInput.current?.click()}
            title="Choose many pictures. Name each file with the Employee ID, e.g. 67621.jpg"
          >
            <ImagePlus className="h-3.5 w-3.5 mr-1.5" /> Add photos
          </Button>
          <input
            ref={bulkPhotoInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(ev) => {
              addManyPhotos(ev.target.files);
              ev.target.value = "";
            }}
          />
          <input
            ref={onePhotoInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(ev) => {
              addOnePhoto(ev.target.files?.[0]);
              ev.target.value = "";
            }}
          />
<<<<<<< HEAD
          {/* >>>>>>>>>> END NEW <<<<<<<<<< */}
=======

>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
          <span>Rows per page</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => {
              setPageSize(Number(v));
              resetPage();
            }}
          >
            <SelectTrigger className="h-8 text-xs w-[80px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
              <SelectItem value="0">All</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={positionFilter}
            onValueChange={(v) => {
              setPositionFilter(v);
              resetPage();
            }}
          >
            <SelectTrigger className="h-8 text-xs w-[160px]">
              <SelectValue placeholder="All positions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All positions</SelectItem>
              {positionOptions.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={groupFilter}
            onValueChange={(v) => {
              setGroupFilter(v);
              resetPage();
            }}
          >
            <SelectTrigger className="h-8 text-xs w-[170px]">
              <SelectValue placeholder="All departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {groupOptions.map((g) => (
                <SelectItem key={g.value} value={g.value}>
                  {g.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={companyFilter}
            onValueChange={(v) => {
              setCompanyFilter(v);
              resetPage();
            }}
          >
            <SelectTrigger className="h-8 text-xs w-[150px]">
              <SelectValue placeholder="All companies" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All companies</SelectItem>
              {companyOptions.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

<<<<<<< HEAD
      {/* >>>>>>>>>> NEW: employee cards <<<<<<<<<< */}
=======
      {/* Employee cards / table */}
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
      {view === "cards" ? (
        <div className="space-y-4">
          {/* toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-3 border rounded-xl shadow-sm">
            <input
              type="search"
              value={search}
              onChange={(ev) => {
                setSearch(ev.target.value);
                resetPage();
              }}
              placeholder="Search name, ID, iqama, position, department, remark…"
              aria-label="Search employees"
              className="h-8 w-full sm:w-80 rounded-md border bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            />
            <div className="flex items-center gap-2">
              <Select
                value={statusFilter}
                onValueChange={(v) => {
                  setStatusFilter(v);
                  resetPage();
                }}
              >
                <SelectTrigger className="h-8 text-xs w-[130px]">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {statusFilterOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
<<<<<<< HEAD
              <Button
                variant="outline"
                size="sm"
                onClick={exportExcel}
                className="h-8 text-xs"
              >
                <Download className="h-3.5 w-3.5 mr-1.5" /> Excel
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={exportPDF}
                className="h-8 text-xs"
              >
=======
              <Button variant="outline" size="sm" onClick={exportExcel} className="h-8 text-xs">
                <Download className="h-3.5 w-3.5 mr-1.5" /> Excel
              </Button>
              <Button variant="outline" size="sm" onClick={exportPDF} className="h-8 text-xs">
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
                <FileText className="h-3.5 w-3.5 mr-1.5" /> PDF
              </Button>
            </div>
          </div>

<<<<<<< HEAD
          {/* cards – same style as the fleet dashboard flip cards */}
=======
          {/* cards – flip cards */}
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
          <style>{EMP_CARD_CSS}</style>
          {paginated.length === 0 ? (
            <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
              No employees match these filters
            </div>
          ) : (
            <>
              <div className="emp-grid">
                {paginated.map((e) => {
                  const sr = serialMap.get(e._id);
                  const remark = cleanRemark(e.remark);
                  return (
                    <div key={e._id} className="emp-wrap">
                      <div
                        className={`emp-flip${flippedId === e._id ? " on" : ""}`}
                        tabIndex={0}
                        role="button"
                        aria-label={`${e.name}, ${e.jobTitle ?? ""}. Open details`}
                        onClick={() => onCardClick(e)}
                        onKeyDown={(ev) => {
                          if (ev.key === "Enter") handleViewDetails(e);
                        }}
                      >
                        <div className="emp-in">
                          {/* front */}
                          <div className="emp-face emp-front">
<<<<<<< HEAD
                            <span className="emp-no">
                              {sr ? `#${sr}` : "#--"}
                            </span>
                            {photoOf(e) ? (
                              <img
                                className="emp-ph"
                                src={photoOf(e)}
                                alt=""
                                loading="lazy"
                              />
                            ) : (
                              <div className="emp-ph ini">
                                {initials(e.name)}
                              </div>
                            )}
                            <div className="emp-name">{e.name}</div>
                            <div className="emp-oid">
                              ID <b>{e.employeeId || "—"}</b> ·{" "}
                              {e.companyName || "—"}
                            </div>
                            <div className="emp-rcs">
                              {e.jobTitle && (
                                <span className="emp-rc">{e.jobTitle}</span>
                              )}
                              {e.group && (
                                <span className="emp-rc">{e.group}</span>
                              )}
                            </div>
                            <div className="emp-fv">
                              <CalendarDays /> joined{" "}
                              {formatDate(e.joiningDate)}
=======
                            <span className="emp-no">{sr ? `#${sr}` : "#--"}</span>
                            {photoOf(e) ? (
                              <img className="emp-ph" src={photoOf(e)} alt="" loading="lazy" />
                            ) : (
                              <div className="emp-ph ini">{initials(e.name)}</div>
                            )}
                            <div className="emp-name">{e.name}</div>
                            <div className="emp-oid">
                              ID <b>{e.employeeId || "—"}</b> · {e.companyName || "—"}
                            </div>
                            <div className="emp-rcs">
                              {e.jobTitle && <span className="emp-rc">{e.jobTitle}</span>}
                              {e.group && <span className="emp-rc">{e.group}</span>}
                            </div>
                            <div className="emp-fv">
                              <CalendarDays /> joined {formatDate(e.joiningDate)}
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
                            </div>
                            <div className="emp-val">
                              <div className="emp-vt">
                                <span>{e.nationality || "—"}</span>
                                <b className={statusText[e.status] ?? "emp-gy"}>
<<<<<<< HEAD
                                  {e.status
                                    .replace(/_/g, " ")
                                    .toLowerCase()
                                    .replace(/^\w/, (c) => c.toUpperCase())}
=======
                                  {e.status.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
                                </b>
                              </div>
                            </div>
                          </div>

                          {/* back */}
                          <div className="emp-face emp-back">
                            <h5>{e.name}</h5>
                            <div className="emp-sb">
                              {e.jobTitle} · {e.group}
                            </div>
                            <div className="emp-ci">
                              <b>Employee ID / Iqama</b>
<<<<<<< HEAD
                              <span>{e.employeeId || "—"}</span> ·{" "}
                              <span>{e.idNumber || "—"}</span>
=======
                              <span>{e.employeeId || "—"}</span> · <span>{e.idNumber || "—"}</span>
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
                            </div>
                            <div className="emp-ci">
                              <b>DACO ID</b>
                              <span>{e.dacoId || "—"}</span>
                            </div>
                            <div className="emp-ci">
                              <b>Contact</b>
                              <span>{e.phoneNumber || "—"}</span>
                              {e.email && (
                                <>
                                  <br />
                                  <span>{e.email}</span>
                                </>
                              )}
                            </div>
                            {remark ? (
                              <div className="emp-ci rm" title={remark}>
                                <b>Remark</b>
                                {remark}
                              </div>
                            ) : (
                              <div className="emp-ci">
                                <b>Company</b>
                                {e.companyName || "—"}
                              </div>
                            )}
                            <div className="emp-go">Full details →</div>
                          </div>
                        </div>
                      </div>
                      {/* action button – outside the flip so it works on both sides */}
                      <div className="emp-act">{renderActions(e)}</div>
                    </div>
                  );
                })}
              </div>
              <p className="emp-hint">
                {canHover
                  ? "Hover a card to turn it over; click it for full details. Use ⋯ for actions and to add a photo."
                  : "Tap a card to turn it over, tap again for full details. Use ⋯ for actions and to add a photo."}
              </p>
            </>
          )}

          {/* pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>
              Showing{" "}
              <span className="font-semibold text-foreground">
<<<<<<< HEAD
                {filtered.length
                  ? pageSize === 0
                    ? 1
                    : (safePage - 1) * pageSize + 1
                  : 0}
                –
                {pageSize === 0
                  ? filtered.length
                  : Math.min(safePage * pageSize, filtered.length)}
=======
                {filtered.length ? (pageSize === 0 ? 1 : (safePage - 1) * pageSize + 1) : 0}–
                {pageSize === 0 ? filtered.length : Math.min(safePage * pageSize, filtered.length)}
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
              </span>{" "}
              of {filtered.length}
            </span>
            {pageSize !== 0 && totalPages > 1 && (
<<<<<<< HEAD
              <nav
                className="flex flex-wrap items-center gap-1.5"
                aria-label="Pages"
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={safePage === 1}
                  onClick={() => setPage(safePage - 1)}
                >
=======
              <nav className="flex flex-wrap items-center gap-1.5" aria-label="Pages">
                <Button variant="outline" size="sm" className="h-8 text-xs" disabled={safePage === 1} onClick={() => setPage(safePage - 1)}>
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
                  ‹ Prev
                </Button>
                {pageNums(safePage, totalPages).map((n, i) =>
                  n === "…" ? (
<<<<<<< HEAD
                    <span key={`dots-${i}`} className="px-1">
                      …
                    </span>
=======
                    <span key={`dots-${i}`} className="px-1">…</span>
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
                  ) : (
                    <Button
                      key={n}
                      size="sm"
                      variant={n === safePage ? "default" : "outline"}
                      className="h-8 min-w-8 px-2 text-xs"
                      aria-current={n === safePage ? "page" : undefined}
                      onClick={() => setPage(n)}
                    >
                      {n}
                    </Button>
                  ),
                )}
<<<<<<< HEAD
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={safePage === totalPages}
                  onClick={() => setPage(safePage + 1)}
                >
=======
                <Button variant="outline" size="sm" className="h-8 text-xs" disabled={safePage === totalPages} onClick={() => setPage(safePage + 1)}>
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
                  Next ›
                </Button>
              </nav>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Table */}
          <div className="border rounded-xl shadow-sm bg-card overflow-hidden">
            <div className="w-full overflow-x-auto">
              <DataTable<IEmployee>
                data={paginated}
                columns={columns}
                rowKey={(e) => e._id}
                search={search}
                onSearchChange={(v) => {
                  setSearch(v);
                  resetPage();
                }}
                searchPlaceholder="Search name, ID, iqama, position, department, remark…"
                filterValue={statusFilter}
                onFilterChange={(v) => {
                  setStatusFilter(v);
                  resetPage();
                }}
                filterOptions={statusFilterOptions}
                filterPlaceholder="All statuses"
                page={page}
                pageSize={pageSize === 0 ? filtered.length || 1 : pageSize}
                total={filtered.length}
                onPageChange={setPage}
                emptyMessage="No employees match these filters"
                actions={
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={exportExcel}
                      className="h-8 text-xs"
                    >
                      <Download className="h-3.5 w-3.5 mr-1.5" /> Excel
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={exportPDF}
                      className="h-8 text-xs"
                    >
                      <FileText className="h-3.5 w-3.5 mr-1.5" /> PDF
                    </Button>
                  </div>
                }
              />
            </div>
          </div>
        </>
      )}
<<<<<<< HEAD
      {/* >>>>>>>>>> END NEW <<<<<<<<<< */}
=======
>>>>>>> 9b4b19a41f7cd0372e904eb13d61b7751974d302
    </div>
  );
}
