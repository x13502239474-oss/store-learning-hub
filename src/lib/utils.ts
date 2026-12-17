/** 生成随机 ID（兼容非安全上下文） */
export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`)

export function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`
}

export function formatViews(n: number): string {
  if (!n) return '0'
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** 解析标签输入：支持中英文逗号、顿号、空格、# 号分隔 */
export function parseTags(raw: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  raw
    .split(/[,，、\s#]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .forEach((t) => {
      const key = t.toLowerCase()
      if (!seen.has(key) && t.length <= 12) {
        seen.add(key)
        out.push(t)
      }
    })
  return out.slice(0, 8)
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* 继续走降级方案 */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '-1000px'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export function scrollTop(smooth = false) {
  try {
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' })
  } catch {
    window.scrollTo(0, 0)
  }
}

/** 压缩图片到指定最大边长，输出 JPEG（GIF 保留原样以保留动图） */
export async function compressImage(
  file: File,
  maxSide = 1920,
  quality = 0.85,
): Promise<{ blob: Blob; name: string }> {
  const isGif = file.type === 'image/gif'
  if (isGif || !file.type.startsWith('image/')) {
    return { blob: file, name: file.name }
  }
  try {
    const bitmap = await loadBitmap(file)
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const w = Math.max(1, Math.round(bitmap.width * scale))
    const h = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return { blob: file, name: file.name }
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(bitmap as CanvasImageSource, 0, 0, w, h)
    if ('close' in bitmap && typeof bitmap.close === 'function') bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', quality),
    )
    if (!blob) return { blob: file, name: file.name }
    // 压缩后反而更大且原图不大，直接用原图
    if (blob.size >= file.size && file.size < 500 * 1024) {
      return { blob: file, name: file.name }
    }
    const base = file.name.replace(/\.[^.]+$/, '') || 'image'
    return { blob, name: `${base}.jpg` }
  } catch {
    return { blob: file, name: file.name }
  }
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file)
    } catch {
      /* 某些浏览器对 HEIC 等格式不支持，降级到 Image */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('image decode failed'))
      img.src = url
    })
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
}

export function extFromName(name: string, fallback = 'bin'): string {
  const m = /\.([a-zA-Z0-9]{1,6})$/.exec(name)
  return m ? m[1].toLowerCase() : fallback
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}
