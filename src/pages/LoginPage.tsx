import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { BRAND_LINE, LOCAL_ADMIN_PIN, SITE_SHORT } from '../config'
import { useAuth } from '../lib/auth'

export function LoginPage() {
  const { isAdmin, ready, isCloud, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const from = (location.state as { from?: string } | null)?.from || '/admin'

  if (ready && isAdmin) return <Navigate to={from} replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (submitting) return
    setError('')
    if (isCloud && !email.trim()) {
      setError('请填写管理员邮箱')
      return
    }
    if (!password) {
      setError('请填写密码')
      return
    }
    setSubmitting(true)
    try {
      const res = await signIn(isCloud ? email : email || '本机管理员', password)
      if (res.ok) {
        toast('登录成功，欢迎回来', 'success')
        navigate(from, { replace: true })
      } else {
        setError(res.error || '登录失败，请检查账号信息')
      }
    } catch (err) {
      setError((err as Error)?.message || '登录失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page login-page">
      <div className="login-card">
        <div className="login-brand">
          <span className="brand-mark brand-mark--lg" aria-hidden="true">
            <i />
          </span>
          <div>
            <span className="login-brand-line">{BRAND_LINE}</span>
            <span className="login-brand-name">{SITE_SHORT} · 管理员登录</span>
          </div>
        </div>

        <p className="login-intro">
          只有管理员可以发布、修改内容；门店同事<strong>无需登录</strong>，打开链接即可浏览学习。
        </p>

        {!isCloud && (
          <div className="notice notice--warn">
            <Icon name="alert" size={17} />
            <div>
              <b>当前为本机演示模式</b>
              <p>
                尚未配置云端后端，发布的内容只保存在当前浏览器。邮箱可留空，输入口令{' '}
                <code>{LOCAL_ADMIN_PIN}</code> 进入本机管理模式。在 <code>public/config.js</code>{' '}
                填入 Supabase 配置并重新部署后，即可开启多门店实时同步。
              </p>
            </div>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span className="field-label">管理员邮箱</span>
            <div className="input-wrap">
              <Icon name="user" size={17} />
              <input
                type="email"
                inputMode="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isCloud ? 'name@example.com' : '本机演示可留空'}
                disabled={submitting}
              />
            </div>
          </label>

          <label className="field">
            <span className="field-label">密码</span>
            <div className="input-wrap">
              <Icon name="shield" size={17} />
              <input
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isCloud ? '请输入管理员密码' : `演示口令 ${LOCAL_ADMIN_PIN}`}
                disabled={submitting}
              />
              <button
                type="button"
                className="input-suffix"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? '隐藏密码' : '显示密码'}
              >
                <Icon name="eye" size={17} />
              </button>
            </div>
          </label>

          {error && (
            <div className="form-error" role="alert">
              <Icon name="alert" size={16} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
            {submitting ? '登录中…' : '登录管理后台'}
            {!submitting && <Icon name="chevronRight" size={17} />}
          </button>
        </form>

        <div className="login-foot">
          <Link to="/section/cases" className="back-link">
            <Icon name="arrowLeft" size={16} />
            返回学习首页
          </Link>
          <span className={`mode-pill ${isCloud ? 'mode-pill--cloud' : 'mode-pill--local'}`}>
            {isCloud ? '云端同步模式' : '本机演示模式'}
          </span>
        </div>
      </div>
    </div>
  )
}
