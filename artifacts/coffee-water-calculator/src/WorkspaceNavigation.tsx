import { useRef, useState, type ReactNode } from 'react';
import { ArrowUp, Beaker, Calculator, Coffee, FlaskConical, Menu, Pipette, X } from 'lucide-react';
import { SiDiscord } from 'react-icons/si';
import robertAsamiLogo from '@assets/robert-asami-logo-transparent.png';

export type AppTab = 'calculator' | 'coffee-grading' | 'guide' | 'watermancer-guide' | 'concentrates' | 'ion-ratios' | 'mixer';
type Workspace = Exclude<AppTab, 'ion-ratios'>;
type NavigationProps = { current: AppTab; onSelect: (tab: Workspace) => void };

const workspaces: { id: Workspace; label: string; icon: ReactNode; panel?: string; testId?: string }[] = [
  { id: 'calculator', label: 'Calculator', icon: <Calculator className="text-cyan-300" /> },
  { id: 'concentrates', label: 'Concentrates', icon: <FlaskConical className="text-fuchsia-300" />, testId: 'tab-concentrates' },
  { id: 'mixer', label: 'Mixer', icon: <Beaker className="text-amber-300" /> },
  { id: 'coffee-grading', label: 'Coffee grading', icon: <Coffee className="text-orange-300" />, panel: 'coffee-grading', testId: 'tab-coffee-grading' },
  { id: 'guide', label: 'R. Asami Guide', icon: <img src={robertAsamiLogo} alt="" aria-hidden="true" className="object-cover object-left" /> },
  { id: 'watermancer-guide', label: 'Watermancer Guide', icon: <Pipette className="text-cyan-300" />, panel: 'watermancer-guide', testId: 'tab-watermancer-guide' },
];

export function WorkspaceTabs({ current, onSelect }: NavigationProps) {
  return (
    <div role="tablist" aria-label="App workspace" className="app-header__tabs grid grid-cols-3 gap-1">
      {workspaces.map(({ id, label, icon, panel, testId }) => (
        <button key={id} type="button" role="tab" data-testid={testId}
          id={panel && `${panel}-tab-button`} aria-controls={panel && `${panel}-panel`}
          aria-selected={current === id || (id === 'calculator' && current === 'ion-ratios')}
          onClick={() => onSelect(id)}
          className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/15 px-2 py-1.5 text-xs font-semibold text-white/75 transition hover:border-white/40 hover:text-white focus-visible:ring-2 focus-visible:ring-cyan-200">
          {icon}
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

const concentrateSections: Record<string, string> = {
  choose: 'Choose', make: 'Preparation', dose: 'Dose', details: 'Details',
};

// Read the current layout only when the menu opens. Calculator cards use CSS
// order, and several tools load their sections only when they are needed.
function visibleSections() {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-jump], [data-concentrate-section]'))
    .filter(element => element.getClientRects().length > 0)
    .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
    .map(element => ({ element, label: element.dataset.jump ?? concentrateSections[element.dataset.concentrateSection!] }))
    .filter(({ label }, index, all) => label && all.findIndex(item => item.label === label) === index);
}

export function FeedbackLink({ inMenu = false }: { inMenu?: boolean }) {
  return (
    <a href="https://discord.com/users/361929925449482240" target="_blank" rel="noreferrer"
      aria-label="Send app feedback on Discord" title="Send app feedback on Discord"
      className={inMenu
        ? 'flex min-h-11 items-center justify-center gap-2 text-xs text-slate-300 min-[540px]:hidden'
        : 'app-header__discord inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-black/15 text-white/80 transition hover:bg-white/15 max-[539px]:hidden'}>
      <SiDiscord className="h-4 w-4" aria-hidden="true" />
      {inMenu && 'Discord feedback'}
    </a>
  );
}

export function MobileMenu({ current, onSelect }: NavigationProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sections, setSections] = useState<ReturnType<typeof visibleSections>>([]);
  function jumpTo(element?: HTMLElement) {
    dialog.current?.close();
    const target = element ?? document.querySelector<HTMLElement>('.app-header__tabs [aria-selected=true]');
    if (!target) return;
    if (!element) window.scrollTo({ top: 0 });
    else element.scrollIntoView({ block: 'start' });
    if (!target.hasAttribute('tabindex') && element) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
  return (
    <>
      <button type="button" aria-label="Open navigation" aria-haspopup="dialog"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-100 lg:hidden"
        onClick={() => { setSections(visibleSections()); dialog.current?.showModal(); }}>
        <Menu className="h-5 w-5" />
      </button>
      <dialog ref={dialog} aria-label="Navigation" className="mobile-menu fixed m-auto w-[calc(100%-1.5rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-cyan-300/25 bg-slate-900 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75"
        onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
        <div className="space-y-3 p-3">
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => jumpTo()} className="flex min-h-11 items-center gap-2 px-2 text-sm font-semibold text-cyan-200">
              <ArrowUp className="h-4 w-4" />Back to top
            </button>
            <button type="button" aria-label="Close navigation" onClick={() => dialog.current?.close()} className="grid h-11 w-11 place-items-center rounded-xl bg-slate-800"><X className="h-5 w-5" /></button>
          </div>
          {sections.length > 0 && (
            <nav aria-label="Jump to section">
              <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">Jump to</h2>
              <div className="grid grid-cols-2 gap-2">
                {sections.map(({ element, label }) => (
                  <button type="button" key={label} onClick={() => jumpTo(element)}
                    className="min-h-11 rounded-xl border border-slate-700 bg-slate-800 px-2 text-left text-xs font-semibold">{label}</button>
                ))}
              </div>
            </nav>
          )}
          <nav aria-label="Switch workspace" className="grid grid-cols-2 gap-2 border-t border-slate-700 pt-3">
            {workspaces.map(({ id, label, icon }) => (
              <button type="button" key={id} aria-current={current === id ? 'page' : undefined}
                onClick={() => { dialog.current?.close(); if (current === id) jumpTo(); else onSelect(id); }}
                className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 px-2 text-left text-xs font-semibold aria-[current=page]:border-cyan-300/40 aria-[current=page]:bg-cyan-400/10">
                {icon}{label}
              </button>
            ))}
          </nav>
          <FeedbackLink inMenu />
        </div>
      </dialog>
    </>
  );
}
