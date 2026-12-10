// Photos are shrunk to 240x300 and kept in this browser (IndexedDB), one per employee ID.
// If a record already has `images[0]` (from your data / API) that is used when no photo was added here.
const PHOTO_DB = "employees-photos";
const PHOTO_STORE = "p";
export const openPhotoDb = () =>
 new Promise<IDBDatabase>((resolve, reject) => {
  const r = indexedDB.open(PHOTO_DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(PHOTO_STORE);
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
 });
export const loadPhotos = async () => {
 const db = await openPhotoDb();
 return new Promise<Record<string, string>>((resolve, reject) => {
  const out: Record<string, string> = {};
  const q = db.transaction(PHOTO_STORE).objectStore(PHOTO_STORE).openCursor();
  q.onsuccess = () => {
   const c = q.result;
   if (c) { out[String(c.key)] = c.value as string; c.continue(); } else resolve(out);
  };
  q.onerror = () => reject(q.error);
 });
};
export const savePhotos = async (items: [string, string][]) => {
 const db = await openPhotoDb();
 return new Promise<void>((resolve, reject) => {
  const tx = db.transaction(PHOTO_STORE, "readwrite");
  items.forEach(([k, v]) => tx.objectStore(PHOTO_STORE).put(v, k));
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error);
 });
};
export const deletePhoto = async (key: string) => {
 const db = await openPhotoDb();
 return new Promise<void>((resolve, reject) => {
  const tx = db.transaction(PHOTO_STORE, "readwrite");
  tx.objectStore(PHOTO_STORE).delete(key);
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error);
 });
};
/** crop to a 4:5 portrait (a little biased to the top so faces stay in) and shrink to a small JPEG */
export const toPhoto = (file: File) =>
 new Promise<string>((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
   const W = 240, H = 300;
   const c = document.createElement("canvas");
   c.width = W; c.height = H;
   const ctx = c.getContext("2d")!;
   const k = Math.max(W / img.width, H / img.height);
   const w = img.width * k, h = img.height * k;
   ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
   ctx.drawImage(img, (W - w) / 2, (H - h) * 0.2, w, h);
   URL.revokeObjectURL(url);
   resolve(c.toDataURL("image/jpeg", 0.85));
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("not a readable image")); };
  img.src = url;
 });
export const photoKey = (e: { employeeId?: string | number }) => String(e.employeeId ?? "");
