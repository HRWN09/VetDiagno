import DiagnosisForm from '@/components/DiagnosisForm'

interface Props {
  onSaveAndView: () => void
  showToast: (msg: string, success?: boolean) => void
}

export default function DiagnosisPage({ onSaveAndView, showToast }: Props) {
  return <DiagnosisForm onSaveAndView={onSaveAndView} showToast={showToast} />
}
