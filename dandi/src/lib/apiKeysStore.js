import { createHash, randomBytes, randomUUID } from "crypto";
import { mkdir, readFile, rename, writeFile } from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "api-keys.json");

/** @typedef {{ id: string, name: string, keyPrefix: string, keyHash: string, createdAt: string, updatedAt: string, disabled: boolean }} ApiKeyRecord */

/** @type {Promise<void>} */
let chain = Promise.resolve();

/**
 * @template T
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
function serialized(fn) {
  const run = chain.then(fn, fn);
  chain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function ensureDataDir() {
  await mkdir(DATA_DIR, { recursive: true });
}

/**
 * @returns {Promise<{ keys: ApiKeyRecord[] }>}
 */
async function readStore() {
  try {
    const raw = await readFile(STORE_PATH, "utf8");
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.keys)) {
      return { keys: [] };
    }
    return { keys: data.keys };
  } catch (e) {
    if (/** @type {NodeJS.ErrnoException} */ (e).code === "ENOENT") {
      return { keys: [] };
    }
    throw e;
  }
}

/**
 * @param {{ keys: ApiKeyRecord[] }} data
 */
async function writeStoreAtomic(data) {
  await ensureDataDir();
  const tmp = `${STORE_PATH}.${randomUUID()}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await rename(tmp, STORE_PATH);
}

/**
 * @param {string} plaintext
 */
export function hashApiKey(plaintext) {
  return createHash("sha256").update(plaintext, "utf8").digest("hex");
}

export function generateApiKey() {
  const suffix = randomBytes(24).toString("base64url");
  return `dandi_${suffix}`;
}

/**
 * @param {{ name: string, plaintext: string }} input
 * @returns {Promise<{ record: ApiKeyRecord, plaintext: string }>}
 */
export async function createKey({ name, plaintext }) {
  const keyHash = hashApiKey(plaintext);
  const keyPrefix = plaintext.slice(0, 12);
  const now = new Date().toISOString();
  /** @type {ApiKeyRecord} */
  const record = {
    id: randomUUID(),
    name: name.trim(),
    keyPrefix,
    keyHash,
    createdAt: now,
    updatedAt: now,
    disabled: false,
  };

  return serialized(async () => {
    const data = await readStore();
    data.keys.push(record);
    await writeStoreAtomic(data);
    return { record, plaintext };
  });
}

/**
 * @returns {Promise<ApiKeyRecord[]>}
 */
export async function listKeys() {
  return serialized(async () => {
    const { keys } = await readStore();
    return keys.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
}

/**
 * @param {string} id
 * @returns {Promise<ApiKeyRecord | null>}
 */
export async function getKeyById(id) {
  return serialized(async () => {
    const { keys } = await readStore();
    return keys.find((k) => k.id === id) ?? null;
  });
}

/**
 * @param {string} id
 * @param {{ name?: string, disabled?: boolean }} patch
 * @returns {Promise<ApiKeyRecord | null>}
 */
export async function updateKey(id, patch) {
  return serialized(async () => {
    const data = await readStore();
    const idx = data.keys.findIndex((k) => k.id === id);
    if (idx === -1) return null;
    const cur = data.keys[idx];
    if (typeof patch.name === "string") {
      cur.name = patch.name.trim();
    }
    if (typeof patch.disabled === "boolean") {
      cur.disabled = patch.disabled;
    }
    cur.updatedAt = new Date().toISOString();
    await writeStoreAtomic(data);
    return cur;
  });
}

/**
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function deleteKey(id) {
  return serialized(async () => {
    const data = await readStore();
    const next = data.keys.filter((k) => k.id !== id);
    if (next.length === data.keys.length) return false;
    data.keys = next;
    await writeStoreAtomic(data);
    return true;
  });
}

/**
 * Verify a plaintext API key against stored hashes (for future auth middleware).
 * @param {string} plaintext
 * @returns {Promise<ApiKeyRecord | null>}
 */
export async function findKeyByPlaintext(plaintext) {
  const h = hashApiKey(plaintext);
  const { keys } = await readStore();
  return keys.find((k) => k.keyHash === h && !k.disabled) ?? null;
}
