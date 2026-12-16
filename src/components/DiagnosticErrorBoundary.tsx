import { Component, type ErrorInfo, type ReactNode } from 'react';
import { captureDiagnostic } from '../integrations/diagnostics';

/** Keep the fallback independent of the game and never clear browser saves. */
export class DiagnosticErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(_error: Error, _info: ErrorInfo) { captureDiagnostic('render'); }
  render() {
    if (this.state.failed) return <main className="page-container"><div role="alert"><h1>Something went wrong.</h1><p>Reload to try again. Saved browser progress is not cleared.</p><a href={typeof window === 'undefined' ? '/' : window.location.pathname}>Reload page</a></div></main>;
    return this.props.children;
  }
}
