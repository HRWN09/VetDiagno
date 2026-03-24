import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  ShieldCheck, Activity, TrendingUp, Stethoscope, PawPrint,
  RefreshCw, Search, ChevronDown, ChevronUp,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { fetchAdminOverview } from '@/lib/api'

// ── Animal emoji + color map ─────────────────────────────────────────────────
const ANIMAL_META: Record<string, { emoji: string; color: string }> = {
  Dog:     { emoji: '🐶', color: '#22d3ee' },
  Cat:     { emoji: '🐱', color: '#c084fc' },
  Cow:     { emoji: '🐮', color: '#fbbf24' },
  Horse:   { emoji: '🐴', color: '#fb923c' },
  Sheep:   { emoji: '🐑', color: '#a3e635' },
  Goat:    { emoji: '🐐', color: '#f472b6' },
  Pig:     { emoji: '🐷', color: '#fb7185' },
  Rabbit:  { emoji: '🐰', color: '#38bdf8' },
  Chicken: { emoji: '🐔', color: '#facc15' },
  Duck:    { emoji: '🦆', color: '#2dd4bf' },
}

const CONF_COLORS = ['#f87171', '#fbbf24', '#a3e635', '#22d3ee', '#c084fc']

// ── Reusable animated horizontal bar ─────────────────────────────────────────
function HBar({ label, value, max, color, suffix }: {
  label: string; value: number; max: number; color: string; suffix?: string
}) {
  const pct = max > 0 ? (value / max) * 100 : 0
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-white/50 w-28 truncate text-right" title={label}>{label}</span>
      <div className="flex-1 h-5 rounded-full bg-white/5 overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
        />
      </div>
      <span className="text-xs text-white/60 tabular-nums w-10 text-right">{value}{suffix}</span>
    </div>
  )
}

// ── SVG mini area chart (daily trend) ────────────────────────────────────────
function TrendChart({ data }: { data: { date: string; count: number }[] }) {
  const W = 400, H = 120, PAD = 24
  const maxVal = Math.max(...data.map(d => d.count), 1)

  const points = data.map((d, i) => ({
    x: PAD + (i / (data.length - 1)) * (W - PAD * 2),
    y: PAD + (1 - d.count / maxVal) * (H - PAD * 2),
  }))

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  const areaPath = `${linePath} L${points[points.length - 1].x},${H - PAD} L${points[0].x},${H - PAD} Z`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map(f => {
        const y = PAD + f * (H - PAD * 2)
        return <line key={f} x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="rgba(255,255,255,0.06)" />
      })}
      {/* area */}
      <motion.path
        d={areaPath}
        fill="url(#trendFill)"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
          transition={{ duration: 0.22 }}
      />
      {/* line */}
      <motion.path
        d={linePath}
        fill="none"
        stroke="#22d3ee"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
      />
      {/* dots */}
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3" fill="#22d3ee" opacity={0.8}>
          <title>{data[i].date}: {data[i].count}</title>
        </circle>
      ))}
      {/* x-axis labels — show every other day */}
      {data.map((d, i) => i % 2 === 0 ? (
        <text key={i} x={points[i].x} y={H - 4} textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.3)">
          {d.date.slice(5)}
        </text>
      ) : null)}
    </svg>
  )
}

