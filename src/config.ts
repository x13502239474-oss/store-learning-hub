// 站点与后端配置：支持「构建时环境变量」与「运行时 config.js」两种方式
const runtime = (typeof window !== 'undefined' && window.__APP_CONFIG__) || {}

export const SUPABASE_URL = (
  import.meta.env.VITE_SUPABASE_URL ||
  runtime.supabaseUrl ||
  ''
).trim()

export const SUPABASE_ANON_KEY = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  runtime.supabaseAnonKey ||
  ''
).trim()

/** 是否已配置云端后端（Supabase）；未配置时自动退回本机演示模式 */
export const CLOUD_ENABLED = Boolean(
  SUPABASE_URL.startsWith('https://') && SUPABASE_ANON_KEY.length > 20,
)

export const SITE_NAME = '老赖不赖 / 美百年门店学习'
export const SITE_SHORT = '门店学习'
export const BRAND_LINE = '老赖不赖 / 美百年'

/** 单个视频文件上限（MB）。Supabase 免费版默认单文件 50MB，可在 Storage 设置中调大 */
export const MAX_VIDEO_MB = 50
/** 单张图片原始文件上限（MB），上传前会自动压缩到 1920px 内 */
export const MAX_IMAGE_MB = 15
/** 本机演示模式进入管理端的口令 */
export const LOCAL_ADMIN_PIN = '888888'

export const STORAGE_BUCKET = 'media'
