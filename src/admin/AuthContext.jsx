import { createContext, useContext, useEffect, useState } from 'react'

const AuthContext = createContext(undefined)

// کاربر تا وقتی کش مرورگر (localStorage) پاک نشود لاگین می‌ماند،
// اما حداکثر تا ۳ روز بعد از ورود، به‌صورت خودکار خارج می‌شود.
const LOGIN_AT_KEY = 'dm_login_at'
const MAX_SESSION_MS = 3 * 24 * 60 * 60 * 1000

function isSessionExpired() {
  const loginAt = localStorage.getItem(LOGIN_AT_KEY)
  if (!loginAt) return false
  return Date.now() - Number(loginAt) > MAX_SESSION_MS
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    let unsubscribe
    let authApi

    async function init() {
      try {
        // کلاینت کامل Supabase فقط بعد از mount برنامه لازم است؛
        // کاربر مهمان نباید آن را در bundle اولیه دانلود کند.
        authApi = await import('../services/authService')
        const s = await authApi.getCurrentSession()
        if (!alive) return
        if (s) {
          if (isSessionExpired()) {
            localStorage.removeItem(LOGIN_AT_KEY)
            await authApi.logout()
            setSession(null)
          } else {
            if (!localStorage.getItem(LOGIN_AT_KEY)) {
              localStorage.setItem(LOGIN_AT_KEY, String(Date.now()))
            }
            setSession(s)
          }
        } else {
          setSession(null)
        }
      } catch {
        if (alive) setSession(null)
      } finally {
        if (alive) setLoading(false)
      }
    }
    init()

    import('../services/authService').then((api) => {
      if (!alive) return
      authApi = api
      unsubscribe = api.onAuthStateChange((s, event) => {
        if (event === 'SIGNED_IN') {
          localStorage.setItem(LOGIN_AT_KEY, String(Date.now()))
        }
        if (event === 'SIGNED_OUT') {
          localStorage.removeItem(LOGIN_AT_KEY)
        }
        setSession(s)
        setLoading(false)
      })
    })

    // هر بار کاربر برمی‌گردد به تب سایت، انقضای ۳ روزه را دوباره چک کن
    function handleVisibility() {
      if (document.visibilityState === 'visible' && isSessionExpired()) {
        localStorage.removeItem(LOGIN_AT_KEY)
        authApi?.logout().then(() => alive && setSession(null))
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      alive = false
      unsubscribe && unsubscribe()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  const value = {
    session,
    user: session?.user ?? null,
    isAuthenticated: !!session,
    loading,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (ctx === undefined) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
