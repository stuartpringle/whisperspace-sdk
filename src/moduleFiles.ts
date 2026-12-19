// Module files (rules-api module-files.php): uploading in chunks, and helpers for a module's files
// list that the builder editor, the builder view and the Owlbear Module tab share.
import type { MapPin, ModuleDetails, ModuleFile, ModuleFileKind, ModuleSection, NpcResult, PlatformClient, UploadedModuleFile } from "./platformClient";

/** What can be uploaded (the API's MODULE_FILE_TYPES): mime => label and largest size. */
export const MODULE_FILE_TYPES: Record<string, { label: string; maxBytes: number; image: boolean }> = {
  "application/pdf": { label: "PDF", maxBytes: 300 * 1024 * 1024, image: false },
  "image/png": { label: "PNG picture", maxBytes: 50 * 1024 * 1024, image: true },
  "image/jpeg": { label: "JPEG picture", maxBytes: 50 * 1024 * 1024, image: true },
  "image/webp": { label: "WebP picture", maxBytes: 50 * 1024 * 1024, image: true },
};
/** For a file input's accept attribute. */
export const MODULE_FILE_ACCEPT = Object.keys(MODULE_FILE_TYPES).join(",");
export const MODULE_FILE_KIND_LABEL: Record<ModuleFileKind, string> = { pdf: "PDF", map: "Map", image: "Picture" };
/** Grid squares Owlbear assumes (pixels a square) when a map doesn't say. */
export const MODULE_GRID_DEFAULT = 150;

export const isModuleImage = (mime: string): boolean => !!MODULE_FILE_TYPES[mime]?.image;
export const moduleFileTitle = (file: Pick<ModuleFile, "title" | "name">): string => file.title || file.name;

/** "12 KB", "3.4 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let n = bytes / 1024;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n < 10 ? n.toFixed(1) : Math.round(n)} ${units[i]}`;
}

/** Why a file can't be uploaded (type, size), or null. */
export function moduleFileProblem(file: { type: string; size: number }): string | null {
  const type = MODULE_FILE_TYPES[file.type];
  if (!type) return "Only PDFs and PNG, JPEG or WebP pictures can be uploaded.";
  if (file.size > type.maxBytes) return `${type.label}s can be up to ${formatBytes(type.maxBytes)}.`;
  if (file.size < 1) return "That file is empty.";
  return null;
}

/** A module files-list entry for a new upload: a PDF, or a picture (the author may make it a map). */
export function moduleFileFromUpload(upload: UploadedModuleFile): ModuleFile {
  const { id, name, mime, bytes, width, height, ai } = upload;
  return { id, name, mime, bytes, ...(width ? { width, height } : {}), ...(ai ? { ai } : {}), kind: isModuleImage(mime) ? "image" : "pdf" };
}

/** The module without a file: out of the files list, its blocks, and maps using it as the players' version. */
export function withoutModuleFile<M extends Pick<ModuleDetails, "files" | "sections">>(module: M, fileId: string): M {
  return {
    ...module,
    files: (module.files ?? []).filter((f) => f.id !== fileId).map((f) => (f.playerFileId === fileId ? { ...f, playerFileId: undefined } : f)),
    sections: module.sections.map((s) => (s.blocks.some((b) => b.type === "file" && b.fileId === fileId) ? { ...s, blocks: s.blocks.filter((b) => b.type !== "file" || b.fileId !== fileId) } : s)),
  };
}

/** A map's grid size (pixels a square) from its width and the squares it spans. */
export const mapGridSize = (width: number, squares: number): number => Math.max(10, Math.min(1000, Math.round(width / Math.max(1, squares))));

/** The picture to put in a scene for a map: its players' version when it has one. */
export function mapSceneFile(module: Pick<ModuleDetails, "files">, map: ModuleFile): ModuleFile {
  return (map.playerFileId && module.files?.find((f) => f.id === map.playerFileId)) || map;
}

type UploadClient = Pick<PlatformClient, "startModuleFileUpload" | "putModuleFileChunk" | "completeModuleFileUpload">;

