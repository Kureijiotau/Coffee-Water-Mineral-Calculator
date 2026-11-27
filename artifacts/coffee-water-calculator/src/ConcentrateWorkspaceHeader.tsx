import type { ReactNode, RefObject } from 'react';

export function ConcentrateWorkspaceHeader({
  title,
  subtitle,
  actions,
  modeSwitch,
  headingRef,
}: {
  title: string;
  subtitle: string;
  actions?: ReactNode;
  /** Big, obvious choice between this card's modes (DIY: From a recipe / Single salt). */
  modeSwitch?: ReactNode;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <section
      className="app-panel app-panel--quiet app-card rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-xl sm:px-6"
      data-testid="concentrate-shared-title-row"
    >
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2
            ref={headingRef}
            tabIndex={-1}
            data-testid="concentrate-workspace-heading"
            className="text-sm font-semibold text-slate-50"
          >
            {title}
          </h2>
          <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
        </div>
        {actions && <div data-testid="concentrate-header-actions" className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
      </div>
      {modeSwitch && <div className="mt-3">{modeSwitch}</div>}
    </section>
  );
}
