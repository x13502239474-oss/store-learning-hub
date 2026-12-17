import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { BRAND_LINE, SITE_SHORT } from '../config'
import { useAuth } from '../lib/auth'
import { useInstallPrompt } from '../lib/hooks'
import { cx, scrollTop } from '../lib/utils'
import { SECTIONS } from '../data/sections'
import { Icon, SECTION_ICONS } from './Icon'
import { useToast } from './Toast'

export function Header() {
  const { isAdmin } = useAuth()
  const { available, standalone, install } = useInstallPrompt()
  const { toast } = useToast()
  const location = useLocation()
  const [helpOpen, setHelpOpen] = useState(false)

  async function handleInstall() {
    if (available) {
      const result = await install()
      if (result === 'accepted') {
        toast('已开始安装，桌面会新增「门店学习」图标', 'success')
      }
      return
    }
    setHelpOpen(true)
  }

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link
            to="/section/cases"
            className="brand"
            aria-label="老赖不赖 / 美百年门店学习 首页"
            onClick={() => scrollTop()}
          >
            <span className="brand-mark" aria-hidden="true">
              <i />
            </span>
            <span className="brand-text">
              <span className="brand-line">{BRAND_LINE}</span>
              <span className="brand-name">{SITE_SHORT}</span>
            </span>
          </Link>

          <nav className="desktop-tabs" aria-label="版块导航">
            {SECTIONS.map((s) => (
              <NavLink
                key={s.id}
                to={`/section/${s.id}`}
                className={({ isActive }) => cx('desktop-tab', isActive && 'is-active')}
                style={{ ['--accent' as string]: s.accent, ['--accent-soft' as string]: s.accentSoft }}
              >
                <Icon name={SECTION_ICONS[s.id]} size={17} />
                <span>{s.name}</span>
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            {!standalone && (
              <button
                type="button"
                className="header-btn header-btn--install"
                onClick={handleInstall}
                title="安装到桌面，离线也能看"
              >
                <Icon name="download" size={18} />
                <span>安装</span>
              </button>
            )}
            {isAdmin ? (
              <Link to="/admin" className="header-btn header-btn--admin is-on" title="进入管理后台">
                <Icon name="shield" size={18} />
                <span>管理后台</span>
              </Link>
            ) : (
              <Link to="/login" className="header-btn" title="管理员登录" state={{ from: location.pathname }}>
                <Icon name="shield" size={18} />
                <span>管理员</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {helpOpen && (
        <div className="modal-mask" role="dialog" aria-modal="true" aria-label="安装到桌面" onClick={() => setHelpOpen(false)}>
          <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon modal-icon--ink">
              <Icon name="download" size={22} />
            </div>
            <h3>把「门店学习」安装到桌面</h3>
            <p className="modal-desc">安装后像 App 一样从桌面打开，已看过的内容断网也能复习。</p>
            <ul className="install-steps">
              <li>
                <b>安卓 / 电脑 Chrome、Edge</b>：点击浏览器右上角菜单（⋮ 或 …），选择「安装应用」或「添加到主屏幕」。
              </li>
              <li>
                <b>iPhone / iPad Safari</b>：点击底部分享按钮，选择「添加到主屏幕」，再点右上角「添加」。
              </li>
              <li>
                <b>微信内打开</b>：点击右上角「…」，选择「在浏览器打开」后再按上面的方法安装。
              </li>
            </ul>
            <div className="modal-actions">
              <button type="button" className="btn btn--primary" onClick={() => setHelpOpen(false)}>
                知道了
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/** 移动端底部版块导航 */
export function TabBar() {
  const location = useLocation()
  return (
    <nav className="tabbar" aria-label="版块导航">
      <div className="tabbar-inner">
        {SECTIONS.map((s) => {
          const active = location.pathname === `/section/${s.id}`
          return (
            <NavLink
              key={s.id}
              to={`/section/${s.id}`}
              onClick={() => scrollTop()}
              className={cx('tab-item', active && 'is-active')}
              style={{ ['--accent' as string]: s.accent }}
            >
              <span className="tab-icon">
                <Icon name={SECTION_ICONS[s.id]} size={21} strokeWidth={active ? 2 : 1.7} />
              </span>
              <span className="tab-label">{s.name}</span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
