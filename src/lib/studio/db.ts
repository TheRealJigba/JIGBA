"use client";

/**
 * Local-first Studio storage. Everything an artist writes or records lives in
 * this browser's IndexedDB until accounts exist (Phase 3). Takes are written in
 * ~1 s chunks while recording, so a crash or closed tab keeps what was sung.
 */

export interface BeatSnapshot {
  slug: string;
  title: string;
  line: string;
  previewUrl: string;
  peaksUrl: string;
  durationSec: number;
  bpm?: number;
  musicalKey?: string;
}

export interface Project {
  id: string;
  title: string;
  beat: BeatSnapshot;
  lyrics: string;
  createdAt: number;
  updatedAt: number;
  /** Account that this project syncs with, once it has been uploaded. */
  ownerId?: string;
}

export interface Take {
  id: string;
  projectId: string;
  name: string;
  createdAt: number;
  sampleRate: number;
  frames: number;
  /** Beat position (seconds) of the take's first sample, after latency compensation. */
  startSec: number;
  /** Latency that was compensated automatically, for reference. */
  latencySec: number;
  /** Manual fine-tune, in ms. Positive moves the voice later. */
  nudgeMs: number;
  gain: number;
  enabled: boolean;
  /** False while recording, or if the tab closed mid-take (the chunks saved so far are kept). */
  complete: boolean;
  /** Audio is in the artist's cloud storage. */
  uploaded?: boolean;
  updatedAt?: number;
}

interface Chunk {
  takeId: string;
  seq: number;
  data: Float32Array;
}

const DB_NAME = "jigba-studio";
let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore("projects", { keyPath: "id" });
      db.createObjectStore("takes", { keyPath: "id" }).createIndex(
        "projectId",
        "projectId",
      );
      db.createObjectStore("chunks", {
        keyPath: ["takeId", "seq"],
      }).createIndex("takeId", "takeId");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function store(
  name: "projects" | "takes" | "chunks",
  mode: IDBTransactionMode = "readonly",
) {
  return (await open()).transaction(name, mode).objectStore(name);
}

export const newId = () => crypto.randomUUID();

// ---------- Projects ----------
export async function listProjects(): Promise<Project[]> {
  const all = await wrap(
    (await store("projects")).getAll() as IDBRequest<Project[]>,
  );
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<Project | undefined> {
  return wrap(
    (await store("projects")).get(id) as IDBRequest<Project | undefined>,
  );
}

export async function saveProject(
  p: Project,
  keepTimestamp = false,
): Promise<void> {
  await wrap(
    (await store("projects", "readwrite")).put(
      keepTimestamp ? p : { ...p, updatedAt: Date.now() },
    ),
  );
}

export async function createProject(beat: BeatSnapshot): Promise<Project> {
  const now = Date.now();
  const p: Project = {
    id: newId(),
    title: beat.title,
    beat,
    lyrics: "",
    createdAt: now,
    updatedAt: now,
  };
  await saveProject(p);
  return p;
}

export async function deleteProject(id: string): Promise<void> {
  for (const t of await listTakes(id)) await deleteTake(t.id);
  await wrap((await store("projects", "readwrite")).delete(id));
}

// ---------- Takes ----------
export async function listTakes(projectId: string): Promise<Take[]> {
  const idx = (await store("takes")).index("projectId");
  const all = await wrap(idx.getAll(projectId) as IDBRequest<Take[]>);
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function countTakes(projectId: string): Promise<number> {
  return wrap((await store("takes")).index("projectId").count(projectId));
}

export async function saveTake(t: Take, touch = false): Promise<void> {
  await wrap((await store("takes", "readwrite")).put(touch ? { ...t, updatedAt: Date.now() } : t));
}

export async function deleteTake(id: string): Promise<void> {
  const db = await open();
  const tx = db.transaction(["takes", "chunks"], "readwrite");
  tx.objectStore("takes").delete(id);
  tx.objectStore("chunks").delete(
    IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]),
  );
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function putChunk(
  takeId: string,
  seq: number,
  data: Float32Array,
): Promise<void> {
  await wrap(
    (await store("chunks", "readwrite")).put({
      takeId,
      seq,
      data,
    } satisfies Chunk),
  );
}

/** Replace a take's audio with the given samples (used when downloading from the cloud). */
export async function writeTakeAudio(
  takeId: string,
  data: Float32Array,
  chunk = 44100,
): Promise<void> {
  for (let i = 0, seq = 0; i < data.length; i += chunk, seq++)
    await putChunk(takeId, seq, data.slice(i, i + chunk));
}

/** All samples of a take, in order. */
export async function readTakeAudio(
  takeId: string,
): Promise<Float32Array<ArrayBuffer>> {
  const range = IDBKeyRange.bound(
    [takeId, 0],
    [takeId, Number.MAX_SAFE_INTEGER],
  );
  const chunks = await wrap(
    (await store("chunks")).getAll(range) as IDBRequest<Chunk[]>,
  );
  chunks.sort((a, b) => a.seq - b.seq);
  const total = chunks.reduce((n, c) => n + c.data.length, 0);
  const out = new Float32Array(total);
  let o = 0;
  for (const c of chunks) {
    out.set(c.data, o);
    o += c.data.length;
  }
  return out;
}

/** Ask the browser not to evict Studio data under storage pressure. */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export async function storageEstimate(): Promise<{
  usage: number;
  quota: number;
} | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e ? { usage: e.usage ?? 0, quota: e.quota ?? 0 } : null;
  } catch {
    return null;
  }
}
