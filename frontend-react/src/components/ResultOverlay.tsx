import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, RefreshCw, Save, AlertTriangle, Clock, ShieldCheck, Sparkles, Send, MessageCircle, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { PredictionResult } from '@/lib/constants'
import { getExplanation, sendChatMessage, type DiagnosisExplanation, type ChatMessage } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'

// ── Severity classification ──────────────────────────────────────────────────
type Severity = 'high' | 'medium' | 'low'

const HIGH_SEVERITY = new Set([
  'Canine Parvovirus', 'Canine Distemper', 'Foot and Mouth Disease',
  'Equine Systemic Disease', 'Bovine Systemic', 'Feline Viral Disease',
  'Swine Disease', 'Rabbit Disease', 'Parasitic Disease',
  'Bacterial Infection', 'Tuberculosis', 'Respiratory Syncytial Virus',
])

const MEDIUM_SEVERITY = new Set([
  'Bovine Respiratory', 'Equine Respiratory Disease', 'Respiratory Infection',
  'Gastrointestinal Disease', 'Ovine Disease', 'Caprine Disease',
  'Bovine Mastitis', 'Equine Musculoskeletal', 'Pneumonia',
  'Tick-Borne Disease', 'Organ Disease',
])

function getSeverity(disease: string): Severity {
  if (HIGH_SEVERITY.has(disease))   return 'high'
  if (MEDIUM_SEVERITY.has(disease)) return 'medium'
  return 'low'
}

type SeverityMeta = {
  label: string
  icon: typeof AlertTriangle
  urgencyTitle: string
  urgencyDesc: string
  ringColor: string
}

const SEVERITY_META: Record<Severity, SeverityMeta> = {
  high: {
    label: 'High Severity',
    icon: AlertTriangle,
    urgencyTitle: 'Consult a veterinarian immediately',
    urgencyDesc: 'This condition can deteriorate rapidly. Seek professional care as soon as possible.',
    ringColor: '#f87171',
  },
  medium: {
    label: 'Moderate Severity',
    icon: Clock,
    urgencyTitle: 'Schedule a vet visit within 24–48 h',
    urgencyDesc: 'Monitor closely for any change and get a professional evaluation soon.',
    ringColor: '#fbbf24',
  },
  low: {
    label: 'Lower Severity',
    icon: ShieldCheck,
    urgencyTitle: 'Monitor & consult if symptoms worsen',
    urgencyDesc: 'Condition appears mild. Keep a close eye and book a checkup if no improvement.',
    ringColor: '#a3e635',
  },
}

// ── Circular confidence ring ─────────────────────────────────────────────────
const RADIUS = 44
const CIRC   = 2 * Math.PI * RADIUS

