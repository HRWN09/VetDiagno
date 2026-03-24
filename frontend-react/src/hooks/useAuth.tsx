import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import type { UserData } from '@/lib/constants'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
if (!GOOGLE_CLIENT_ID) {
  console.error('VITE_GOOGLE_CLIENT_ID is not set in .env.local')
}
const SESSION_KEY = 'vetdiagno_user'

const SESSION_TTL_MS = 8 * 60 * 60 * 1000

function saveSession(userData: UserData) {
  const payload = { ...userData, expiresAt: Date.now() + SESSION_TTL_MS }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload))
}

function loadSession(): UserData | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const payload = JSON.parse(raw)
    if (Date.now() > payload.expiresAt) {
      sessionStorage.removeItem(SESSION_KEY)
      return null
    }
    const { expiresAt: _, ...userData } = payload
    return userData as UserData
  } catch {
    sessionStorage.removeItem(SESSION_KEY)
    return null
  }
}

interface AuthContextValue {
  isLoggedIn: boolean
  isAdmin: boolean
  user: UserData | null
  signInWithGoogle: () => void
  signOut: () => void
  renderGoogleButton: (containerId: string) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function decodeJwtPayload(token: string) {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(json)
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserData | null>(null)
  const isLoggedIn = user !== null
  const isAdmin = user?.isAdmin ?? false

  // Restore session on mount
  useEffect(() => {
    const saved = loadSession()
    if (saved) setUser(saved)
  }, [])

  // Initialize Google Sign-In
  useEffect(() => {
    let retryCount = 0
    let retryTimer: ReturnType<typeof setTimeout>

    const initGoogle = () => {
      const g = (window as any).google
      if (!g?.accounts) {
        // Retry up to 20 times (10 seconds total) while SDK loads
        if (retryCount < 20) {
          retryCount++
          retryTimer = setTimeout(initGoogle, 500)
        } else {
          console.warn('Google SDK failed to load after 10s')
        }
        return
      }

      try {
        g.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (response: any) => {
            try {
              const payload = decodeJwtPayload(response.credential)
              if (payload) {
                // Call our backend to verify token to get is_admin flag
                const res = await fetch((import.meta.env.VITE_API_BASE_URL || '') + '/api/auth/google', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ token: response.credential })
                })
                const data = await res.json()

                const userData: UserData = {
                  name: payload.name,
                  email: payload.email,
                  picture: payload.picture,
                  token: response.credential,
                  isAdmin: data.success ? data.is_admin : false,
                }
                setUser(userData)
                saveSession(userData)
              } else {
                console.error('Failed to decode JWT token')
              }
            } catch (error) {
              console.error('OAuth callback error:', error)
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        })

        const container = document.getElementById('g_id_signin')
        if (container) {
          g.accounts.id.renderButton(container, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            shape: 'pill',
            text: 'signin_with',
            logo_alignment: 'left',
            width: 300,
          })
        }
      } catch (error) {
        console.error('Google OAuth initialization error:', error)
      }
    }

    // Start trying immediately
    initGoogle()

    return () => {
      clearTimeout(retryTimer)
    }
  }, [])

  const signInWithGoogle = useCallback(() => {
    const g = (window as any).google
    if (g?.accounts) {
      g.accounts.id.prompt()
    } else {
      // SDK unavailable
    }
  }, [])

  const signOut = useCallback(() => {
    const g = (window as any).google
    if (g?.accounts) g.accounts.id.disableAutoSelect()
    setUser(null)
    sessionStorage.removeItem(SESSION_KEY)
  }, [])

  const renderGoogleButton = useCallback((containerId: string) => {
    const g = (window as any).google
    if (g?.accounts) {
      const container = document.getElementById(containerId)
      if (container) {
        g.accounts.id.renderButton(container, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'signin_with',
          logo_alignment: 'left',
          width: 300,
        })
      }
    }
  }, [])

  return (
    <AuthContext.Provider value={{ isLoggedIn, isAdmin, user, signInWithGoogle, signOut, renderGoogleButton }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