// ── Vertical bar chart (confidence distribution) ─────────────────────────────
function ConfBuckets({ data }: { data: { label: string; count: number }[] }) {
  const maxVal = Math.max(...data.map(d => d.count), 1)
  return (
    <div className="flex items-end justify-around gap-2 h-28">
      {data.map((d, i) => {
        const pct = (d.count / maxVal) * 100
        return (
          <div key={i} className="flex flex-col items-center gap-1 flex-1">
            <span className="text-[10px] text-white/40 tabular-nums">{d.count}</span>
            <motion.div
              className="w-full rounded-t-md min-h-[4px]"
              style={{ background: CONF_COLORS[i % CONF_COLORS.length] }}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(pct, 4)}%` }}
                transition={{ duration: 0.22, delay: i * 0.03 }}
            />
            <span className="text-[9px] text-white/30 whitespace-nowrap">{d.label}</span>
          </div>
        )
      })}
    </div>
  )
}

// ── Donut chart (animal distribution) ────────────────────────────────────────
function AnimalDonut({ data }: { data: { name: string; count: number }[] }) {
  const total = data.reduce((s, d) => s + d.count, 0)
  if (total === 0) return <p className="text-white/30 text-sm text-center">No data</p>

  const R = 50, CX = 65, CY = 65, CIRC = 2 * Math.PI * R
  let offset = 0

  return (
    <div className="flex items-center gap-6">
      <svg width="130" height="130" viewBox="0 0 130 130" className="shrink-0">
        {data.map((d, i) => {
          const pct = d.count / total
          const dash = pct * CIRC
          const gap = CIRC - dash
          const cur = offset
          offset += dash
          const meta = ANIMAL_META[d.name]
          return (
            <motion.circle
              key={i}
              cx={CX} cy={CY} r={R}
              fill="none"
              stroke={meta?.color || '#666'}
              strokeWidth="16"
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-cur}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.08 }}
            >
              <title>{d.name}: {d.count} ({(pct * 100).toFixed(1)}%)</title>
            </motion.circle>
          )
        })}
        <text x={CX} y={CY - 4} textAnchor="middle" fontSize="16" fontWeight="bold" fill="white">{total}</text>
        <text x={CX} y={CY + 10} textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.4)">total</text>
      </svg>
      <div className="flex flex-col gap-1.5">
        {data.slice(0, 6).map((d, i) => {
          const meta = ANIMAL_META[d.name]
          return (
            <div key={i} className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: meta?.color || '#666' }} />
              <span className="text-xs text-white/60">{meta?.emoji || ''} {d.name}</span>
              <span className="text-xs text-white/30 tabular-nums ml-auto">{d.count}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Main AdminPage ───────────────────────────────────────────────────────────
interface Props { onBack: () => void }

export default function AdminPage({ onBack }: Props) {
  const { user } = useAuth()
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => fetchAdminOverview(user?.token || ''),
    enabled: !!user?.token,
    staleTime: 60_000,
  })

  // ── Table state ──
  const [search, setSearch]           = useState('')
  const [animalFilter, setAnimalFilter] = useState('')
  const [sortField, setSortField]     = useState<'confidence' | 'timestamp'>('timestamp')
  const [sortAsc, setSortAsc]         = useState(false)
  const [visibleRows, setVisibleRows] = useState(30)

  const filteredRows = useMemo(() => {
    if (!data?.recent_predictions) return []
    let rows = data.recent_predictions
    if (search) {
      const q = search.toLowerCase()
      rows = rows.filter(r =>
        r.predicted_disease.toLowerCase().includes(q) ||
        r.breed.toLowerCase().includes(q) ||
        r.symptoms?.toLowerCase().includes(q)
      )
    }
    if (animalFilter) rows = rows.filter(r => r.animal_type === animalFilter)
    rows = [...rows].sort((a, b) => {
      const va = sortField === 'confidence' ? a.confidence : new Date(a.timestamp).getTime()
      const vb = sortField === 'confidence' ? b.confidence : new Date(b.timestamp).getTime()
      return sortAsc ? va - vb : vb - va
    })
    return rows
  }, [data, search, animalFilter, sortField, sortAsc])

  const handleSort = (field: 'confidence' | 'timestamp') => {
    if (sortField === field) setSortAsc(a => !a)
    else { setSortField(field); setSortAsc(false) }
  }

  const SortIcon = sortAsc ? ChevronUp : ChevronDown

  // ── Loading skeleton ──
  if (isLoading || !data) {
    return (
      <div className="glass-panel-scroll !max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <ShieldCheck className="w-7 h-7 text-accent-cyan" />
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="glass-tile h-24"><div className="skeleton h-6 w-20 mx-auto mt-3" /><div className="skeleton h-4 w-14 mx-auto mt-2" /></div>
          ))}
        </div>
        <div className="skeleton h-64 w-full rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="glass-panel-scroll !max-w-5xl mx-auto">
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-accent-cyan" />
          <div>
            <h1 className="text-2xl font-bold text-white leading-none">Admin Dashboard</h1>
            <p className="text-xs text-white/30 mt-1">{user?.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} disabled={isFetching} className="glass-btn text-xs">
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button onClick={onBack} className="glass-btn text-xs">
            Back
          </button>
        </div>
      </div>

      {/* ── KPI Tiles ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Predictions', value: data.total_predictions, icon: Activity, color: '#22d3ee' },
          { label: "Today's", value: data.today_predictions, icon: TrendingUp, color: '#a3e635' },
          { label: 'Avg Confidence', value: `${data.average_confidence}%`, icon: Stethoscope, color: '#fbbf24' },
          { label: 'Active Diseases', value: data.unique_diseases, icon: PawPrint, color: '#c084fc' },
        ].map((kpi, i) => (
          <motion.div
            key={i}
            className="glass-tile flex flex-col items-center justify-center gap-1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <kpi.icon className="w-5 h-5 mb-1" style={{ color: kpi.color }} />
            <span className="text-xl font-bold text-white">{kpi.value}</span>
            <span className="text-[10px] text-white/40 uppercase tracking-wider">{kpi.label}</span>
          </motion.div>
        ))}
      </div>

      {/* ── Charts: Row 1 ── */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Animal Distribution — Donut */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-[11px] font-semibold tracking-widest uppercase text-white/35 mb-4">
            Animal Distribution
          </p>
          <AnimalDonut data={data.animal_distribution} />
        </div>
        {/* Top Diseases — HBar */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-[11px] font-semibold tracking-widest uppercase text-white/35 mb-4">
            Top Diseases
          </p>
          <div className="flex flex-col gap-2">
            {data.disease_distribution.slice(0, 8).map((d, i) => (
              <HBar
                key={i}
                label={d.name}
                value={d.count}
                max={data.disease_distribution[0]?.count || 1}
                color={CONF_COLORS[i % CONF_COLORS.length]}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── Charts: Row 2 ── */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Daily Trend — Area chart */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-[11px] font-semibold tracking-widest uppercase text-white/35 mb-3">
            Daily Trend (14 days)
          </p>
          <TrendChart data={data.daily_trend} />
        </div>
        {/* Confidence Distribution — Vertical bars */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-[11px] font-semibold tracking-widest uppercase text-white/35 mb-3">
            Confidence Distribution
          </p>
          <ConfBuckets data={data.confidence_buckets} />
        </div>
      </div>

      {/* ── Recent Predictions Table ── */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <p className="text-[11px] font-semibold tracking-widest uppercase text-white/35">
            Recent Predictions ({filteredRows.length})
          </p>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30" />
              <input
                type="text"
                placeholder="Search disease / breed..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="glass-input text-xs py-1.5 pl-8 pr-3 w-48"
              />
            </div>
            <select
              value={animalFilter}
              onChange={e => setAnimalFilter(e.target.value)}
              className="glass-input text-xs py-1.5 px-3"
            >
              <option value="">All Animals</option>
              {data.animal_distribution.map(a => (
                <option key={a.name} value={a.name}>{ANIMAL_META[a.name]?.emoji || ''} {a.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="glass-table w-full text-xs">
            <thead>
              <tr className="text-white/40">
                <th className="text-left py-2 px-2">#</th>
                <th className="text-left py-2 px-2">Animal</th>
                <th className="text-left py-2 px-2">Breed</th>
                <th className="text-left py-2 px-2">Disease</th>
                <th className="py-2 px-2 cursor-pointer select-none text-right" onClick={() => handleSort('confidence')}>
                  <span className="inline-flex items-center gap-1">
                    Conf. {sortField === 'confidence' && <SortIcon className="w-3 h-3" />}
                  </span>
                </th>
                <th className="py-2 px-2 cursor-pointer select-none text-right" onClick={() => handleSort('timestamp')}>
                  <span className="inline-flex items-center gap-1">
                    Date {sortField === 'timestamp' && <SortIcon className="w-3 h-3" />}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.slice(0, visibleRows).map((row, i) => {
                const meta = ANIMAL_META[row.animal_type]
                const confColor = row.confidence >= 80 ? '#a3e635' : row.confidence >= 55 ? '#fbbf24' : '#f87171'
                return (
                  <tr key={row.id} className="border-t border-white/[0.05] hover:bg-white/[0.03] transition-colors">
                    <td className="py-2 px-2 text-white/25">{i + 1}</td>
                    <td className="py-2 px-2">
                      <span className="inline-flex items-center gap-1.5">
                        <span>{meta?.emoji || '🐾'}</span>
                        <span className="text-white/60">{row.animal_type}</span>
                      </span>
                    </td>
                    <td className="py-2 px-2 text-white/50">{row.breed || '—'}</td>
                    <td className="py-2 px-2 text-white/80 font-medium">{row.predicted_disease}</td>
                    <td className="py-2 px-2 text-right tabular-nums font-medium" style={{ color: confColor }}>
                      {row.confidence}%
                    </td>
                    <td className="py-2 px-2 text-right text-white/35 whitespace-nowrap">
                      {new Date(row.timestamp).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                      <span className="ml-1 text-white/20">
                        {new Date(row.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {filteredRows.length > visibleRows && (
          <button
            onClick={() => setVisibleRows(v => v + 30)}
            className="glass-btn text-xs mx-auto mt-4 block"
          >
            Load more ({filteredRows.length - visibleRows} remaining)
          </button>
        )}
        {filteredRows.length === 0 && (
          <p className="text-center text-white/25 text-sm py-6">No predictions match your filters.</p>
        )}
      </div>
    </div>
  )
}
