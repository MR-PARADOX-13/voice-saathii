import { useEffect } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useSnackbarStore } from '@/stores/snackbarStore'
import { Button } from '@/components/Button'

const AUTO_DISMISS_MS = 6000

/** Renders the single active snackbar and wires Ctrl/Cmd+Z to its Undo. Mount once near the app root. */
export function SnackbarHost() {
  const current = useSnackbarStore((s) => s.current)
  const dismiss = useSnackbarStore((s) => s.dismiss)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (!current) return
    const timer = window.setTimeout(dismiss, AUTO_DISMISS_MS)
    return () => window.clearTimeout(timer)
  }, [current, dismiss])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        const entry = useSnackbarStore.getState().current
        if (entry?.onUndo) {
          e.preventDefault()
          entry.onUndo()
          dismiss()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dismiss])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex justify-center px-4 sm:bottom-6">
      <AnimatePresence>
        {current && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto flex items-center gap-3 rounded-(--radius-control) border border-rule bg-text px-4 py-3 text-surface shadow-[var(--shadow-elevated)]"
          >
            <span className="text-label">{current.message}</span>
            {current.onUndo && (
              <Button
                variant="ghost"
                size="sm"
                className="border-surface/40 text-surface hover:bg-surface/10"
                onClick={() => {
                  current.onUndo?.()
                  dismiss()
                }}
              >
                Undo
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
