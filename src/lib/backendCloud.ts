import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { STORAGE_BUCKET, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config'
import type { AuthState, Backend, Post, PostInput, SignInResult } from '../types'
import { extFromName } from './utils'

function mapRow(row: Record<string, unknown>): Post {
  return {
    id: String(row.id),
    section: row.section as Post['section'],
    type: row.type as Post['type'],
    title: String(row.title ?? ''),
    summary: String(row.summary ?? ''),
    content: String(row.content ?? ''),
    cover_url: (row.cover_url as string | null) ?? null,
    cover_variant: Number(row.cover_variant ?? 0),
    media: Array.isArray(row.media) ? (row.media as Post['media']) : [],
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    featured: Boolean(row.featured),
    status: row.status as Post['status'],
    author_name: (row.author_name as string | null) ?? null,
    views: Number(row.views ?? 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }
}

function friendlyError(err: unknown): string {
  const e = err as { message?: string; code?: string; status?: number; error?: string } | null
  const msg = e?.message || e?.error || '操作失败，请稍后重试'
  if (/Invalid login credentials/i.test(msg)) return '邮箱或密码不正确'
  if (/Email not confirmed/i.test(msg)) return '该邮箱尚未确认，请到 Supabase 后台将用户设为已确认'
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
    return '网络请求失败：请检查网络，或确认 Supabase 项目未暂停'
  }
  if (/row-level security|violates row-level security/i.test(msg)) {
    return '没有操作权限：该账号不在管理员白名单，或数据库权限脚本尚未执行'
  }
  if (/Bucket not found/i.test(msg)) return '存储桶 media 不存在，请先执行 supabase/schema.sql'
  if (/payload too large|exceeded the maximum allowed size/i.test(msg)) {
    return '文件超过存储桶大小限制，请压缩后再上传或使用视频链接'
  }
  if (/relation .* does not exist|Could not find the table|Could not find the function/i.test(msg)) {
    return '数据库尚未初始化：请先在 Supabase SQL Editor 执行 supabase/schema.sql'
  }
  return msg
}

export function createCloudBackend(): Backend {
  const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'sl-hub-auth',
    },
  })

  async function checkAdmin(): Promise<AuthState> {
    const { data: sessionData } = await supabase.auth.getSession()
    const email = sessionData.session?.user?.email ?? null
    if (!email) return { isAdmin: false, email: null }
    try {
      const { data, error } = await supabase.rpc('is_admin')
      if (error) {
        console.warn('[cloud] is_admin 检查失败:', error.message)
        return { isAdmin: false, email }
      }
      return { isAdmin: data === true, email }
    } catch {
      return { isAdmin: false, email }
    }
  }

  return {
    mode: 'cloud',

    async listPosts() {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw new Error(friendlyError(error))
      return (data || []).map((r) => mapRow(r as Record<string, unknown>))
    },

    async getPost(id) {
      const { data, error } = await supabase.from('posts').select('*').eq('id', id).maybeSingle()
      if (error) throw new Error(friendlyError(error))
      return data ? mapRow(data as Record<string, unknown>) : null
    },

    async createPost(input: PostInput) {
      const { data: sessionData } = await supabase.auth.getSession()
      const email = sessionData.session?.user?.email || ''
      const authorName = email ? email.split('@')[0] : '管理员'
      const { data, error } = await supabase
        .from('posts')
        .insert({ ...input, author_name: authorName })
        .select('*')
        .single()
      if (error) throw new Error(friendlyError(error))
      return mapRow(data as Record<string, unknown>)
    },

    async updatePost(id, patch) {
      const { data, error } = await supabase
        .from('posts')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .single()
      if (error) throw new Error(friendlyError(error))
      return mapRow(data as Record<string, unknown>)
    },

    async deletePost(id) {
      const { error } = await supabase.from('posts').delete().eq('id', id)
      if (error) throw new Error(friendlyError(error))
    },

    async incrementViews(id) {
      try {
        await supabase.rpc('increment_post_views', { p_id: id })
      } catch {
        /* 计数失败不影响阅读 */
      }
    },

    uploadFile(file, fileName, folder, onProgress) {
      return new Promise<string>((resolve, reject) => {
        supabase.auth
          .getSession()
          .then(({ data }) => {
            const token = data.session?.access_token
            if (!token) {
              reject(new Error('登录已过期，请重新登录后再上传'))
              return
            }
            const ext = extFromName(fileName, folder === 'videos' ? 'mp4' : 'jpg')
            const rand = Math.random().toString(36).slice(2, 8)
            const path = `${folder}/${Date.now()}-${rand}.${ext}`
            const xhr = new XMLHttpRequest()
            xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${path}`)
            xhr.setRequestHeader('Authorization', `Bearer ${token}`)
            xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY)
            xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
            xhr.setRequestHeader('x-upsert', 'false')
            xhr.upload.onprogress = (ev) => {
              if (ev.lengthComputable && ev.total > 0) {
                onProgress?.(Math.min(99, Math.round((ev.loaded / ev.total) * 100)))
              }
            }
            xhr.onerror = () => reject(new Error('上传失败：网络异常，请检查网络后重试'))
            xhr.onabort = () => reject(new Error('上传已取消'))
            xhr.onload = () => {
              if (xhr.status >= 200 && xhr.status < 300) {
                onProgress?.(100)
                resolve(`${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${path}`)
              } else {
                let msg = `上传失败（${xhr.status}）`
                try {
                  const j = JSON.parse(xhr.responseText) as { message?: string; error?: string }
                  msg = friendlyError({ message: j.message || j.error || msg })
                } catch {
                  /* ignore */
                }
                if (xhr.status === 403) msg = '上传被拒绝：请确认已登录管理员账号，并已执行 supabase/schema.sql'
                reject(new Error(msg))
              }
            }
            xhr.send(file)
          })
          .catch(() => reject(new Error('无法获取登录状态，请重新登录')))
      })
    },

    async resolveUrl(url) {
      if (url.startsWith('sample:')) {
        return `${import.meta.env.BASE_URL}samples/${url.slice(7)}`
      }
      return url
    },

    subscribe(onChange) {
      const channel = supabase
        .channel(`sl-posts-${Math.random().toString(36).slice(2, 10)}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'posts' },
          () => {
            onChange()
          },
        )
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            console.warn('[cloud] Realtime 订阅异常:', status)
          }
        })
      return () => {
        supabase.removeChannel(channel)
      }
    },

    async getSession() {
      return checkAdmin()
    },

    async signIn(email, password): Promise<SignInResult> {
      const cleanEmail = email.trim()
      if (!cleanEmail || !password) return { ok: false, error: '请填写邮箱和密码' }
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      })
      if (error) return { ok: false, error: friendlyError(error) }
      const state = await checkAdmin()
      if (!state.isAdmin) {
        await supabase.auth.signOut()
        return {
          ok: false,
          error: '该账号没有发布权限。请让运营同学在 Supabase 中执行 grant_admin 将其加入管理员白名单。',
        }
      }
      return { ok: true }
    },

    async signOut() {
      await supabase.auth.signOut()
    },

    onAuthChange(cb) {
      const { data } = supabase.auth.onAuthStateChange(() => {
        // 在回调中直接调用 Supabase SDK 可能造成死锁，放到下一个事件循环
        setTimeout(() => {
          checkAdmin()
            .then(cb)
            .catch(() => cb({ isAdmin: false, email: null }))
        }, 0)
      })
      return () => data.subscription.unsubscribe()
    },
  }
}
