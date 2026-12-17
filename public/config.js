# 运行时配置（可选）：填入 Supabase 后即可开启云端同步，无需重新构建
# 也可通过 GitHub 仓库 Settings → Secrets and variables → Actions → Variables 配置
# VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY（构建时注入，优先级高于此文件）
# 留空时站点以「本机演示模式」运行：内容保存在当前浏览器 IndexedDB 中
window.__APP_CONFIG__ = {
  supabaseUrl: '',
  supabaseAnonKey: '',
}
