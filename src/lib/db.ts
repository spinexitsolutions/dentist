import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { get as blobGet, put as blobPut } from "@vercel/blob";
import { createSeed } from "./seed";
import type { CollectionKey, DB, Settings } from "./types";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

/**
 * On Vercel (read-only filesystem) the data lives in a private Vercel Blob store
 * instead of a local file. Enabled automatically when the store's token is present.
 */
export const USE_BLOB = !!process.env.BLOB_READ_WRITE_TOKEN;
const BLOB_KEY = "db/db.json";
const BLOB_TTL_MS = 2500; // re-read so every serverless instance sees fresh admin edits

async function readRaw(): Promise<string | null> {
  if (USE_BLOB) {
    const r = await blobGet(BLOB_KEY, { access: "private", useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return new Response(r.stream).text();
  }
  try {
    return await fs.readFile(DB_FILE, "utf8");
  } catch {
    return null;
  }
}

type Store = { db: DB | null; writable: boolean; loading: Promise<DB> | null; queue: Promise<void>; loadedAt?: number };
const g = globalThis as unknown as { __ivoryStore?: Store };
const store: Store = g.__ivoryStore ?? (g.__ivoryStore = { db: null, writable: true, loading: null, queue: Promise.resolve() });

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** Fill in any keys missing from stored data (e.g. after an upgrade). */
function deepDefaults<T>(base: T, stored: unknown): T {
  if (!isObj(base) || !isObj(stored)) return (stored ?? base) as T;
  const out: Record<string, unknown> = { ...stored };
  for (const [k, v] of Object.entries(base)) {
    out[k] = k in stored ? deepDefaults(v, stored[k]) : v;
  }
  return out as T;
}

function load(): Promise<DB> {
  const fresh = !USE_BLOB || Date.now() - (store.loadedAt ?? 0) < BLOB_TTL_MS;
  if (store.db && fresh) return Promise.resolve(store.db);
  if (!store.loading) store.loading = loadFromDisk().finally(() => (store.loading = null));
  return store.loading;
}

async function loadFromDisk(): Promise<DB> {
  const seed = createSeed();
  const raw = await readRaw();
  store.loadedAt = Date.now();
  if (raw === null) {
    store.db = seed;
    await persist();
    return store.db;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<DB>;
    const db = { ...seed, ...parsed } as DB;
    db.settings = deepDefaults(seed.settings, parsed.settings);
    // migrate the old v1 demo look (serif headline + teal) to the current design
    if (["#0F9B8E", "#2B4BFF", "#F2542D"].includes(db.settings.brand.accent.toUpperCase())) {
      Object.assign(db.settings.brand, { accent: seed.settings.brand.accent, pop: seed.settings.brand.pop, ink: seed.settings.brand.ink, paper: seed.settings.brand.paper });
    }
    if (!db.settings.hero.variant || db.settings.hero.variant === "bento") db.settings.hero.variant = "orbit";
    if (["Smiles,", "Smile", "Every tooth,"].includes(db.settings.hero.title)) {
      Object.assign(db.settings.hero, { title: seed.settings.hero.title, highlight: seed.settings.hero.highlight, titleEnd: seed.settings.hero.titleEnd });
    }
    // make sure newly added sections show up in the list
    const keys = new Set(db.settings.sections.map((s) => s.key));
    for (const s of seed.settings.sections) if (!keys.has(s.key)) db.settings.sections.push(s);
    store.db = db;
  } catch (e) {
    // never overwrite stored data because of a parse problem
    console.error("[db] could not parse stored data:", (e as Error).message);
    if (!store.db) store.db = seed;
  }
  return store.db!;
}

/** Writes are serialised through a queue and written atomically. */
function persist(): Promise<void> {
  store.queue = store.queue.then(async () => {
    if (!store.db) return;
    if (USE_BLOB) {
      await blobPut(BLOB_KEY, JSON.stringify(store.db), { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json" });
      store.loadedAt = Date.now();
      return;
    }
    if (!store.writable) return;
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const tmp = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(store.db, null, 2));
      await fs.rename(tmp, DB_FILE);
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
        // Read-only filesystem (e.g. serverless). Keep working in memory.
        store.writable = false;
      }
      console.warn("[db] could not persist, keeping data in memory:", (e as Error).message);
    }
  });
  return store.queue;
}

export async function getDB(): Promise<DB> {
  return load();
}

export async function getSettings(): Promise<Settings> {
  return (await load()).settings;
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const db = await load();
  db.settings = { ...db.settings, ...patch };
  await persist();
  return db.settings;
}

export async function list<K extends CollectionKey>(key: K): Promise<DB[K]> {
  return (await load())[key];
}

export function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export async function insert<K extends CollectionKey>(key: K, item: Partial<DB[K][number]>) {
  const db = await load();
  const rec = { ...item, id: (item as { id?: string }).id || uid(key.slice(0, 4)) } as DB[K][number];
  (db[key] as DB[K][number][]).unshift(rec);
  await persist();
  return rec;
}

export async function update<K extends CollectionKey>(key: K, id: string, patch: Partial<DB[K][number]>) {
  const db = await load();
  const arr = db[key] as DB[K][number][];
  const i = arr.findIndex((r) => r.id === id);
  if (i < 0) return null;
  arr[i] = { ...arr[i], ...patch, id };
  await persist();
  return arr[i];
}

export async function remove<K extends CollectionKey>(key: K, id: string) {
  const db = await load();
  const arr = db[key] as DB[K][number][];
  const i = arr.findIndex((r) => r.id === id);
  if (i < 0) return false;
  arr.splice(i, 1);
  await persist();
  return true;
}

export async function replaceCollection<K extends CollectionKey>(key: K, items: DB[K]) {
  const db = await load();
  db[key] = items;
  await persist();
  return items;
}

export async function resetDemo() {
  store.db = createSeed();
  await persist();
}
