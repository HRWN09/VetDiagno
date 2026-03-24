import { useState, useCallback } from 'react'

interface ToastState {
  message: string
  type: 'success' | 'error'
  id: number
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastState[]>([])

  const showToast = useCallback((message: string, isSuccess = false) => {
    const id = Date.now()
    setToasts((prev) => [...prev, { message, type: isSuccess ? 'success' : 'error', id }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3000)
  }, [])

  return { toasts, showToast }
}
