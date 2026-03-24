import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Activity, ShieldCheck, Zap, Clock } from 'lucide-react'
import { fetchStats } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'

interface Props {
  onStartDiagnosis: () => void
  onViewHistory: () => void
}

const TILE_VARIANTS = {
  hidden:  { opacity: 0, y: 20 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.04, duration: 0.22, ease: [0.16, 1, 0.3, 1] } }),
}

export default function HomePage({ onStartDiagnosis, onViewHistory }: Props) {
  const { isAdmin } = useAuth()
  const { data: stats, isLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
    refetchInterval: 30000,
  })

  const statTiles = [
    {
      value: isLoading ? '…' : (stats?.total_predictions ?? 0).toString(),
      label: 'Predictions Made',
      icon: Activity,
      color: 'var(--accent-cyan)',
    },
    {
      value: isLoading ? '…' : `${stats?.average_confidence ?? 0}%`,
      label: 'Avg Confidence',
      icon: ShieldCheck,
      color: 'var(--accent-lime)',
    },
    {
      value: '28',
      label: 'Disease Classes',
      icon: Zap,
      color: 'var(--accent-purple)',
    },
    {
      value: '24/7',
      label: 'Availability',
      icon: Clock,
      color: '#fbbf24',
    },
  ]

  return (
    <>
      {/* Hero */}
      <motion.div
        className="text-center mb-10 max-w-[700px]"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/5 rounded-[20px] text-sm text-accent-lime mb-5 border border-[rgba(163,230,53,0.2)]">
          <span className="w-1.5 h-1.5 bg-accent-lime rounded-full shadow-[0_0_10px_var(--accent-lime)] animate-pulse-dot" />
          AI-Powered · 10 Animal Species · 28 Diseases
        </div>

        <h1 className="text-[4rem] max-md:text-[2.5rem] font-extrabold tracking-[-2px] mb-4 leading-[1.1]">
          VetDiagno{' '}
          <span className="bg-gradient-to-br from-accent-cyan to-accent-purple bg-clip-text text-transparent">
            Spatial
          </span>
        </h1>

        <p className="text-xl text-white/55 mb-8 font-light leading-relaxed">
          Next-generation animal disease prediction using ensemble machine learning.
          <br />
          Fast, accurate, and accessible anywhere.
        </p>

        <div className="flex justify-center gap-4 flex-wrap">
          <button className="glass-btn primary" onClick={onStartDiagnosis}>
            <Activity className="w-5 h-5" /> Start Diagnosis
          </button>
          {isAdmin && (
            <button className="glass-btn" onClick={onViewHistory}>
              View History
            </button>
          )}
        </div>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-4 max-md:grid-cols-2 gap-4 w-full max-w-[700px]">
        {statTiles.map((tile, i) => {
          const Icon = tile.icon
          return (
            <motion.div
              key={tile.label}
              className="glass-tile"
              custom={i}
              variants={TILE_VARIANTS}
              initial="hidden"
              animate="visible"
            >
              <Icon className="w-5 h-5 mb-3 mx-auto" style={{ color: tile.color }} />
              <span
                className="text-[1.7rem] font-bold block leading-none animate-count-up"
                style={{ color: tile.color }}
              >
                {tile.value}
              </span>
              <span className="text-[0.68rem] text-white/50 uppercase tracking-wider mt-1.5 block">
                {tile.label}
              </span>
            </motion.div>
          )
        })}
      </div>
    </>
  )
}
