import { Component, type ReactNode } from 'react'
import { Button } from '@/components/Button'

/** Pages load as separate files; after a redeploy an open tab can ask for a
 * file that no longer exists. Show a way out instead of a blank app. */
export class RouteErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-body text-text">This page could not load. The app may have been updated.</p>
        <Button variant="primary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    )
  }
}
