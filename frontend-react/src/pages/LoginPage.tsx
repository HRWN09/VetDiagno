import { Stethoscope, LogOut } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useEffect } from 'react'

interface Props {
  onStartDiagnosis: () => void
  showToast: (msg: string, success?: boolean) => void
}

export default function LoginPage({ onStartDiagnosis, showToast }: Props) {
  const { isLoggedIn, user, signOut, renderGoogleButton } = useAuth()

  useEffect(() => {
    if (!isLoggedIn) {
      // Small delay to ensure the DOM element is attached
      setTimeout(() => {
        renderGoogleButton('g_id_signin')
      }, 100)
    }
  }, [isLoggedIn, renderGoogleButton])

  const handleLogout = () => {
    signOut()
    showToast('Signed out successfully', true)
  }

  return (
    <div className="glass-panel max-w-[420px] px-10 py-12 flex flex-col items-center gap-5">
      <div className="text-center mb-2">
        <div className="text-6xl mb-2.5">🐾</div>
        <h2 className="text-3xl font-semibold mb-2">Welcome to VetDiagno</h2>
        <p className="text-white/60">Sign in with Google to access your dashboard</p>
      </div>

      {!isLoggedIn ? (
        <div className="w-full flex flex-col items-center gap-5">
          {/* Google SDK renders here */}
          <div id="g_id_signin" />

          <p className="text-xs text-white/60 opacity-70">
            Secure authentication powered by Google
          </p>
        </div>
      ) : (
        <div className="text-center w-full">
          <img
            src={user?.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || '')}`}
            alt="Profile"
            className="w-20 h-20 rounded-full border-[3px] border-accent-cyan mx-auto mb-4"
          />
          <h3 className="text-lg font-semibold mb-1">{user?.name}</h3>
          <p className="text-white/60 text-sm mb-5">{user?.email}</p>
          <button className="glass-btn primary mb-2.5 w-full justify-center" onClick={onStartDiagnosis}>
            <Stethoscope className="w-4 h-4" /> Start Diagnosis
          </button>
          <button className="glass-btn w-full justify-center" onClick={handleLogout}>
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      )}

      <p className="text-sm text-white/60 mt-6 text-center">
        ⚠️ This is an AI-assisted tool. Always consult a veterinarian for proper diagnosis.
      </p>
    </div>
  )
}
