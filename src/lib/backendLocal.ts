import seedJson from '../data/seed.json'
import { LOCAL_ADMIN_PIN } from '../config'
import type {
  AuthState,
  Backend,
  MediaItem,
  Post,
  PostInput,
  SignInResult,
} from '../types'
import { uid } from './utils'

export const SEED_POSTS = seedJson as unknown as Post[]

const DB_NAME = 'sl-hub-db'
const DB_VER = 1
const STORE_POSTS = 'posts'
const STORE_BLOBS = 'blobs'
const LS_DELETED = 'sl-local-deleted-seed'
const LS_SEED_VIEWS = 'sl-local-seed-views'
const LS_ADMIN = 'sl-local-admin'
const LS_ADMIN_EMAIL = 'sl-local-admin-email'
const LS_PING = 'sl-hub-ping'
const CHANNEL = 'sl-hub-sync'

interface BlobRecord {
  id: string
  blob: Blob
  name: string
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('当前浏览器不支持 IndexedDB'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VER)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_POSTS)) {
        db.createObjectStore(STORE_POSTS, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error || new Error('IndexedDB 打开失败'))
  })
}

let dbPromise: Promise<IDBDatabase> | null = null
function getDb() {
  if (!dbPromise) dbPromise = openDb()
  return dbPromise
}

function idbAll<T>(store: string): Promise<T[]> {
  return getDb().then(
    (db) =>
      new Promise<T[]>((resolve, reject) => {
        const req = db.transaction(store, 'readonly').objectStore(store).getAll()
        req.onsuccess = () => resolve((req.result as T[]) || [])
        req.onerror = () => reject(req.error)
      }),
  )
}

function idbGet<T>(store: string, key: string): Promise<T | undefined> {
  return getDb().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const req = db.transaction(store, 'readonly').objectStore(store).get(key)
        req.onsuccess = () => resolve(req.result as T | undefined)
        req.onerror = () => reject(req.error)
      }),
  )
}

function idbPut<T>(store: string, value: T): Promise<void> {
  return getDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite')
        tx.objectStore(store).put(value as unknown as object)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error || new Error('写入被中断'))
      }),
  )
}

function idbDelete(store: string, key: string): Promise<void> {
  return getDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite')
        tx.objectStore(store).delete(key)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      }),
  )
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 忽略存储异常 */
  }
}

/**
 * 本机演示模式：内容与媒体文件保存在当前浏览器的 IndexedDB 中，
 * 并用 BroadcastChannel 在同一浏览器的多个标签页之间同步。
 * 配置 Supabase 后会自动切换到云端模式，无需改动页面代码。
 */
