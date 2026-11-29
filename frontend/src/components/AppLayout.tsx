import { Suspense, useLayoutEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/Button'
import { CommandBar } from '@/components/CommandBar'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/Dialog'
import { DemoPanel } from '@/components/DemoPanel'
import { PageHeader } from '@/components/PageHeader'
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary'
import { SideNav } from '@/components/SideNav'
import { SnackbarHost } from '@/components/Snackbar'
import { Stamp } from '@/components/Stamp'
import { TabBar } from '@/components/TabBar'
import { ConfirmSheet } from '@/features/bill/ConfirmSheet'
import { UnclearSheet } from '@/features/bill/UnclearSheet'
import { useCommandProcessor } from '@/features/bill/useCommandProcessor'
import { Welcome } from '@/features/welcome/Welcome'
import { useAuth } from '@/hooks/useAuth'

export interface ShellContext {
  ready: boolean
  refreshKey: number
  trySettle: ReturnType<typeof useCommandProcessor>['trySettle']
  /** Slot on the page header's title line; pages portal their own summary/actions into it. */
  headerActions: HTMLDivElement | null
}

export function AppLayout() {
  const { shop } = useAuth()
  const processor = useCommandProcessor()
  const shopName = shop?.name ?? 'Sharma Kirana Store'
  const overlayRef = useRef<HTMLDivElement>(null)
  const [overlayHeight, setOverlayHeight] = useState(0)
  const [demoOpen, setDemoOpen] = useState(false)
  const [headerActions, setHeaderActions] = useState<HTMLDivElement | null>(null)
  const [searchParams] = useSearchParams()
  const { pathname } = useLocation()
  const showDemo = searchParams.get('demo') !== '0'

  // The command bar + bottom tabs are sticky-pinned over the content, with a
  // height that varies by viewport. Reserve that much space at the bottom of
  // the scrollable content so it's never permanently hidden underneath them.
  useLayoutEffect(() => {
    const el = overlayRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setOverlayHeight(entry.contentRect.height))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const context: ShellContext = {
    ready: processor.ready,
    refreshKey: processor.refreshKey,
    trySettle: processor.trySettle,
    headerActions,
  }

  return (
    <div className="flex min-h-dvh bg-bg text-text">
      <SideNav shopName={shopName} onOpenDemo={showDemo ? () => setDemoOpen(true) : undefined} />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 lg:px-8" style={{ paddingBottom: overlayHeight }}>
          <PageHeader shopName={shopName} actionsRef={setHeaderActions} ready={processor.ready} refreshKey={processor.refreshKey} />
          <RouteErrorBoundary key={pathname}>
            <Suspense fallback={null}>
              <Outlet context={context} />
            </Suspense>
          </RouteErrorBoundary>
        </main>

        <div ref={overlayRef} className="sticky bottom-0 z-10 flex flex-col bg-surface">
          <div className="border-t border-rule py-3">
            <div className="mx-auto max-w-[1280px] px-4 lg:px-8">
              <CommandBar onSubmit={processor.processCommand} />
            </div>
          </div>
          <TabBar onOpenDemo={showDemo ? () => setDemoOpen(true) : undefined} />
        </div>
      </div>

      {processor.stamp && (
        <div className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center">
          <Stamp kind={processor.stamp} />
        </div>
      )}

      {processor.unclear && (
        <UnclearSheet
          rawText={processor.unclear.rawText}
          guess={processor.unclear.guess}
          candidates={processor.unclear.candidates}
          onPick={processor.pickCandidate}
          onOpenChange={(open) => !open && processor.dismissUnclear()}
        />
      )}

      {processor.pendingConfirm && (
        <ConfirmSheet
          result={processor.pendingConfirm}
          onConfirm={processor.submitConfirm}
          onOpenChange={(open) => !open && processor.dismissConfirm()}
        />
      )}

      <Dialog open={processor.pendingSettle !== null} onOpenChange={(open) => !open && processor.cancelPendingSettle()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm this amount?</DialogTitle>
          </DialogHeader>
          <p className="text-body text-text-secondary">This bill is over your confirmation limit.</p>
          <DialogFooter>
            <Button variant="secondary" onClick={processor.cancelPendingSettle}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (processor.pendingSettle) processor.commitSettle(processor.pendingSettle)
                processor.cancelPendingSettle()
              }}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SnackbarHost />
      {showDemo && <DemoPanel onRunCommand={processor.processCommand} open={demoOpen} setOpen={setDemoOpen} />}
      <Welcome />
    </div>
  )
}
