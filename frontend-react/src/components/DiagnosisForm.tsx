import { useCallback, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, Scan, Sparkles } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'

import CustomDropdown from './CustomDropdown'
import ResultOverlay from './ResultOverlay'
import { useMultiStep } from '@/hooks/useMultiStep'
import { predict, extractSymptoms } from '@/lib/api'
import {
  diagnosisSchema, type DiagnosisFormData, formToPayload,
  animalsData, breedsByAnimal, genderData,
  symptomsData, symptomsWithNone, durationData, clinicalSigns,
  type PredictionResult,
} from '@/lib/constants'
import { cn } from '@/lib/utils'

interface Props {
  onSaveAndView: () => void
  showToast: (msg: string, success?: boolean) => void
}

export default function DiagnosisForm({ onSaveAndView, showToast }: Props) {
  const { currentStep, totalSteps, next, back, goTo, reset: resetStep } = useMultiStep(4)
  const [result, setResult] = useState<PredictionResult | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [aiText, setAiText] = useState('')
  const [extracting, setExtracting] = useState(false)
  const [submittedAnimalType, setSubmittedAnimalType] = useState('')
  const [submittedSymptoms, setSubmittedSymptoms]     = useState('')
  const queryClient = useQueryClient()

  const {
    register, handleSubmit, watch, setValue, reset, formState: { errors },
  } = useForm<DiagnosisFormData>({
    resolver: zodResolver(diagnosisSchema),
    defaultValues: {
      animalType: '', breed: '', age: undefined as any, gender: '', weight: undefined as any,
      symptom1: '', symptom2: '', symptom3: '', symptom4: '',
      duration: '3 days',
      appetiteLoss: false, vomiting: false, diarrhea: false, coughing: false,
      laboredBreathing: false, lameness: false, skinLesions: false,
      nasalDischarge: false, eyeDischarge: false, dehydration: false,
      temperature: 38.5, heartRate: undefined as any,
    },
  })

  const animalType = watch('animalType')
  const breeds = useMemo(() => {
    const list = breedsByAnimal[animalType] || []
    return list.sort().map((b) => ({ id: b, label: b, icon: '🏷️' }))
  }, [animalType])

  const mutation = useMutation({
    mutationFn: (data: DiagnosisFormData) => predict(formToPayload(data)),
    onSuccess: (prediction) => {
      setResult(prediction)
      setShowResult(true)
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      queryClient.invalidateQueries({ queryKey: ['history'] })
    },
    onError: (err: Error) => {
      showToast(err.message || 'Failed to connect to server.', false)
    },
  })

  // Step validation before advancing
  const validateAndNext = useCallback(() => {
    if (currentStep === 1) {
      const a = watch('animalType'), g = watch('gender'), w = watch('weight')
      if (!a) { showToast('Please select an animal type.', false); return }
      if (!g) { showToast('Please select a gender.', false); return }
      if (!w || w <= 0) { showToast('Please enter a valid weight.', false); return }
    }
    if (currentStep === 2) {
      if (!watch('symptom1')) { showToast('Please select at least one symptom.', false); return }
    }
    next()
  }, [currentStep, next, watch, showToast])

  const onSubmit = handleSubmit((data) => {
    setSubmittedAnimalType(data.animalType)
    setSubmittedSymptoms(
      [data.symptom1, data.symptom2, data.symptom3, data.symptom4]
        .filter(Boolean).join(', ')
    )
    mutation.mutate(data)
  })

  const handleAutoFill = useCallback(async () => {
    if (!aiText.trim()) { showToast('Please describe the symptoms first.', false); return }
    setExtracting(true)
    try {
      const extracted = await extractSymptoms(aiText)
      if (extracted.symptom1) setValue('symptom1', extracted.symptom1)
      if (extracted.symptom2) setValue('symptom2', extracted.symptom2)
      if (extracted.symptom3) setValue('symptom3', extracted.symptom3)
      if (extracted.symptom4) setValue('symptom4', extracted.symptom4)
      if (extracted.duration) setValue('duration', extracted.duration)
      setValue('appetiteLoss', extracted.appetiteLoss ?? false)
      setValue('vomiting', extracted.vomiting ?? false)
      setValue('diarrhea', extracted.diarrhea ?? false)
      setValue('coughing', extracted.coughing ?? false)
      setValue('laboredBreathing', extracted.laboredBreathing ?? false)
      setValue('lameness', extracted.lameness ?? false)
      setValue('skinLesions', extracted.skinLesions ?? false)
      setValue('nasalDischarge', extracted.nasalDischarge ?? false)
      setValue('eyeDischarge', extracted.eyeDischarge ?? false)
      showToast('Symptoms auto-filled by AI!', true)
    } catch (err: any) {
      showToast(err.message || 'AI extraction failed. Fill manually.', false)
    } finally {
      setExtracting(false)
    }
  }, [aiText, setValue, showToast])

  const handleReset = useCallback(() => {
    setShowResult(false)
    setResult(null)
    reset()
    resetStep()
  }, [reset, resetStep])

  const handleSaveAndView = useCallback(() => {
    handleReset()
    onSaveAndView()
    showToast('Diagnosis saved successfully!', true)
  }, [handleReset, onSaveAndView, showToast])

  const STEP_LABELS = ['Animal Info', 'Symptoms', 'Clinical Signs', 'Vital Signs']

  return (
    <div className="glass-panel max-w-[800px]">
      {/* Header + Progress */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-semibold">New Diagnosis</h2>
          <p className="text-white/40 text-sm mt-0.5">
            Step {currentStep} of {totalSteps} — {STEP_LABELS[currentStep - 1]}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {Array.from({ length: totalSteps }, (_, i) => (
            <div key={i} className="flex items-center">
              {i > 0 && (
                <div
                  className="w-8 h-0.5 mx-1 transition-all duration-[200ms]"
                  style={{ background: i < currentStep ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.1)' }}
                />
              )}
              <div
                className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all duration-[200ms]',
                  i + 1 < currentStep
                    ? 'bg-accent-cyan text-black scale-[1.0]'
                    : i + 1 === currentStep
                    ? 'bg-white/10 border-2 border-accent-cyan text-accent-cyan shadow-[0_0_12px_rgba(34,211,238,0.4)] scale-[1.15]'
                    : 'bg-white/5 border border-white/15 text-white/30'
                )}
              >
                {i + 1 < currentStep ? '✓' : i + 1}
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={onSubmit}>
        {/* Step 1: Basic Info */}
        {currentStep === 1 && (
          <div className="animate-[fadeInUp_0.2s_ease]">
            <h3 className="mb-5 text-white/60">Basic Information</h3>
            <div className="grid grid-cols-2 gap-5 max-md:grid-cols-1">
              <div className="flex flex-col gap-2">
                <label className="text-sm text-white/60 ml-1">Animal Type *</label>
                <CustomDropdown
                  items={animalsData}
                  value={watch('animalType')}
                  onChange={(v) => { setValue('animalType', v); setValue('breed', '') }}
                  placeholder="Select Animal..."
                  placeholderIcon="🐾"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm text-white/60 ml-1">Breed</label>
                <CustomDropdown
                  items={breeds}
                  value={watch('breed') || ''}
                  onChange={(v) => setValue('breed', v)}
                  placeholder="Select Breed..."
                  placeholderIcon="🏷️"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm text-white/60 ml-1">Age (years) *</label>
                <input {...register('age')} type="number" placeholder="e.g., 3" min={0} max={30} step={0.5} className="glass-input" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm text-white/60 ml-1">Gender *</label>
                <CustomDropdown
                  items={genderData}
                  value={watch('gender')}
                  onChange={(v) => setValue('gender', v)}
                  placeholder="Select Gender..."
                  placeholderIcon="⚧"
                />
              </div>
              <div className="flex flex-col gap-2 col-span-2 max-md:col-span-1">
                <label className="text-sm text-white/60 ml-1">Weight (kg) *</label>
                <input {...register('weight')} type="number" placeholder="e.g., 25.5" min={0} max={1000} step={0.1} className="glass-input" />
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Symptoms */}
        {currentStep === 2 && (
          <div className="animate-[fadeInUp_0.2s_ease]">
            <h3 className="mb-5 text-white/60">Observed Symptoms</h3>

            {/* AI Natural Language Input */}
            <div className="mb-5 p-4 rounded-2xl border border-accent-cyan/20 bg-accent-cyan/5">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-accent-cyan" />
                <span className="text-sm font-medium text-accent-cyan">AI Auto-Fill</span>
                <span className="text-xs text-white/40 ml-1">Powered by Gemini</span>
              </div>
              <p className="text-xs text-white/50 mb-3">Describe symptoms in plain language and let AI fill the form.</p>
              <textarea
                value={aiText}
                onChange={(e) => setAiText(e.target.value)}
                placeholder="e.g. My dog has been vomiting for 2 days, very tired, not eating, and has a runny nose..."
                rows={3}
                className="w-full glass-input resize-none text-sm"
              />
              <button
                type="button"
                onClick={handleAutoFill}
                disabled={extracting}
                className="glass-btn primary mt-2 text-sm py-1.5 px-4 h-auto"
              >
                {extracting ? (
                  <><div className="btn-loader scale-75" /> Extracting...</>
                ) : (
                  <><Sparkles className="w-3.5 h-3.5" /> Auto-fill from description</>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-5 max-md:grid-cols-1">
              <div className="flex flex-col gap-2">
                <label className="text-sm text-white/60 ml-1">Primary Symptom *</label>
                <CustomDropdown
                  items={symptomsData}
                  value={watch('symptom1')}
                  onChange={(v) => setValue('symptom1', v)}
                  placeholder="Select Symptom..."
                  placeholderIcon="🩺"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm text-white/60 ml-1">Secondary Symptom</label>
                <CustomDropdown
                  items={symptomsWithNone}
                  value={watch('symptom2') || ''}
                  onChange={(v) => setValue('symptom2', v)}
                  placeholder="None"
                  placeholderIcon="🩺"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm text-white/60 ml-1">Additional Symptom</label>
                <CustomDropdown
                  items={symptomsWithNone}
                  value={watch('symptom3') || ''}
                  onChange={(v) => setValue('symptom3', v)}
                  placeholder="None"
                  placeholderIcon="🩺"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm text-white/60 ml-1">Other Symptom</label>
                <CustomDropdown
                  items={symptomsWithNone}
                  value={watch('symptom4') || ''}
                  onChange={(v) => setValue('symptom4', v)}
                  placeholder="None"
                  placeholderIcon="🩺"
                />
              </div>
              <div className="flex flex-col gap-2 col-span-2 max-md:col-span-1">
                <label className="text-sm text-white/60 ml-1">Duration</label>
                <CustomDropdown
                  items={durationData}
                  value={watch('duration') || '3 days'}
                  onChange={(v) => setValue('duration', v)}
                  placeholder="3 days"
                  placeholderIcon="⏱️"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Clinical Signs */}
        {currentStep === 3 && (
          <div className="animate-[fadeInUp_0.2s_ease]">
            <h3 className="mb-5 text-white/60">Clinical Signs</h3>
            <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
              {clinicalSigns.map((sign) => (
                <label
                  key={sign.id}
                  className="flex items-center gap-3 cursor-pointer p-2.5 rounded-xl transition-colors hover:bg-white/5"
                >
                  <input
                    type="checkbox"
                    {...register(sign.id as keyof DiagnosisFormData)}
                    className="hidden"
                  />
                  <div
                    className={cn(
                      'w-5 h-5 rounded-md border-2 border-white/10 relative transition-all shrink-0',
                      watch(sign.id as keyof DiagnosisFormData) && 'bg-accent-cyan border-accent-cyan'
                    )}
                  >
                    {watch(sign.id as keyof DiagnosisFormData) && (
                      <span className="absolute left-[5px] top-[1px] w-1 h-2.5 border-white border-r-2 border-b-2 rotate-45" />
                    )}
                  </div>
                  <span>{sign.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Vitals */}
        {currentStep === 4 && (
          <div className="animate-[fadeInUp_0.2s_ease]">
            <h3 className="mb-5 text-white/60">Vital Signs</h3>
            <div className="grid grid-cols-2 gap-5 max-md:grid-cols-1">
              <div className="flex flex-col gap-2">
                <label className="text-sm text-white/60 ml-1">Body Temperature (°C) *</label>
                <input {...register('temperature')} type="number" placeholder="e.g., 38.5" min={35} max={43} step={0.1} className="glass-input" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm text-white/60 ml-1">Heart Rate (bpm) <span className="text-xs text-white/40">(optional)</span></label>
                <input {...register('heartRate')} type="number" placeholder="e.g., 80 (leave blank if unavailable)" min={30} max={250} className="glass-input" />
              </div>
            </div>
          </div>
        )}

        {/* Step Navigation */}
        <div className="flex justify-between mt-8">
          {currentStep > 1 ? (
            <button type="button" className="glass-btn" onClick={back}>
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
          ) : <div />}

          {currentStep < totalSteps ? (
            <button type="button" className="glass-btn primary" onClick={validateAndNext}>
              Next <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button type="submit" className="glass-btn primary" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <div className="btn-loader" />
              ) : (
                <><Scan className="w-4 h-4" /> Analyze</>
              )}
            </button>
          )}
        </div>
      </form>

      {/* Analyzing overlay */}
      <AnimatePresence>
        {mutation.isPending && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-[8px] flex flex-col items-center justify-center z-40 rounded-[30px] gap-4"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
              className="w-12 h-12 rounded-full border-[3px] border-white/10 border-t-accent-cyan"
            />
            <div className="text-center">
              <p className="text-white font-semibold text-lg">Analyzing Symptoms</p>
              <p className="text-white/50 text-sm mt-1">Running ensemble model…</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result Overlay */}
      <ResultOverlay
        visible={showResult}
        prediction={result}
        animalType={submittedAnimalType}
        symptoms={submittedSymptoms}
        onReset={handleReset}
        onSaveAndView={handleSaveAndView}
      />
    </div>
  )
}
