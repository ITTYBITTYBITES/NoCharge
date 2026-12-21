import { Component, lazy, startTransition, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren, ReactNode, SyntheticEvent } from 'react';
import type { ArcadeBreakPoint, InteractiveModuleId, InteractiveModuleLoader } from '../content/schemas';
import { trackNoChargeEvent } from '../integrations/analytics';
import { t as translate } from '../i18n/t';
import { useT } from '../i18n/useT';
import { ArcadeRuntimeProvider } from './arcade/ArcadeRuntimeProvider';

const lazyModules = new Map<InteractiveModuleId, ReturnType<typeof lazy>>();

function getLazyModule(id: InteractiveModuleId, loadModule: InteractiveModuleLoader) {
  let moduleComponent = lazyModules.get(id);
  if (!moduleComponent) {
    moduleComponent = lazy(loadModule);
    lazyModules.set(id, moduleComponent);
  }
  return moduleComponent;
}

interface BoundaryProps extends PropsWithChildren {
  moduleTitle: string;
}

interface BoundaryState {
  hasError: boolean;
}

class InteractiveErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    // Keep the user-facing fallback useful without sending content or telemetry.
    console.error(`Interactive module failed to load: ${error.message}`);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      // An error boundary must be a class component, so it cannot call the
      // hook. `translate` still reads the same `<html data-locale>` contract the
      // hook maintains, and the message only renders after a client-side crash.
      const locale = typeof document === 'undefined' ? undefined : document.documentElement.dataset.locale;
      return (
        <div className="module-error" role="alert">
          <strong>{translate(locale, 'shell.errorTitle', { title: this.props.moduleTitle })}</strong>
          <p>{translate(locale, 'shell.errorBody')}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export function InteractiveModuleSlot({
  moduleId,
  moduleLoader,
  title,
  arcadeRuntime,
  analyticsToolName,
}: {
  moduleId: InteractiveModuleId;
  moduleLoader: InteractiveModuleLoader;
  title: string;
  arcadeRuntime?: { contentId: string; allowedBreakpoints: readonly ArcadeBreakPoint[] };
  analyticsToolName?: string;
}) {
  const ModuleComponent = getLazyModule(moduleId, moduleLoader);
  const [hydrated, setHydrated] = useState(false);
  const { t } = useT();
  const seenToolActions = useRef(new Set<string>());

  useEffect(() => {
    seenToolActions.current.clear();
  }, [analyticsToolName]);

  const trackToolInteraction = useCallback((event: SyntheticEvent<HTMLElement>) => {
    if (!analyticsToolName) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest('button, input:not([type="hidden"]), select, textarea, form');
    if (!control || !event.currentTarget.contains(control)) return;
    if (control instanceof HTMLButtonElement && control.disabled) return;

    const action = control.closest<HTMLElement>('[data-analytics-action]')?.dataset.analyticsAction;
    const actionKey = action ? `action:${action}` : 'default';
    if (seenToolActions.current.has(actionKey)) return;
    seenToolActions.current.add(actionKey);
    trackNoChargeEvent({ type: 'tool_run', tool_name: analyticsToolName, ...(action ? { action } : {}) });
  }, [analyticsToolName]);

  // renderToString cannot stream a lazy Suspense boundary. Keep the server and
  // first client render identical, then start the module after hydration.
  useEffect(() => {
    // Defer the lazy-module render as a transition so any surrounding static
    // Suspense boundary can finish hydrating before this update is committed.
    startTransition(() => setHydrated(true));
  }, []);

  const loading = t('shell.loading', { title });
  const moduleContent = !hydrated ? (
    <div className="module-loading" role="status" aria-live="polite">{loading}</div>
  ) : (
    <InteractiveErrorBoundary key={moduleId} moduleTitle={title}>
      <Suspense fallback={<div className="module-loading" role="status" aria-live="polite">{loading}</div>}>
        <ModuleComponent />
      </Suspense>
    </InteractiveErrorBoundary>
  );

  return (
    <section
      className="interactive-viewport"
      data-module-id={moduleId}
      aria-label={t('shell.viewportLabel', { title })}
      data-arcade-runtime-contract={arcadeRuntime ? 'nocharge-arcade-v1' : undefined}
      onClickCapture={trackToolInteraction}
      onChangeCapture={trackToolInteraction}
      onSubmitCapture={trackToolInteraction}
    >
      {arcadeRuntime ? (
        <ArcadeRuntimeProvider contentId={arcadeRuntime.contentId} allowedBreakpoints={arcadeRuntime.allowedBreakpoints}>
          {moduleContent}
        </ArcadeRuntimeProvider>
      ) : moduleContent}
    </section>
  );
}
