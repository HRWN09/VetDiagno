import { AnimatePresence, motion } from 'framer-motion'

interface ToastItem {
  message: string
  type: 'success' | 'error'
  id: number
}

export default function ToastContainer({ toasts }: { toasts: ToastItem[] }) {
  return (
    <div className="toast-container">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`toast ${t.type === 'success' ? 'toast-success' : 'toast-error'} mb-2`}
          >
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
