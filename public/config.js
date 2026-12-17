# 运行时配置：已接入 Supabase（store-learning 项目，ap-southeast-1）
# 也可通过 GitHub 仓库 Settings → Secrets and variables → Actions → Variables 配置
# VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY（构建时注入，优先级高于此文件）
# anon public key 为公开配置，数据安全由数据库 RLS 权限规则保证；切勿在此填写 service_role key
window.__APP_CONFIG__ = {
  supabaseUrl: 'https://lbdcnbgftlmkgpgxswgv.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxiZGNuYmdmdGxta2dwZ3hzd2d2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0ODg1NjgsImV4cCI6MjExMzA2NDU2OH0.PAW5l0I4BGcI663x_XRIPhqcJeFeYB3eZ_A1xtkDfFw',
}
