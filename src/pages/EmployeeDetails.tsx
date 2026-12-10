import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { deletePhoto, loadPhotos, photoKey, savePhotos, toPhoto } from "@/hooks/employeePhotos";
import { useEmployees } from "@/hooks/useEmployees";
import { ArrowLeft, Briefcase, Building2, Camera, ImageOff, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

interface Employee {
 _id?: string;
 id?: string | number;
 companyName: string;
 dacoId: string | null;
 email: string;
 employeeId: string | number;
 group: string;
 idNumber: string;
 images: string[];
 jobTitle: string;
 joiningDate: string;
 name: string;
 nationality: string;
 phoneNumber: string;
 remark: string;
 status: string;
 workLocation: string;
}

/* status colours – same as the list page */
const statusBadge: Record<string, string> = {
 ACTIVE: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
 ON_LEAVE: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20",
 TERMINATED: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20",
 INACTIVE: "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/20",
};

const formatDate = (date?: string | null) => {
 if (!date) return "-";
 const d = new Date(date);
 if (Number.isNaN(d.getTime())) return "-";
 return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
};

/** same remark clean-up as the list page */
const cleanRemark = (r?: string | null) => {
 const t = (r ?? "").trim();
 return t.toLowerCase() === "complted" ? "Completed" : t;
};

const initials = (name: string) =>
 (name || "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

function Detail({ label, value }: { label: string; value?: string | number | null }) {
 return (
  <div className="space-y-1 min-w-0">
   <p className="text-xs text-muted-foreground">{label}</p>
   <p className="text-sm font-medium break-words">{value || "-"}</p>
  </div>
 );
}

function Section({ title, icon: Icon, children }: { title: string; icon: typeof Briefcase; children: React.ReactNode }) {
 return (
  <Card className="border-b-[3px] border-b-primary/25 bg-gradient-to-b from-card to-primary/5 shadow-sm">
   <CardHeader className="pb-3">
    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
     <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
      <Icon className="h-3.5 w-3.5" />
     </span>
     {title}
    </CardTitle>
   </CardHeader>
   <CardContent className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">{children}</CardContent>
  </Card>
 );
}

export default function EmployeeDetails() {
 const { id } = useParams<{ id: string }>();
 const navigate = useNavigate();

 // Same source as the list page: JSON file now, API when USE_MOCK = false in "@/hooks/useEmployees".
 const { employees, isLoading, isError } = useEmployees<Employee>();

 const employee = employees.find(
  (emp) =>
   String(emp.employeeId) === id ||
   String(emp._id) === id ||
   String(emp.id) === id,
 );

 /* ----- photo (added in the list page or here; kept in this browser) ----- */
 const [photos, setPhotos] = useState<Record<string, string>>({});
 const fileInput = useRef<HTMLInputElement>(null);
 useEffect(() => {
  loadPhotos().then(setPhotos).catch(() => { /* ignore */ });
 }, []);

 if (isLoading) {
  return (
   <div className="flex h-screen items-center justify-center">
    <p>Loading...</p>
   </div>
  );
 }

 if (isError) {
  return (
   <div className="flex h-screen items-center justify-center">
    <p className="text-destructive">Failed to load employees.</p>
   </div>
  );
 }

 if (!employee) {
  return (
   <div className="flex h-screen flex-col items-center justify-center gap-4">
    <p>Employee not found.</p>
    <p className="text-sm text-muted-foreground">
     Looking for id: {id} (loaded {employees.length} employees)
    </p>
    <Button variant="outline" onClick={() => navigate(-1)}>
     Go Back
    </Button>
   </div>
  );
 }

 const key = photoKey(employee);
 const ownPhoto = photos[key];
 const photo = ownPhoto || employee.images?.[0] || "";

 const changePhoto = async (file?: File) => {
  if (!file) return;
  if (!file.type.startsWith("image/")) return void toast.error("Please choose an image (JPG, PNG, WEBP)");
  try {
   const data = await toPhoto(file);
   setPhotos((p) => ({ ...p, [key]: data }));
   await savePhotos([[key, data]]);
   toast.success("Photo updated");
  } catch (e) {
   toast.error(`Could not use this picture: ${e instanceof Error ? e.message : "error"}`);
  }
 };

 const removePhoto = async () => {
  setPhotos((p) => { const n = { ...p }; delete n[key]; return n; });
  try { await deletePhoto(key); } catch { /* ignore */ }
  toast.success("Photo removed");
 };

 return (
  <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6">
   <Button variant="outline" onClick={() => navigate(-1)}>
    <ArrowLeft className="mr-2 h-4 w-4" />
    Back
   </Button>

   {/* header: photo + name */}
   <Card className="overflow-hidden border-b-[3px] border-b-primary/40 shadow-md">
    <div className="flex flex-col items-center gap-5 bg-gradient-to-r from-[#211958] via-[#2b2169] to-[#4634a0] p-6 text-white sm:flex-row sm:items-end">
     <div className="flex flex-col items-center gap-2 shrink-0">
      {photo ? (
       <img
        src={photo}
        alt={employee.name}
        className="h-40 w-32 rounded-xl border-4 border-white object-cover shadow-xl"
       />
      ) : (
       <div className="flex h-40 w-32 items-center justify-center rounded-xl border-4 border-white bg-gradient-to-br from-[#8c70c2] to-[#4a3a94] text-4xl font-bold shadow-xl">
        {initials(employee.name)}
       </div>
      )}
      <div className="flex gap-1.5">
       <Button
        size="sm"
        variant="secondary"
        className="h-7 gap-1.5 px-2 text-[11px]"
        onClick={() => fileInput.current?.click()}
       >
        <Camera className="h-3 w-3" /> {photo ? "Change photo" : "Add photo"}
       </Button>
       {ownPhoto && (
        <Button size="sm" variant="secondary" className="h-7 px-2" onClick={removePhoto} title="Remove photo" aria-label="Remove photo">
         <ImageOff className="h-3 w-3" />
        </Button>
       )}
      </div>
      <input
       ref={fileInput}
       type="file"
       accept="image/*"
       hidden
       onChange={(e) => {
        changePhoto(e.target.files?.[0]);
        e.target.value = "";
       }}
      />
     </div>

     <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
      <h1 className="text-2xl font-bold leading-tight">{employee.name}</h1>
      <p className="text-sm capitalize text-white/80">{employee.jobTitle || "-"}</p>
      <div className="flex flex-wrap justify-center gap-1.5 sm:justify-start">
       {employee.group && (
        <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-xs">{employee.group}</span>
       )}
       {employee.companyName && (
        <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-xs">{employee.companyName}</span>
       )}
       <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 font-mono text-xs">
        ID {employee.employeeId}
       </span>
      </div>
     </div>

     <Badge
      variant="outline"
      className={`shrink-0 border bg-white px-3 py-1 text-xs font-semibold ${statusBadge[employee.status] ?? statusBadge.INACTIVE}`}
     >
      {String(employee.status).replace(/_/g, " ")}
     </Badge>
    </div>
   </Card>

   {/* details */}
   <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
    <Section title="Work" icon={Briefcase}>
     <Detail label="Employee ID" value={employee.employeeId} />
     <Detail label="Job Title" value={employee.jobTitle} />
     <Detail label="Group / Department" value={employee.group} />
     <Detail label="Joining Date" value={formatDate(employee.joiningDate)} />
    </Section>

    <Section title="Company & location" icon={Building2}>
     <Detail label="Company" value={employee.companyName} />
     <div className="space-y-1 min-w-0">
      <p className="text-xs text-muted-foreground">Work Location</p>
      <p className="flex items-center gap-1.5 text-sm font-medium">
       <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
       {employee.workLocation || "-"}
      </p>
     </div>
    </Section>

    <Section title="Identity" icon={UserRound}>
     <Detail label="ID / Iqama Number" value={employee.idNumber} />
     <Detail label="DACO ID" value={employee.dacoId} />
     <Detail label="Nationality" value={employee.nationality} />
    </Section>

    <Section title="Contact" icon={Phone}>
     <Detail label="Phone Number" value={employee.phoneNumber} />
     <div className="space-y-1 min-w-0">
      <p className="text-xs text-muted-foreground">Email</p>
      <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
       <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
       {/* one line; a thin scrollbar appears only when the email is longer than the box */}
       <span
        data-testid="email-scroll"
        title={employee.email || undefined}
        className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap pb-1.5 [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-muted [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-primary/40 hover:[&::-webkit-scrollbar-thumb]:bg-primary/60"
       >
        {employee.email || "-"}
       </span>
      </p>
     </div>
    </Section>
   </div>

   {cleanRemark(employee.remark) && (
    <Card className="border-l-4 border-l-primary/50">
     <CardContent className="py-4">
      <p className="text-xs text-muted-foreground">Remark</p>
      <p className="mt-1 text-sm font-medium italic">{cleanRemark(employee.remark)}</p>
     </CardContent>
    </Card>
   )}
  </div>
 );
}
