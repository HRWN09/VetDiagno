import { useCallback, useEffect, useMemo, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { motion } from 'framer-motion'

import ParticleCanvas from '@/components/ParticleCanvas'
import SpatialDock from '@/components/SpatialDock'
import ToastContainer from '@/components/ToastContainer'
import HomePage from '@/pages/HomePage'
import DiagnosisPage from '@/pages/DiagnosisPage'
import HistoryPage from '@/pages/HistoryPage'
import AboutPage from '@/pages/AboutPage'
import LoginPage from '@/pages/LoginPage'
import AdminPage from '@/pages/AdminPage' // admin dashboard
import { AuthProvider, useAuth } from '@/hooks/useAuth'
import { useNavigation } from '@/hooks/useNavigation'
import { useToast } from '@/hooks/useToast'
import { checkHealth } from '@/lib/api'
import type { PageId } from '@/lib/constants'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2, // Retry failed requests twice
      staleTime: 30000, // Increased from 10s to 30s (data stays fresh for 30s)
      gcTime: 60000, // Cache data for 60s when unused (was cacheTime)
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
  },
})

function AppContent() {
  const { activePage, navigateTo } = useNavigation('home')
  const { isLoggedIn, isAdmin } = useAuth()
  const { toasts, showToast } = useToast()
  const [visitedPages, setVisitedPages] = useState<PageId[]>(['home'])

  useEffect(() => {
    setVisitedPages((prev) => (prev.includes(activePage) ? prev : [...prev, activePage]))
  }, [activePage])

  // Health check on mount
  useEffect(() => {
    let isMounted = true

    const performHealthCheck = async () => {
      try {
        const health = await checkHealth()
        if (isMounted) {
          if (!health.model_loaded || !health.database_connected) {
            showToast(
              `Backend issue detected. Model: ${health.model_loaded ? '✓' : '✗'}, DB: ${health.database_connected ? '✓' : '✗'}`,
              false
            )
          }
        }
      } catch (error) {
        if (isMounted) {
          showToast('Backend server not available. Some features may not work.', false)
        }
      }
    }

    performHealthCheck()

    return () => {
      isMounted = false
    }
  }, [showToast])

  // Login guard for diagnosis
  const handleNavigate = useCallback(
    (pageId: PageId) => {
      if (pageId === 'diagnosis' && !isLoggedIn) {
        showToast('Please log in to access Diagnosis.', false)
        navigateTo('login')
        return
      }
      if (pageId === 'admin' && !isAdmin) {
        showToast('Admin access required.', false)
        return
      }
      if (pageId === 'history' && !isAdmin) {
        showToast('History is only available to administrators.', false)
        return
      }
      navigateTo(pageId)
    },
    [isLoggedIn, isAdmin, navigateTo, showToast]
  )

  const handleSaveAndView = useCallback(() => {
    if (isAdmin) {
      navigateTo('history')
    } else {
      navigateTo('home')
    }
  }, [navigateTo, isAdmin])

  const renderPage = useCallback(
    (pageId: PageId) => {
      if (pageId === 'home') {
        return (
          <HomePage
            onStartDiagnosis={() => handleNavigate('diagnosis')}
            onViewHistory={() => handleNavigate('history')}
          />
        )
      }
      if (pageId === 'diagnosis') {
        return <DiagnosisPage onSaveAndView={handleSaveAndView} showToast={showToast} />
      }
      if (pageId === 'history') {
        return <HistoryPage />
      }
      if (pageId === 'about') {
        return <AboutPage />
      }
      if (pageId === 'login') {
        return <LoginPage onStartDiagnosis={() => handleNavigate('diagnosis')} showToast={showToast} />
      }
      if (pageId === 'admin') {
        return <AdminPage onBack={() => handleNavigate('home')} />
      }
      return null
    },
    [handleNavigate, handleSaveAndView, showToast]
  )

  const pageLayers = useMemo(
    () => {
      const orderedPages = [
        ...visitedPages.filter((pageId) => pageId !== activePage),
        activePage,
      ]

      return orderedPages.map((pageId) => {
        const isActive = pageId === activePage
        return (
          <motion.section
            key={pageId}
            initial={false}
            animate={{ opacity: isActive ? 1 : 0, scale: 1 }}
            transition={{ 
              duration: isActive ? 0.22 : 0, 
              ease: [0.16, 1, 0.3, 1] 
            }}
            className={`page-layer ${isActive ? 'active' : ''}`}
            style={{
              pointerEvents: isActive ? 'auto' : 'none',
              visibility: isActive ? 'visible' : 'hidden',
              zIndex: isActive ? 3 : 1,
            }}
            aria-hidden={!isActive}
          >
            {renderPage(pageId)}
          </motion.section>
        )
      })
    },
    [visitedPages, activePage, renderPage]
  )

  return (
    <>
      {/* Ambient Background */}
      <div className="spatial-background">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <ParticleCanvas visible={activePage === 'home'} />
        <div className="noise-overlay" />
      </div>

      {/* Main Viewport */}
      <main className="spatial-viewport">
        <SpatialDock activePage={activePage} onNavigate={handleNavigate} isLoggedIn={isLoggedIn} isAdmin={isAdmin} />

        <div className="content-layers">
          {pageLayers}
        </div>
      </main>

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} />
    </>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </QueryClientProvider>
  )
}