/**
 * Upload a file to a module list in chunks, carrying on after a dropped connection or a busy server
 * (a few tries a chunk) and from wherever the server says it got to. onProgress gets bytes sent.
 */
export async function uploadModuleFile(
  client: UploadClient,
  listId: string,
  file: Blob & { name: string },
  options: { csrfToken?: string; onProgress?: (sent: number, total: number) => void; signal?: AbortSignal; retryDelayMs?: number } = {}
): Promise<NpcResult<{ file: UploadedModuleFile }>> {
  const started = await client.startModuleFileUpload(listId, { name: file.name, mime: file.type, bytes: file.size }, options.csrfToken);
  if (!started.ok) return started;
  const { file: upload, chunkSize } = started.data;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  let offset = 0;
  let tries = 0;
  while (offset < file.size) {
    if (options.signal?.aborted) return { ok: false, status: 0, error: "aborted" };
    const sent = await client.putModuleFileChunk(listId, upload.id, offset, file.slice(offset, offset + chunkSize), options.csrfToken).catch(() => null);
    if (sent?.ok) {
      offset = sent.data.received;
      tries = 0;
      options.onProgress?.(offset, file.size);
      continue;
    }
    const received = (sent && !sent.ok ? (sent.details as { received?: unknown } | undefined)?.received : undefined);
    if (sent && !sent.ok && sent.error === "wrong_offset" && typeof received === "number") {
      offset = received;
      continue;
    }
    // Dropped connections, a busy server (429) and server hiccups (5xx) are worth trying again.
    const retry = !sent || sent.status === 429 || sent.status >= 500;
    if (!retry || ++tries > 5) return sent ?? { ok: false, status: 0, error: "network_error" };
    await wait((options.retryDelayMs ?? 3000) * tries);
  }
  return client.completeModuleFileUpload(listId, upload.id, options.csrfToken);
}

// ---- map keys ------------------------------------------------------------------------------------

/** The most pins one map's key holds (the API's MODULE_MAP_PINS_MAX). */
export const MAP_PINS_MAX = 100;

/** A pin's number on its map: its place in the key, from 1. */
export const mapPinNumber = (map: Pick<ModuleFile, "pins">, pinId: string): number => (map.pins ?? []).findIndex((p) => p.id === pinId) + 1;

/** What a pin says: "3 · Customs booth", the section's title when it has no label of its own. */
export function mapPinText(map: Pick<ModuleFile, "pins">, pin: MapPin, sections: Array<Pick<ModuleSection, "id" | "title">>): string {
  const name = pin.label || (pin.sectionId ? sections.find((s) => s.id === pin.sectionId)?.title : undefined);
  const n = mapPinNumber(map, pin.id);
  return name ? `${n} · ${name}` : String(n);
}

/** The pins (on any map) that are a section: for showing "On the map: Dock 9, 3". */
export function sectionMapPins(module: Pick<ModuleDetails, "files">, sectionId: string): Array<{ map: ModuleFile; pin: MapPin; n: number }> {
  return (module.files ?? []).flatMap((map) => (map.pins ?? []).map((pin, i) => ({ map, pin, n: i + 1 })).filter((p) => p.pin.sectionId === sectionId));
}

/** The module with no pins pointing at a section (when the section goes). */
export function withoutSectionPins<M extends Pick<ModuleDetails, "files">>(module: M, sectionId: string): M {
  if (!(module.files ?? []).some((f) => f.pins?.some((p) => p.sectionId === sectionId))) return module;
  return { ...module, files: module.files!.map((f) => (f.pins?.some((p) => p.sectionId === sectionId) ? { ...f, pins: f.pins.map(({ sectionId: s, ...rest }) => (s === sectionId ? rest : { ...rest, sectionId: s })) } : f)) };
}

/** Where a pin is in the map picture, in its pixels (for drawing it over the map, or placing it in a scene). */
export const mapPinPixel = (map: Pick<ModuleFile, "width" | "height">, pin: Pick<MapPin, "x" | "y">) => ({ x: pin.x * (map.width ?? 0), y: pin.y * (map.height ?? 0) });
