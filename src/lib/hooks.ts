import { useEffect, useState } from 'react'
import { getBackend } from './backend'

/** 把存储地址（local:// / sample: / https://）转换为可直接渲染的地址 */
export function useResolvedUrl(url: string | null | undefined): string {
  const isAsync = !!url && (url.startsWith('local://') || url.startsWith('sample:'))
  const [resolved, setResolved] = useState<string>(() => (url && !isAsync ? url : ''))

  useEffect(() => {
    let alive = true
    if (!url) {
      setResolved('')
      return
    }
    if (!url.startsWith('local://') && !url.startsWith('sample:')) {
      setResolved(url)
      return
    }
    getBackend()
      .resolveUrl(url)
      .then((u) => {
        if (alive) setResolved(u)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [url])

  return resolved
}

/** 把一组媒体地址批量解析（保持顺序） */
export function useResolvedUrls(urls: string[]): string[] {
  const key = urls.join('|')
  const [resolved, setResolved] = useState<string[]>([])

  useEffect(() => {
    let alive = true
    Promise.all(urls.map((u) => getBackend().resolveUrl(u).catch(() => ''))).then((list) => {
      if (alive) setResolved(list)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return resolved
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<(available: boolean) => void>()

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e as BeforeInstallPromptEvent
    listeners.forEach((cb) => cb(true))
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    listeners.forEach((cb) => cb(false))
  })
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false
  const mq = window.matchMedia('(display-mode: standalone)').matches
  const ios = (window.navigator as unknown as { standalone?: boolean }).standalone === true
  return mq || ios
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

/** PWA 安装提示：Android/桌面 Chrome 可直接拉起安装，iOS 需提示「分享 → 添加到主屏幕」 */
export function useInstallPrompt() {
  const [available, setAvailable] = useState(Boolean(deferredPrompt))
  const [standalone, setStandalone] = useState(isStandaloneMode)

  useEffect(() => {
    const cb = (v: boolean) => setAvailable(v)
    listeners.add(cb)
    const mq = window.matchMedia('(display-mode: standalone)')
    const onMq = () => setStandalone(isStandaloneMode())
    mq.addEventListener?.('change', onMq)
    return () => {
      listeners.delete(cb)
      mq.removeEventListener?.('change', onMq)
    }
  }, [])

  async function install(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!deferredPrompt) return 'unavailable'
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === 'accepted') {
      deferredPrompt = null
      setAvailable(false)
    }
    return choice.outcome
  }

  return { available, standalone, install, isIOS: isIOSDevice() }
}
