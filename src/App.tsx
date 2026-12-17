import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { Header, TabBar } from './components/Header'
import { ToastProvider } from './components/Toast'
import { BRAND_LINE, SITE_SHORT } from './config'
import { AuthProvider } from './lib/auth'
import { IS_CLOUD } from './lib/backend'
import { scrollTop } from './lib/utils'
import { AdminPage } from './pages/AdminPage'
import { EditorPage } from './pages/EditorPage'
import { FeedPage } from './pages/FeedPage'
import { LoginPage } from './pages/LoginPage'
import { PostDetailPage } from './pages/PostDetailPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    scrollTop()
  }, [pathname])
  return null
}

function EditorRoute() {
  const { id } = useParams()
  return <EditorPage key={id || 'new'} />
}

function Shell() {
  const location = useLocation()
  const hideTabs = location.pathname.startsWith('/admin') || location.pathname.startsWith('/login')

  return (
    <div className={`app-shell ${hideTabs ? '' : 'has-tabbar'}`}>
      <ScrollToTop />
      <Header />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/section/cases" replace />} />
          <Route path="/section/:sectionId" element={<FeedPage />} />
          <Route path="/post/:id" element={<PostDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/new" element={<EditorRoute />} />
          <Route path="/admin/edit/:id" element={<EditorRoute />} />
          <Route path="*" element={<Navigate to="/section/cases" replace />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <span className="site-footer-brand">{BRAND_LINE} · {SITE_SHORT}</span>
        <span className="site-footer-meta">
          {IS_CLOUD ? '云端实时同步' : '本机演示模式'} · 仅供门店内部学习使用
        </span>
      </footer>

      {!hideTabs && <TabBar />}
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <HashRouter>
          <Shell />
        </HashRouter>
      </AuthProvider>
    </ToastProvider>
  )
}
