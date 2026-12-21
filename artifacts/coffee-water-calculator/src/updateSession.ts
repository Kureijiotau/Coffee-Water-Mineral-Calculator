import { useEffect, useState } from 'react';
import { isValidWaterPlan, type WaterPlan } from './waterPlans';
import type { AppTab } from './WorkspaceNavigation';
import type { WatermancerRouteCandidate } from './watermancerPlan';

const key = 'watermancer.update-session.v1';
interface Session {
  plan: WaterPlan;
  tab: AppTab;
  manual: boolean;
  manualRoute: WatermancerRouteCandidate | null;
  appliedRoute: WatermancerRouteCandidate | null;
  mineralWaterOpen: boolean;
}
type Resume = Session & { time: number; fields: Record<string, unknown> };

// Temporary, specific to this tab and consumed on the very next load. Ordinary
// launches, saved sessions and account storage keep their existing behavior.
function readUpdate(): Resume | undefined {
  if (typeof window === 'undefined') return;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    sessionStorage.removeItem(key);
    const saved: Resume = JSON.parse(raw);
    if (Date.now() - saved.time < 120_000 && isValidWaterPlan(saved.plan)) return saved;
  } catch { /* An unavailable session store must not prevent startup. */ }
  return undefined;
}

export const resume = readUpdate();
const fields = new Map<string, unknown>();

// Some editors keep a draft only in component state. Capture just the mounted
// editors when Update is tapped, without writing to storage during typing.
export function useUpdateState<T>(name: string, initial: T | (() => T)) {
  const state = useState<T>(() => {
    if (resume?.fields && Object.hasOwn(resume.fields, name)) return resume.fields[name] as T;
    return typeof initial === 'function' ? (initial as () => T)() : initial;
  });
  const [value] = state;
  useEffect(() => {
    if (resume?.fields) delete resume.fields[name];
    fields.set(name, value);
    return () => { fields.delete(name); };
  }, [name, value]);
  return state;
}

export function saveForUpdate(session: Session) {
  if (!isValidWaterPlan(session.plan)) throw new Error('Cannot resume this session');
  const draft: Resume = { ...session, time: Date.now(), fields: Object.fromEntries(fields) };
  sessionStorage.setItem(key, JSON.stringify(draft));
}

export function cancelUpdate() {
  try { sessionStorage.removeItem(key); } catch { /* Expired drafts are ignored at startup. */ }
}
