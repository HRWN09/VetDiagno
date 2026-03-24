import axios from 'axios'
import type { PredictionPayload, PredictionResult, HistoryRecord, StatsData } from './constants'

export interface ExtractedSymptoms {
  symptom1: string
  symptom2: string
  symptom3: string
  symptom4: string
  duration: string
  appetiteLoss: boolean
  vomiting: boolean
  diarrhea: boolean
  coughing: boolean
  laboredBreathing: boolean
  lameness: boolean
  skinLesions: boolean
  nasalDischarge: boolean
  eyeDischarge: boolean
}

export interface DiagnosisExplanation {
  why: string
  nextSteps: string
  watchFor: string
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
}

export interface ChatContext {
  disease: string
  animal_type: string
  confidence: number
  symptoms: string
}

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE_URL || '') + '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

// Retry logic with exponential backoff
async function retryWithBackoff(
  fn: () => Promise<any>,
  maxRetries = 3,
  initialDelayMs = 1000
): Promise<any> {
  let lastError: any

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn()
    } catch (error: any) {
      lastError = error

      // Don't retry on 4xx errors (client errors)
      if (error.response?.status && error.response.status >= 400 && error.response.status < 500) {
        throw error
      }

      // Wait before retry with exponential backoff
      if (i < maxRetries - 1) {
        const delayMs = initialDelayMs * Math.pow(2, i)
        await new Promise(resolve => setTimeout(resolve, delayMs))
      }
    }
  }

  throw lastError
}

// Improved error handling
function handleApiError(error: any): string {
  if (error.response) {
    // Server responded with error status
    return error.response.data?.error || `Server error: ${error.response.status}`
  } else if (error.request) {
    // Request made but no response
    return 'No response from server. Check your connection.'
  } else if (error.code === 'ECONNABORTED') {
    return 'Request timeout. Server may be unresponsive.'
  } else {
    return error.message || 'Network error occurred'
  }
}

export async function predict(payload: PredictionPayload): Promise<PredictionResult> {
  const { data } = await retryWithBackoff(() =>
    api.post<{ success: boolean; prediction: PredictionResult; error?: string }>('/predict', payload)
  ).catch((error) => {
    throw new Error(handleApiError(error))
  })
  if (!data.success) throw new Error(data.error || 'Prediction failed')
  return data.prediction
}

export async function fetchStats(): Promise<StatsData> {
  const { data } = await retryWithBackoff(() =>
    api.get<{ success: boolean; stats: StatsData }>('/stats')
  ).catch((error) => {
    throw new Error(handleApiError(error))
  })
  if (!data.success) throw new Error('Failed to load stats')
  return data.stats
}

export async function fetchHistory(limit = 50): Promise<HistoryRecord[]> {
  const { data } = await retryWithBackoff(() =>
    api.get<{ success: boolean; history: HistoryRecord[] }>(`/history?limit=${limit}`)
  ).catch((error) => {
    throw new Error(handleApiError(error))
  })
  if (!data.success) throw new Error('Failed to load history')
  return data.history
}

export async function checkHealth(): Promise<{ model_loaded: boolean; database_connected: boolean; status: string }> {
  const { data } = await retryWithBackoff(() =>
    api.get('/health'), 2, 500  // Shorter timeout for health check
  ).catch((error) => {
    throw new Error(handleApiError(error))
  })
  return data
}

export async function extractSymptoms(text: string): Promise<ExtractedSymptoms> {
  const { data } = await api.post<{ success: boolean; extracted: ExtractedSymptoms; error?: string }>(
    '/extract-symptoms', { text }
  ).catch((error) => { throw new Error(handleApiError(error)) })
  if (!data.success) throw new Error(data.error || 'Extraction failed')
  return data.extracted
}

export async function getExplanation(
  disease: string,
  confidence: number,
  animal_type: string,
  symptoms: string
): Promise<DiagnosisExplanation> {
  const { data } = await api.post<{ success: boolean; explanation: DiagnosisExplanation; error?: string }>(
    '/explain', { disease, confidence, animal_type, symptoms }
  ).catch((error) => { throw new Error(handleApiError(error)) })
  if (!data.success) throw new Error(data.error || 'Explanation failed')
  return data.explanation
}

export async function sendChatMessage(
  message: string,
  context: ChatContext,
  history: ChatMessage[]
): Promise<string> {
  const { data } = await api.post<{ success: boolean; reply: string; error?: string }>(
    '/chat', { message, context, history }
  ).catch((error) => { throw new Error(handleApiError(error)) })
  if (!data.success) throw new Error(data.error || 'Chat failed')
  return data.reply
}

// ── Admin types & API ────────────────────────────────────────────────────────
export interface AdminOverview {
  total_predictions: number
  today_predictions: number
  average_confidence: number
  unique_diseases: number
  disease_distribution: { name: string; count: number }[]
  animal_distribution: { name: string; count: number }[]
  daily_trend: { date: string; count: number }[]
  confidence_buckets: { label: string; count: number }[]
  recent_predictions: {
    id: number
    animal_type: string
    breed: string
    age: number
    gender: string
    weight: number
    predicted_disease: string
    confidence: number
    symptoms: string
    timestamp: string
  }[]
}

export async function fetchAdminOverview(token: string): Promise<AdminOverview> {
  const { data } = await api.get<{ success: boolean; error?: string } & AdminOverview>(
    `/admin/overview`,
    { headers: { Authorization: `Bearer ${token}` } }
  ).catch((error) => { throw new Error(handleApiError(error)) })
  if (!data.success) throw new Error(data.error || 'Failed to load admin data')
  return data as AdminOverview
}
