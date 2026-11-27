import { Beaker, Droplet, FlaskConical } from "lucide-react";
import type { ConcentrateGoal } from "./concentrateWorkspaceState";

const GOALS: Array<{
  id: ConcentrateGoal;
  title: string;
  description: string;
  icon: typeof FlaskConical;
  activeClass: string;
  iconClass: string;
}> = [
  {
    id: "diy",
    title: "DIY",
    description: "Build your own or use a recipe",
    icon: FlaskConical,
    activeClass: "border-fuchsia-300/45 bg-fuchsia-400/[0.11] shadow-fuchsia-950/20",
    iconClass: "text-fuchsia-200",
  },
  {
    id: "lotus",
    title: "Lotus drops",
    description: "Prepare calibrated dropper stocks",
    icon: Droplet,
    activeClass: "border-rose-300/45 bg-rose-400/[0.11] shadow-rose-950/20",
    iconClass: "text-rose-200",
  },
  {
    id: "apax",
    title: "Inspired by Apax Lab",
    description: "Reconstructed concentrate recipes",
    icon: Beaker,
    activeClass: "border-cyan-300/45 bg-cyan-400/[0.11] shadow-cyan-950/20",
    iconClass: "text-cyan-200",
  },
];

export function ConcentrateGoalCards({
  selectedGoal,
  onSelectGoal,
}: {
  selectedGoal: ConcentrateGoal;
  onSelectGoal: (goal: ConcentrateGoal) => void;
}) {
  return (
    <section
      aria-label="Choose a concentrate workflow"
      className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-3"
      data-testid="concentrate-goal-cards"
    >
      {GOALS.map(({ id, title, description, icon: Icon, activeClass, iconClass }) => {
        const selected = selectedGoal === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            data-testid={`concentrate-goal-${id}`}
            onClick={() => onSelectGoal(id)}
            className={`flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border px-4 py-3 text-left shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/70 ${
              selected
                ? activeClass
                : "border-slate-700/70 bg-slate-900/45 hover:border-slate-500/80 hover:bg-slate-800/70"
            }`}
          >
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-slate-950/35 ${iconClass}`}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-50">{title}</span>
              <span className="mt-0.5 block text-xs leading-snug text-slate-400">{description}</span>
            </span>
          </button>
        );
      })}
    </section>
  );
}