export function createLocalBackend(): Backend {
  const urlCache = new Map<string, string>()
  const authListeners = new Set<(s: AuthState) => void>()
  let channel: BroadcastChannel | null = null
  let isAdmin = false
  let adminEmail: string | null = null

  try {
    isAdmin = localStorage.getItem(LS_ADMIN) === '1'
    adminEmail = isAdmin ? localStorage.getItem(LS_ADMIN_EMAIL) || '本机管理员' : null
  } catch {
    /* ignore */
  }

  function currentAuth(): AuthState {
    return { isAdmin, email: adminEmail }
  }

  function emitAuth() {
    const s = currentAuth()
    authListeners.forEach((cb) => cb(s))
  }

  function ensureChannel(): BroadcastChannel | null {
    if (channel) return channel
    if (typeof BroadcastChannel === 'undefined') return null
    channel = new BroadcastChannel(CHANNEL)
    return channel
  }

  function notify() {
    try {
      ensureChannel()?.postMessage({ t: Date.now() })
    } catch {
      /* ignore */
    }
    try {
      localStorage.setItem(LS_PING, String(Date.now()))
    } catch {
      /* ignore */
    }
  }

  function deletedSeedIds(): string[] {
    return readJson<string[]>(LS_DELETED, [])
  }

  async function allLocalPosts(): Promise<Post[]> {
    return idbAll<Post>(STORE_POSTS)
  }

  async function mergedPosts(): Promise<Post[]> {
    const local = await allLocalPosts()
    const localMap = new Map(local.map((p) => [p.id, p]))
    const deleted = new Set(deletedSeedIds())
    const seedViews = readJson<Record<string, number>>(LS_SEED_VIEWS, {})
    const merged: Post[] = []
    for (const s of SEED_POSTS) {
      if (deleted.has(s.id)) continue
      const override = localMap.get(s.id)
      if (override) {
        merged.push(override)
        localMap.delete(s.id)
      } else {
        merged.push({ ...s, views: seedViews[s.id] ?? s.views })
      }
    }
    merged.push(...localMap.values())
    return merged
  }

  async function getPost(id: string): Promise<Post | null> {
    const local = await idbGet<Post>(STORE_POSTS, id)
    if (local) return local
    if (deletedSeedIds().includes(id)) return null
    const seed = SEED_POSTS.find((p) => p.id === id)
    if (!seed) return null
    const seedViews = readJson<Record<string, number>>(LS_SEED_VIEWS, {})
    return { ...seed, views: seedViews[id] ?? seed.views }
  }

  return {
    mode: 'local',

    async listPosts() {
      const all = await mergedPosts()
      return all
        .filter((p) => (isAdmin ? true : p.status === 'published'))
        .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    },

    getPost,

    async createPost(input: PostInput) {
      const now = new Date().toISOString()
      const post: Post = {
        ...input,
        id: uid(),
        views: 0,
        author_name: input.status === 'published' ? '本机管理员' : '本机管理员',
        created_at: now,
        updated_at: now,
      }
      await idbPut(STORE_POSTS, post)
      notify()
      return post
    },

    async updatePost(id, patch) {
      const existing = await getPost(id)
      if (!existing) throw new Error('内容不存在或已被删除')
      const updated: Post = {
        ...existing,
        ...patch,
        id,
        updated_at: new Date().toISOString(),
      }
      await idbPut(STORE_POSTS, updated)
      notify()
      return updated
    },

    async deletePost(id) {
      const local = await idbGet<Post>(STORE_POSTS, id)
      if (local) {
        for (const m of local.media || []) {
          const blobId = m.url.startsWith('local://') ? m.url.slice(8) : null
          if (blobId) {
            await idbDelete(STORE_BLOBS, blobId).catch(() => undefined)
            const cached = urlCache.get(m.url)
            if (cached) {
              URL.revokeObjectURL(cached)
              urlCache.delete(m.url)
            }
          }
        }
        await idbDelete(STORE_POSTS, id)
      }
      if (SEED_POSTS.some((p) => p.id === id)) {
        const deleted = new Set(deletedSeedIds())
        deleted.add(id)
        writeJson(LS_DELETED, [...deleted])
      }
      notify()
    },

    async incrementViews(id) {
      const local = await idbGet<Post>(STORE_POSTS, id)
      if (local) {
        await idbPut(STORE_POSTS, { ...local, views: (local.views || 0) + 1 })
        return
      }
      if (SEED_POSTS.some((p) => p.id === id)) {
        const map = readJson<Record<string, number>>(LS_SEED_VIEWS, {})
        map[id] = (map[id] || 0) + 1
        writeJson(LS_SEED_VIEWS, map)
      }
    },

    async uploadFile(blob, fileName, folder, onProgress) {
      const id = uid()
      onProgress?.(15)
      await idbPut<BlobRecord>(STORE_BLOBS, { id, blob, name: fileName })
      onProgress?.(100)
      return `local://${id}`
    },

    async resolveUrl(url) {
      if (url.startsWith('sample:')) {
        return `${import.meta.env.BASE_URL}samples/${url.slice(7)}`
      }
      if (!url.startsWith('local://')) return url
      const cached = urlCache.get(url)
      if (cached) return cached
      const rec = await idbGet<BlobRecord>(STORE_BLOBS, url.slice(8))
      if (!rec) return ''
      const objectUrl = URL.createObjectURL(rec.blob)
      urlCache.set(url, objectUrl)
      return objectUrl
    },

    subscribe(onChange) {
      let bc: BroadcastChannel | null = null
      try {
        bc = ensureChannel()
        if (bc) bc.addEventListener('message', onChange)
      } catch {
        /* ignore */
      }
      const onStorage = (e: StorageEvent) => {
        if (e.key === LS_PING) onChange()
      }
      window.addEventListener('storage', onStorage)
      return () => {
        try {
          bc?.removeEventListener('message', onChange)
        } catch {
          /* ignore */
        }
        window.removeEventListener('storage', onStorage)
      }
    },

    async getSession() {
      return currentAuth()
    },

    async signIn(email, password): Promise<SignInResult> {
      await new Promise((r) => setTimeout(r, 250))
      if (password !== LOCAL_ADMIN_PIN) {
        return { ok: false, error: '管理口令不正确（本机演示模式默认口令 888888）' }
      }
      isAdmin = true
      adminEmail = email.trim() || '本机管理员'
      try {
        localStorage.setItem(LS_ADMIN, '1')
        localStorage.setItem(LS_ADMIN_EMAIL, adminEmail)
      } catch {
        /* ignore */
      }
      emitAuth()
      return { ok: true }
    },

    async signOut() {
      isAdmin = false
      adminEmail = null
      try {
        localStorage.removeItem(LS_ADMIN)
        localStorage.removeItem(LS_ADMIN_EMAIL)
      } catch {
        /* ignore */
      }
      emitAuth()
    },

    onAuthChange(cb) {
      authListeners.add(cb)
      return () => authListeners.delete(cb)
    },
  }
}

/** 供编辑器在清理媒体时复用类型 */
export type { MediaItem }
