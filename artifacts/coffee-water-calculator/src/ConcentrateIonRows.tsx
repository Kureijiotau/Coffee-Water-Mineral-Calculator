import { IONS, type IonId } from './waterData';

function amountText(value: number): string {
  if (value >= 1000) return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
  if (value >= 10) return value.toFixed(1);
  if (value >= 1) return value.toFixed(2);
  if (value >= 0.1) return value.toFixed(3);
  return value.toFixed(4);
}

export function ConcentrateIonRows({
  values,
  unit,
  testId,
}: {
  values: Partial<Record<IonId, number>>;
  unit: string;
  testId: string;
}) {
  const visibleIons = IONS.filter(ion => (values[ion.id] ?? 0) > 0.0000001);

  return (
    <div className="grid min-w-0 gap-1.5 sm:grid-cols-2" data-testid={testId}>
      {visibleIons.length === 0
        ? <p className="text-xs text-slate-400">No mineral ions in this amount yet.</p>
        : visibleIons.map(ion => (
          <div
            key={ion.id}
            className="flex min-w-0 items-center justify-between gap-2 rounded-lg border px-2.5 py-2"
            style={{ borderColor: ion.color.border, backgroundColor: ion.color.soft }}
          >
            <span className="truncate text-xs font-medium" style={{ color: ion.color.foreground }}>{ion.name}</span>
            <strong className="shrink-0 text-xs tabular-nums text-slate-100">
              {amountText(values[ion.id] ?? 0)} {unit}
            </strong>
          </div>
        ))}
    </div>
  );
}

export function ionProfileTds(values: Partial<Record<IonId, number>>): number {
  return IONS.reduce((sum, ion) => sum + (values[ion.id] ?? 0), 0);
}