function ConfidenceRing({ value, color }: { value: number; color: string }) {
  const [animated, setAnimated] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => setAnimated(value), 80)
    return () => clearTimeout(t)
  }, [value])

  const offset = CIRC - (animated / 100) * CIRC

  return (
    <div className="conf-ring relative w-28 h-28 flex items-center justify-center shrink-0">
      <svg width="112" height="112" viewBox="0 0 112 112">
        <circle className="conf-ring-track" cx="56" cy="56" r={RADIUS} strokeWidth="8" />
        <circle
          className="conf-ring-fill"
          cx="56" cy="56" r={RADIUS}
          strokeWidth="8"
          stroke={color}
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold leading-none" style={{ color }}>{value}%</span>
        <span className="text-[10px] text-white/50 mt-1">confidence</span>
      </div>
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────
interface Props {
  visible: boolean
  prediction: PredictionResult | null
  animalType: string
  symptoms: string
  onReset: () => void
  onSaveAndView: () => void
}

export default function ResultOverlay({ visible, prediction, animalType, symptoms, onReset, onSaveAndView }: Props) {
  const { isAdmin } = useAuth()
  if (!prediction) return null

  const severity    = getSeverity(prediction.predicted_disease)
  const meta        = SEVERITY_META[severity]
  const UrgencyIcon = meta.icon

  const [explanation, setExplanation] = useState<DiagnosisExplanation | null>(null)
  const [loadingExpl, setLoadingExpl] = useState(false)
  const [explFailed, setExplFailed]   = useState(false)

  // ── Chat state ──
  const [chatOpen, setChatOpen]         = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput]       = useState('')
  const [chatLoading, setChatLoading]   = useState(false)
  const chatEndRef                      = useRef<HTMLDivElement>(null)

  const fetchExplanation = () => {
    if (!prediction) return
    setExplanation(null)
    setExplFailed(false)
    setLoadingExpl(true)
    getExplanation(
      prediction.predicted_disease,
      prediction.confidence,
      animalType || 'Animal',
      symptoms || 'Not specified'
    )
      .then(setExplanation)
      .catch(() => setExplFailed(true))
      .finally(() => setLoadingExpl(false))
  }

  // Fetch AI explanation whenever a new prediction appears
  useEffect(() => {
    if (!visible || !prediction) return
    setChatMessages([])
    setChatOpen(false)
    fetchExplanation()
  }, [visible, prediction])

  // Scroll chat to bottom on new messages
  useEffect(() => {
    if (chatOpen) chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, chatOpen])

  const handleSendChat = async () => {
    const msg = chatInput.trim()
    if (!msg || chatLoading) return
    const newHistory: ChatMessage[] = [...chatMessages, { role: 'user', text: msg }]
    setChatMessages(newHistory)
    setChatInput('')
    setChatLoading(true)
    try {
      const reply = await sendChatMessage(
        msg,
        {
          disease: prediction.predicted_disease,
          animal_type: animalType || 'Animal',
          confidence: prediction.confidence,
          symptoms: symptoms || 'Not specified',
        },
        chatMessages
      )
      setChatMessages([...newHistory, { role: 'assistant', text: reply }])
    } catch {
      setChatMessages([...newHistory, { role: 'assistant', text: 'Sorry, I could not reach the AI right now. Please try again.' }])
    } finally {
      setChatLoading(false)
    }
  }

  return createPortal(
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-[12px] flex justify-center items-start z-[200] overflow-y-auto py-10 px-4"
        >
          <motion.div
            initial={{ scale: 0.93, opacity: 0, y: 24 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.93, opacity: 0, y: 24 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            className="w-full max-w-lg rounded-[28px] border border-white/15 flex flex-col overflow-hidden"
            style={{ background: 'rgba(10,10,26,0.96)', backdropFilter: 'blur(40px)' }}
          >
            {/* ── Header ── */}
            <div className="flex flex-col items-center gap-3 text-center px-8 pt-8 pb-6">
              <div className="relative w-14 h-14 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-accent-lime animate-ripple opacity-60" />
                <CheckCircle className="w-10 h-10 text-accent-lime z-[2]" />
              </div>
              <span className="text-white/40 text-[11px] font-medium tracking-widest uppercase">
                Diagnosis Complete
              </span>
              <h1 className="text-2xl font-bold text-white leading-snug">
                {prediction.predicted_disease}
              </h1>
              <span className={`severity-badge severity-${severity}`}>
                {meta.label}
              </span>
            </div>

            <div className="border-t border-white/[0.08]" />

            {/* ── Confidence + Alternatives ── */}
            <div className="px-8 py-6 flex flex-col gap-4">
              <p className="text-[11px] font-semibold tracking-widest uppercase text-white/35">
                Prediction Confidence
              </p>
              <div className="flex items-center gap-5">
                <ConfidenceRing value={prediction.confidence} color={meta.ringColor} />
                <div className="flex-1 flex flex-col gap-3 min-w-0">
                  {prediction.top_predictions.map((pred, i) => {
                    const isMain = i === 0
                    return (
                      <div key={i} className="flex flex-col gap-1">
                        <div className="flex justify-between items-center gap-2">
                          <span
                            className={`text-xs truncate leading-none ${isMain ? 'text-white font-semibold' : 'text-white/45'}`}
                            title={pred.disease}
                          >
                            {i + 1}. {pred.disease}
                          </span>
                          <span className={`text-xs tabular-nums shrink-0 font-medium ${isMain ? 'text-white' : 'text-white/35'}`}>
                            {pred.probability}%
                          </span>
                        </div>
                        <div className="alt-bar-track">
                          <motion.div
                            className="alt-bar-fill"
                            initial={{ width: 0 }}
                            animate={{ width: `${pred.probability}%` }}
                            transition={{ duration: 0.22, delay: i * 0.04, ease: 'easeOut' }}
                            style={isMain ? { background: meta.ringColor } : undefined}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08]" />

            {/* ── Urgency card ── */}
            <div className="px-8 py-6">
              <p className="text-[11px] font-semibold tracking-widest uppercase text-white/35 mb-3">
                Recommended Action
              </p>
              <div className={`urgency-card urgency-${severity}`}>
                <UrgencyIcon className="w-5 h-5 mt-0.5 shrink-0" style={{ color: meta.ringColor }} />
                <div>
                  <p className="text-sm font-semibold mb-1 leading-snug" style={{ color: meta.ringColor }}>
                    {meta.urgencyTitle}
                  </p>
                  <p className="text-xs text-white/50 leading-relaxed">{meta.urgencyDesc}</p>
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08]" />

            {/* ── AI Explanation (Gemini) ── */}
            <div className="px-8 py-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-accent-cyan" />
                  <p className="text-[11px] font-semibold tracking-widest uppercase text-white/35">
                    AI Explanation
                  </p>
                  <span className="text-[10px] text-white/25 ml-1">Gemini</span>
                </div>
                {explFailed && !loadingExpl && (
                  <button
                    onClick={fetchExplanation}
                    className="flex items-center gap-1 text-[10px] text-white/40 hover:text-accent-cyan transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" /> Retry
                  </button>
                )}
              </div>
              {loadingExpl ? (
                <div className="flex items-center gap-2 text-white/40 text-sm">
                  <div className="w-3.5 h-3.5 rounded-full border border-white/20 border-t-accent-cyan animate-spin" />
                  <span>Generating explanation…</span>
                </div>
              ) : explanation ? (
                <div className="flex flex-col gap-3">
                  <div>
                    <p className="text-[10px] font-semibold text-white/30 uppercase tracking-wider mb-1">Why this disease</p>
                    <p className="text-sm text-white/75 leading-relaxed">{explanation.why}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-white/30 uppercase tracking-wider mb-1">Next steps</p>
                    <p className="text-sm text-white/75 leading-relaxed">{explanation.nextSteps}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-white/30 uppercase tracking-wider mb-1">Watch for</p>
                    <p className="text-sm text-white/75 leading-relaxed">{explanation.watchFor}</p>
                  </div>
                </div>
              ) : explFailed ? (
                <p className="text-xs text-white/25 italic">
                  Could not load explanation. Check your GEMINI_API_KEY or try again.
                </p>
              ) : (
                <p className="text-xs text-white/25 italic">
                  Explanation unavailable — add GEMINI_API_KEY to backend/.env.local
                </p>
              )}
            </div>

            <div className="border-t border-white/[0.08]" />

            {/* ── Follow-up Chat (Gemini) ── */}
            <div className="px-8 py-5">
              <button
                type="button"
                onClick={() => setChatOpen(o => !o)}
                className="w-full flex items-center justify-between gap-2 text-left group"
              >
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-accent-cyan" />
                  <span className="text-[11px] font-semibold tracking-widest uppercase text-white/35 group-hover:text-white/55 transition-colors">
                    Ask a Follow-up Question
                  </span>
                </div>
                <span className="text-white/20 text-xs">{chatOpen ? '▲' : '▼'}</span>
              </button>

              <AnimatePresence>
                {chatOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 flex flex-col gap-2">
                      {/* Message history */}
                      {chatMessages.length > 0 && (
                        <div className="flex flex-col gap-2 max-h-52 overflow-y-auto pr-1">
                          {chatMessages.map((msg, i) => (
                            <div
                              key={i}
                              className={`text-xs leading-relaxed px-3 py-2 rounded-xl max-w-[90%] ${
                                msg.role === 'user'
                                  ? 'self-end bg-accent-cyan/15 text-white/80 text-right'
                                  : 'self-start bg-white/5 text-white/70'
                              }`}
                            >
                              {msg.text}
                            </div>
                          ))}
                          {chatLoading && (
                            <div className="self-start flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5">
                              <div className="w-2 h-2 rounded-full bg-accent-cyan/60 animate-bounce [animation-delay:0ms]" />
                              <div className="w-2 h-2 rounded-full bg-accent-cyan/60 animate-bounce [animation-delay:150ms]" />
                              <div className="w-2 h-2 rounded-full bg-accent-cyan/60 animate-bounce [animation-delay:300ms]" />
                            </div>
                          )}
                          <div ref={chatEndRef} />
                        </div>
                      )}
                      {chatMessages.length === 0 && (
                        <p className="text-[11px] text-white/30 italic mb-1">
                          Ask anything about {prediction.predicted_disease} or what to do next.
                        </p>
                      )}

                      {/* Input row */}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={chatInput}
                          onChange={e => setChatInput(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSendChat()}
                          placeholder="e.g. Is this contagious to other pets?"
                          disabled={chatLoading}
                          className="glass-input flex-1 text-sm py-2"
                        />
                        <button
                          type="button"
                          onClick={handleSendChat}
                          disabled={chatLoading || !chatInput.trim()}
                          className="glass-btn primary h-auto py-2 px-3"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="border-t border-white/[0.08]" />

            {/* ── Disclaimer + Actions ── */}
            <div className="px-8 py-6 flex flex-col gap-4">
              <p className="text-[11px] text-white/30 text-center leading-relaxed">
                ⚠️ AI-assisted result only. Always confirm with a qualified veterinarian before treatment.
              </p>
              <div className="flex gap-3">
                <button className="glass-btn flex-1 justify-center" onClick={onReset}>
                  <RefreshCw className="w-4 h-4" /> New Diagnosis
                </button>
                <button className="glass-btn primary flex-1 justify-center" onClick={onSaveAndView}>
                  <Save className="w-4 h-4" /> {isAdmin ? 'Save & View' : 'Done'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
