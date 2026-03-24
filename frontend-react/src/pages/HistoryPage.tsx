import { useQuery } from '@tanstack/react-query'
import { fetchHistory, fetchStats } from '@/lib/api'

const ANIMAL_EMOJI: Record<string, string> = {
  Dog: '🐕', Cat: '🐈', Cow: '🐄', Horse: '🐎',
  Sheep: '🐑', Goat: '🐐', Pig: '🐖', Rabbit: '🐇',
  Chicken: '🐓', Duck: '🦆',
}

function getConfidenceStyle(conf: number): { bg: string; color: string } {
  if (conf >= 80) return { bg: 'rgba(163,230,53,0.15)',  color: '#a3e635' }
  if (conf >= 55) return { bg: 'rgba(251,191,36,0.15)',  color: '#fbbf24' }
  return             { bg: 'rgba(248,113,113,0.15)', color: '#f87171' }
}

function SkeletonRow() {
  return (
    <tr>
      {[120, 80, 90, 40, 180, 60].map((w, i) => (
        <td key={i}>
          <div className="skeleton h-4 rounded" style={{ width: w }} />
        </td>
      ))}
    </tr>
  )
}

export default function HistoryPage() {
  const { data: history, isLoading, isError } = useQuery({
    queryKey: ['history'],
    queryFn: () => fetchHistory(50),
    refetchInterval: 30000,
  })

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
  })

  return (
    <div className="glass-panel h-full flex flex-col max-h-[80vh]">
      {/* Header */}
      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="text-2xl font-semibold">Patient History</h2>
          <p className="text-white/40 text-sm mt-0.5">Recent diagnoses</p>
        </div>
        <div className="flex gap-6">
          <div className="text-center">
            <div className="text-xl font-bold bg-gradient-to-br from-white to-gray-400 bg-clip-text text-transparent">
              {isLoading ? <span className="skeleton h-6 w-12 block rounded" /> : (stats?.total_predictions ?? 0)}
            </div>
            <div className="text-[0.7rem] text-white/50 uppercase tracking-wider mt-0.5">Total</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold bg-gradient-to-br from-white to-gray-400 bg-clip-text text-transparent">
              {isLoading ? <span className="skeleton h-6 w-12 block rounded" /> : `${stats?.average_confidence ?? 0}%`}
            </div>
            <div className="text-[0.7rem] text-white/50 uppercase tracking-wider mt-0.5">Avg Conf.</div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto mt-3">
        <table className="glass-table">
          <thead>
            <tr>
              <th>Date &amp; Time</th>
              <th>Animal</th>
              <th>Breed</th>
              <th>Age</th>
              <th>Diagnosis</th>
              <th>Confidence</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && Array.from({ length: 6 }, (_, i) => <SkeletonRow key={i} />)}

            {isError && (
              <tr>
                <td colSpan={6} className="text-center py-8">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-2xl">⚠️</span>
                    <span className="text-white/50 text-sm">Failed to load history. Is the server running?</span>
                  </div>
                </td>
              </tr>
            )}

            {!isLoading && !isError && history?.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-10">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-3xl">🐾</span>
                    <span className="text-white/50 text-sm">No diagnoses yet — start your first one!</span>
                  </div>
                </td>
              </tr>
            )}

            {history?.map((record, i) => {
              const date  = new Date(record.timestamp)
              const emoji = ANIMAL_EMOJI[record.animal_type] ?? '🐾'
              const { bg, color } = getConfidenceStyle(record.confidence)
              return (
                <tr key={i}>
                  <td className="text-white/60 text-sm whitespace-nowrap">
                    {date.toLocaleDateString()}{' '}
                    <span className="text-white/30">{date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </td>
                  <td>
                    <span className="inline-flex items-center gap-1.5">
                      <span>{emoji}</span>
                      <span>{record.animal_type}</span>
                    </span>
                  </td>
                  <td className="text-white/60">{record.breed || '—'}</td>
                  <td className="text-white/60">{record.age}y</td>
                  <td className="text-accent-cyan font-medium">{record.predicted_disease}</td>
                  <td>
                    <span
                      className="tag-pill text-xs font-semibold"
                      style={{ background: bg, color }}
                    >
                      {record.confidence}%
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
