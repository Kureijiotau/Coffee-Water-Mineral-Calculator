export type IonId =
  | 'sodium' | 'potassium' | 'magnesium' | 'calcium'
  | 'chloride' | 'sulfate' | 'bicarbonate' | 'carbonate'
  | 'citrates' | 'bicitrates' | 'biphosphates' | 'phosphates';

export type TrafficLevel = 'green' | 'yellow' | 'red';

export interface IonInfo {
  id: IonId;
  name: string;
  formula: string;
  color: IonColorTokens;
  greenMax: number;
  yellowMax: number;
  tasteNote: string;
  flagNotes: { green: string; yellow: string; red: string };
}

export interface IonColorTokens {
  /** Bright token for the dark calculator surfaces. */
  foreground: string;
  /** Darker same-hue token for the light printable analysis label. */
  lightForeground: string;
  /** Low-opacity same-hue surface tint. */
  soft: string;
  /** Same-hue border/row accent. */
  border: string;
  /** Solid token used by ion contribution bars. */
  bar: string;
  /** Same-hue shadow/glow token. */
  shadow: string;
}

export interface SaltColorTokens {
  primary: string;
  secondary: string;
  primarySoft: string;
  secondarySoft: string;
  border: string;
}

export interface IonRanges {
  greenMax: number;
  yellowMax: number;
}

export type RangeSet = Record<IonId, IonRanges>;

export interface WaterProfile {
  id: string;
  name: string;
  ranges: RangeSet;
  locked: boolean;
  description?: string;
}

export interface HydrationForm {
  label: string;
  molarMass: number;
}

export interface IonContribution {
  ionId: IonId;
  fraction: number;
}

export type SupplementalIonId = 'lactate' | 'glycinate' | 'malate' | 'silica';

export interface SupplementalIonInfo {
  id: SupplementalIonId;
  name: string;
  formula: string;
  note: string;
}

export interface SupplementalIonContribution {
  ionId: SupplementalIonId;
  fraction: number;
}

export interface SaltInfo {
  id: string;
  name: string;
  formula: string;
  anhydrousMass: number;
  hydrationForms: HydrationForm[];
  /** Index into hydrationForms selected by default (common commercial form). */
  defaultFormIdx?: number;
  ions: IonContribution[];
  supplementalIons?: SupplementalIonContribution[];
}

export const IONS: IonInfo[] = [
  {
    id: 'sodium', name: 'Sodium', formula: 'Na⁺',
    color: {
      foreground: '#fb7185', lightForeground: '#be123c',
      soft: 'rgba(251, 113, 133, 0.12)', border: 'rgba(251, 113, 133, 0.42)',
      bar: '#fb7185', shadow: 'rgba(251, 113, 133, 0.25)',
    },
    greenMax: 10, yellowMax: 20,
    tasteNote: 'Sodium tends to round out sharp bitterness and lift perceived sweetness, making the cup feel smoother. In moderate amounts it can add body, while higher amounts may taste salty, flat, or hide acidity. Its effect depends on the other minerals and how you brew.',
    flagNotes: {
      green: 'Balanced — adds a touch of sweetness and mouthfeel without overpowering other flavors.',
      yellow: 'Elevated — sweetness becomes pronounced but acidity starts to feel muted and the cup may taste slightly flat.',
      red: 'Too high — imparts a salty, metallic off-taste and severely dulls the coffee\'s brightness.',
    },
  },
  {
    id: 'potassium', name: 'Potassium', formula: 'K⁺',
    color: {
      foreground: '#c084fc', lightForeground: '#7e22ce',
      soft: 'rgba(192, 132, 252, 0.12)', border: 'rgba(192, 132, 252, 0.42)',
      bar: '#c084fc', shadow: 'rgba(192, 132, 252, 0.25)',
    },
    greenMax: 3, yellowMax: 5,
    tasteNote: 'Coffee grounds already contribute plenty of potassium, so small amounts in the water usually have little effect on the final cup. Higher amounts may taste harsh, bitter, or metallic, and its specific brewing role is not well established.',
    flagNotes: {
      green: 'Balanced — subtle sweetness with no negative impact on flavor.',
      yellow: 'Elevated — sweetness intensifies but a faint bitterness or astringency may appear in the finish.',
      red: 'Too high — creates a harsh, bitter, soapy character that overwhelms delicate notes.',
    },
  },
  {
    id: 'magnesium', name: 'Magnesium', formula: 'Mg²⁺',
    color: {
      foreground: '#fde047', lightForeground: '#a16207',
      soft: 'rgba(253, 224, 71, 0.12)', border: 'rgba(253, 224, 71, 0.42)',
      bar: '#fde047', shadow: 'rgba(253, 224, 71, 0.25)',
    },
    greenMax: 20, yellowMax: 40,
    tasteNote: 'Magnesium binds strongly to flavor compounds during brewing, helping bring out bright acidity, fruit notes, and clarity. It tends to extract more vigorously than calcium, while higher amounts may become dry, bitter, or astringent.',
    flagNotes: {
      green: 'Balanced — contributes to a clean, crisp cup with well-defined flavor clarity.',
      yellow: 'Elevated — the cup may feel increasingly sharp or dry as structure begins to outweigh sweetness.',
      red: 'Too high — creates an astringent, chalky mouthfeel and an unpleasantly dry finish.',
    },
  },
  {
    id: 'calcium', name: 'Calcium', formula: 'Ca²⁺',
    color: {
      foreground: '#fb923c', lightForeground: '#c2410c',
      soft: 'rgba(251, 146, 60, 0.12)', border: 'rgba(251, 146, 60, 0.42)',
      bar: '#fb923c', shadow: 'rgba(251, 146, 60, 0.25)',
    },
    greenMax: 12, yellowMax: 25,
    tasteNote: 'Calcium supports extraction while tending to add body, weight, and a creamier mouthfeel. It usually creates a rounder cup than magnesium, while higher amounts may feel heavy, chalky, or mute delicate acidity.',
    flagNotes: {
      green: 'Balanced — adds body and sweetness while supporting efficient extraction.',
      yellow: 'Elevated — body becomes heavy and the cup may start to taste dull or thick.',
      red: 'Too high — produces a heavy, chalky cup that masks delicate aromatics and acidity.',
    },
  },
  {
    id: 'chloride', name: 'Chloride', formula: 'Cl⁻',
    color: {
      foreground: '#60a5fa', lightForeground: '#1d4ed8',
      soft: 'rgba(96, 165, 250, 0.12)', border: 'rgba(96, 165, 250, 0.42)',
      bar: '#60a5fa', shadow: 'rgba(96, 165, 250, 0.25)',
    },
    greenMax: 25, yellowMax: 35,
    tasteNote: 'Chloride is difficult to judge separately from the mineral paired with it, but moderate amounts tend to increase mouthfeel density, sweetness, and texture. Higher amounts may make the cup feel dull, salty, or brackish.',
    flagNotes: {
      green: 'Balanced — neutral flavor impact; serves as an unobtrusive counter-ion.',
      yellow: 'Elevated — a faint salty or chemical edge may begin to appear in the background.',
      red: 'Too high — imparts a noticeable salty, medicinal off-taste and accelerates equipment corrosion.',
    },
  },
  {
    id: 'sulfate', name: 'Sulfate', formula: 'SO₄²⁻',
    color: {
      foreground: '#818cf8', lightForeground: '#4338ca',
      soft: 'rgba(129, 140, 248, 0.12)', border: 'rgba(129, 140, 248, 0.42)',
      bar: '#818cf8', shadow: 'rgba(129, 140, 248, 0.25)',
    },
    greenMax: 15, yellowMax: 25,
    tasteNote: 'Sulfate is difficult to judge separately from the mineral paired with it. It may add a crisper, drier edge and definition to acidity, but higher amounts can become harsh or astringent. Its isolated effect in coffee is not well established.',
    flagNotes: {
      green: 'Balanced — adds a clean, dry crispness without bitterness.',
      yellow: 'Elevated — a dry, astringent edge begins to build in the finish.',
      red: 'Too high — creates a bitter, medicinal, or harsh astringency that lingers unpleasantly.',
    },
  },
  {
    id: 'bicarbonate', name: 'Bicarbonate', formula: 'HCO₃⁻',
    color: {
      foreground: '#5eead4', lightForeground: '#0f766e',
      soft: 'rgba(94, 234, 212, 0.12)', border: 'rgba(94, 234, 212, 0.42)',
      bar: '#5eead4', shadow: 'rgba(94, 234, 212, 0.25)',
    },
    greenMax: 20, yellowMax: 35,
    tasteNote: 'Bicarbonate is the main acidity buffer in brewing water. Moderate amounts can soften sharp sourness and balance the cup, while too much may mute desirable acidity and taste dull. Too little can leave acidity harsh or sour.',
    flagNotes: {
      green: 'Balanced — acidity is well-integrated; bright, fruity notes shine without tasting sour.',
      yellow: 'Elevated — acidity becomes increasingly muted; the cup tastes smoother but may lose vibrancy.',
      red: 'Too high — acidity is heavily suppressed, leaving a flat, dull, or soapy cup with no liveliness.',
    },
  },
  {
    id: 'carbonate', name: 'Carbonate', formula: 'CO₃²⁻',
    color: {
      foreground: '#a3e635', lightForeground: '#4d7c0f',
      soft: 'rgba(163, 230, 53, 0.12)', border: 'rgba(163, 230, 53, 0.42)',
      bar: '#a3e635', shadow: 'rgba(163, 230, 53, 0.25)',
    },
    greenMax: 5, yellowMax: 8,
    tasteNote: 'Raises pH strongly and buffers acidity aggressively; even small amounts can make the cup taste flat and soapy.',
    flagNotes: {
      green: 'Balanced — minimal acidity impact at these low levels.',
      yellow: 'Elevated — acidity begins to flatten and the cup may taste soapy or dull.',
      red: 'Too high — severely raises pH, producing a flat, soapy, or bitter cup with no acidity.',
    },
  },
  {
    id: 'citrates', name: 'Citrates', formula: 'C₆H₅O₇³⁻',
    color: {
      foreground: '#bef264', lightForeground: '#3f6212',
      soft: 'rgba(190, 242, 100, 0.12)', border: 'rgba(190, 242, 100, 0.42)',
      bar: '#bef264', shadow: 'rgba(190, 242, 100, 0.25)',
    },
    greenMax: 5, yellowMax: 10,
    tasteNote: 'Citrate is an added organic buffer that can change acidity and interact with hardness minerals; it is not simply “citrus flavor.” Its specific effect in coffee is not well established, so higher amounts may taste sharply sour or salty.',
    flagNotes: {
      green: 'Balanced — enhances citrusy, fruity brightness without overwhelming.',
      yellow: 'Elevated — the cup becomes increasingly tart or sour.',
      red: 'Too high — creates an overly sour, lemony character that overwhelms the coffee\'s own flavors.',
    },
  },
  {
    id: 'bicitrates', name: 'Bicitrates', formula: 'C₆H₆O₇²⁻',
    color: {
      foreground: '#f9a8d4', lightForeground: '#be185d',
      soft: 'rgba(249, 168, 212, 0.12)', border: 'rgba(249, 168, 212, 0.42)',
      bar: '#f9a8d4', shadow: 'rgba(249, 168, 212, 0.25)',
    },
    greenMax: 10, yellowMax: 20,
    tasteNote: 'A milder citrate form (one fewer charge) that contributes gentle acidity and light buffering; noticeable tartness appears sooner than you might expect given its weaker acidity.',
    flagNotes: {
      green: 'Balanced — gentle acidity and soft buffering add a subtle brightness without tartness.',
      yellow: 'Elevated — a mild sour or tart edge begins to build, slightly softening the cup\'s clarity.',
      red: 'Too high — the cup tastes noticeably sour and unbalanced, overwhelming delicate flavors.',
    },
  },
  {
    id: 'biphosphates', name: 'Biphosphates', formula: 'H₂PO₄⁻',
    color: {
      foreground: '#22d3ee', lightForeground: '#0e7490',
      soft: 'rgba(34, 211, 238, 0.12)', border: 'rgba(34, 211, 238, 0.42)',
      bar: '#22d3ee', shadow: 'rgba(34, 211, 238, 0.25)',
    },
    greenMax: 8, yellowMax: 15,
    tasteNote: 'Buffers acidity while keeping pH in a favorable range for extraction; can add a clean, crisp character.',
    flagNotes: {
      green: 'Balanced — clean buffering that supports crisp extraction.',
      yellow: 'Elevated — the cup may taste increasingly flat or dull.',
      red: 'Too high — over-buffers acidity, producing a flat or metallic-tasting cup.',
    },
  },
  {
    id: 'phosphates', name: 'Phosphates', formula: 'PO₄³⁻',
    color: {
      foreground: '#c4b5fd', lightForeground: '#6d28d9',
      soft: 'rgba(196, 181, 253, 0.12)', border: 'rgba(196, 181, 253, 0.42)',
      bar: '#c4b5fd', shadow: 'rgba(196, 181, 253, 0.25)',
    },
    greenMax: 1, yellowMax: 5,
    tasteNote: 'A strong pH buffer; even small amounts significantly raise pH and mute acidity, making the cup taste flat.',
    flagNotes: {
      green: 'Balanced — minimal buffering at these low levels.',
      yellow: 'Elevated — acidity begins to flatten noticeably.',
      red: 'Too high — heavily over-buffers, producing a flat, dull, or soapy cup.',
    },
  },
];

export const AIKI_DEFAULT_PROFILE: WaterProfile = {
  id: 'aiki-light-roast-pourover',
  name: "Aiki's (Light Roast Pourover)",
  locked: true,
  description: 'Default ranges tuned for lightly roasted pourover coffee by Aiki. Use as a baseline or copy into your own profile.',
  ranges: Object.fromEntries(IONS.map(i => [i.id, { greenMax: i.greenMax, yellowMax: i.yellowMax }])) as RangeSet,
};

export const WATERMANCER_SENSORY_PROFILE: WaterProfile = {
  id: 'watermancer-sensory',
  name: 'Watermancer Sensory',
  locked: true,
  description: 'Loose working ranges based on the latest coffee-water research. These are sensory suggestions, not universal taste limits or solver constraints.',
  ranges: Object.fromEntries(IONS.map(i => {
    const ranges: Partial<Record<IonId, IonRanges>> = {
      sodium: { greenMax: 30, yellowMax: 100 },
      potassium: { greenMax: 20, yellowMax: 50 },
      magnesium: { greenMax: 40, yellowMax: 50 },
      calcium: { greenMax: 40, yellowMax: 50 },
      chloride: { greenMax: 30, yellowMax: 40 },
      sulfate: { greenMax: 30, yellowMax: 40 },
      bicarbonate: { greenMax: 50, yellowMax: 60 },
      citrates: { greenMax: 25, yellowMax: 35 },
    };
    return [i.id, ranges[i.id] ?? { greenMax: i.greenMax, yellowMax: i.yellowMax }];
  })) as RangeSet,
};

export const ION_MAP = Object.fromEntries(IONS.map(i => [i.id, i])) as Record<IonId, IonInfo>;

/**
 * Salt cards use the same sensory palette as their contributing ions. A
 * multi-ion salt gets a two-color accent; the contribution labels below it
 * still use the individual ion tokens.
 */
export function getSaltColorTokens(salt: SaltInfo): SaltColorTokens {
  const ionColors = salt.ions
    .map(contribution => ION_MAP[contribution.ionId]?.color)
    .filter((color): color is IonColorTokens => Boolean(color));
  const primary = ionColors[0] ?? {
    foreground: '#cbd5e1',
    lightForeground: '#475569',
    soft: 'rgba(203, 213, 225, 0.12)',
    border: 'rgba(203, 213, 225, 0.35)',
    bar: '#cbd5e1',
    shadow: 'rgba(203, 213, 225, 0.2)',
  };
  const secondary = ionColors[1] ?? primary;
  const withAlpha = (hex: string, alpha: string) => hex.length === 7 ? `${hex}${alpha}` : hex;
  return {
    primary: primary.foreground,
    secondary: secondary.foreground,
    primarySoft: withAlpha(primary.foreground, '1f'),
    secondarySoft: withAlpha(secondary.foreground, '14'),
    border: primary.border,
  };
}

export interface IonChemistry {
  /** Exact ion molar mass in g/mol for converting modeled mg/L to mmol/L. */
  molarMass: number;
  /** Signed ionic charge used when deriving milliequivalents per liter. */
  charge: number;
}

/**
 * Shared chemistry metadata for derived molar/equivalent measurements.
 *
 * The calculator continues to use gravimetric mg/L as its canonical state.
 * These values are derived only where molar or charge-equivalent chemistry is
 * useful, such as concentrate compatibility checks and future diagnostics.
 */
export const ION_CHEMISTRY: Record<IonId, IonChemistry> = {
  sodium:      { molarMass: 22.989769, charge: 1 },
  potassium:   { molarMass: 39.0983,   charge: 1 },
  magnesium:   { molarMass: 24.305,    charge: 2 },
  calcium:     { molarMass: 40.078,    charge: 2 },
  chloride:    { molarMass: 35.45,     charge: -1 },
  sulfate:     { molarMass: 96.06,     charge: -2 },
  bicarbonate: { molarMass: 61.0168,   charge: -1 },
  carbonate:   { molarMass: 60.0089,   charge: -2 },
  citrates:    { molarMass: 189.10,    charge: -3 },
  bicitrates:  { molarMass: 190.11,    charge: -2 },
  biphosphates:{ molarMass: 96.987,    charge: -1 },
  phosphates:  { molarMass: 94.9714,   charge: -3 },
};

export function computeIonMmolPerL(ionId: IonId, mgPerL: number): number {
  const molarMass = ION_CHEMISTRY[ionId]?.molarMass;
  return Number.isFinite(mgPerL) && mgPerL > 0 && molarMass > 0
    ? mgPerL / molarMass
    : 0;
}

export function computeIonMeqPerL(ionId: IonId, mgPerL: number): number {
  return computeIonMmolPerL(ionId, mgPerL) * Math.abs(ION_CHEMISTRY[ionId]?.charge ?? 0);
}

export const SUPPLEMENTAL_IONS: SupplementalIonInfo[] = [
  {
    id: 'lactate',
    name: 'Lactate',
    formula: 'C₃H₅O₃⁻',
    note: 'Usually subtle at the levels used in coffee water; lactate may contribute a soft, rounded mouthfeel rather than a distinct flavor. At higher levels, a faint tangy or sour edge may appear.',
  },
  {
    id: 'glycinate',
    name: 'Glycinate carrier',
    formula: 'C₂H₄NO₂⁻',
    note: 'Label-derived carrier mass for Magnesium Glycinate. Displayed separately from elemental magnesium and kept outside the core water-ion target and overshoot model.',
  },
  {
    id: 'malate',
    name: 'Malate',
    formula: 'C₄H₄O₅²⁻',
    note: 'The malate portion of Magnesium Malate. Displayed separately from elemental magnesium and kept outside the core water-ion target and overshoot model.',
  },
  {
    id: 'silica',
    name: 'Silica (SiO₂)',
    formula: 'SiO₂',
    note: 'Label-based silicon dioxide dose from Eidon Ionic Minerals Silica. Displayed separately from modeled ions and kept outside the target, ratio, GH/KH, and overshoot model.',
  },
];

export const SUPPLEMENTAL_ION_MAP = Object.fromEntries(
  SUPPLEMENTAL_IONS.map(ion => [ion.id, ion]),
) as Record<SupplementalIonId, SupplementalIonInfo>;

/**
 * The uploaded product label reports 210 mg elemental magnesium per 1.8 g
 * scoop. Its remaining labeled mass is represented as a display-only
 * glycinate carrier so the product basis stays faithful without inventing
 * chloride, sulfate, bicarbonate, or another core water ion.
 */
export const MAGNESIUM_GLYCINATE_LABEL = {
  servingMassMg: 1800,
  elementalMagnesiumMg: 210,
  glycinateCarrierMg: 1590,
  elementalMagnesiumFraction: 210 / 1800,
  glycinateCarrierFraction: 1590 / 1800,
} as const;

export const SALTS: SaltInfo[] = [
  {
    id: 'mgso4', name: 'Magnesium Sulfate', formula: 'MgSO₄', anhydrousMass: 120.365,
    hydrationForms: [
      { label: 'Anhydrous', molarMass: 120.365 },
      { label: 'Heptahydrate (Epsom)', molarMass: 246.474 },
    ],
    defaultFormIdx: 1,
    ions: [
      { ionId: 'magnesium', fraction: 24.305 / 120.365 },
      { ionId: 'sulfate',    fraction: 96.06  / 120.365 },
    ],
  },
  {
    id: 'mgcl2', name: 'Magnesium Chloride', formula: 'MgCl₂', anhydrousMass: 95.205,
    hydrationForms: [
      { label: 'Anhydrous', molarMass: 95.205 },
      { label: 'Hexahydrate', molarMass: 203.301 },
    ],
    defaultFormIdx: 1,
    ions: [
      { ionId: 'magnesium', fraction: 24.305 / 95.205 },
      { ionId: 'chloride',  fraction: 70.90  / 95.205 },
    ],
  },
  {
    id: 'mgcit', name: 'Magnesium Citrate', formula: 'Mg₃(C₆H₅O₇)₂', anhydrousMass: 451.114,
    hydrationForms: [
      { label: 'Anhydrous', molarMass: 451.114 },
      { label: 'Nonahydrate', molarMass: 613.251 },
    ],
    defaultFormIdx: 1,
    ions: [
      { ionId: 'magnesium', fraction: (3 * 24.305) / 451.114 },
      { ionId: 'citrates',  fraction: (2 * 189.100) / 451.114 },
    ],
  },
  {
    id: 'cacl2', name: 'Calcium Chloride', formula: 'CaCl₂', anhydrousMass: 110.978,
    hydrationForms: [
      { label: 'Anhydrous (pellets)', molarMass: 110.978 },
      { label: 'Dihydrate', molarMass: 147.008 },
    ],
    defaultFormIdx: 1,
    ions: [
      { ionId: 'calcium',  fraction: 40.078 / 110.978 },
      { ionId: 'chloride', fraction: 70.90  / 110.978 },
    ],
  },
  {
    id: 'caso4', name: 'Calcium Sulfate', formula: 'CaSO₄', anhydrousMass: 136.138,
    hydrationForms: [
      { label: 'Anhydrous', molarMass: 136.138 },
      { label: 'Dihydrate (Gypsum)', molarMass: 172.171 },
    ],
    defaultFormIdx: 1,
    ions: [
      { ionId: 'calcium', fraction: 40.078 / 136.138 },
      { ionId: 'sulfate', fraction: 96.06 / 136.138 },
    ],
  },
  {
    id: 'calact', name: 'Calcium Lactate', formula: 'Ca(C₃H₅O₃)₂', anhydrousMass: 218.22,
    hydrationForms: [
      { label: 'Anhydrous', molarMass: 218.22 },
      { label: 'Pentahydrate', molarMass: 308.298 },
    ],
    defaultFormIdx: 1,
    ions: [
      { ionId: 'calcium', fraction: 40.078 / 218.22 },
    ],
    supplementalIons: [
      { ionId: 'lactate', fraction: (2 * 89.07) / 218.22 },
    ],
  },
  {
    id: 'cacit', name: 'Calcium Citrate', formula: 'Ca₃(C₆H₅O₇)₂', anhydrousMass: 498.433,
    hydrationForms: [
      { label: 'Anhydrous', molarMass: 498.433 },
      { label: 'Tetrahydrate', molarMass: 570.494 },
    ],
    defaultFormIdx: 1,
    ions: [
      { ionId: 'calcium',  fraction: (3 * 40.078) / 498.433 },
      { ionId: 'citrates', fraction: (2 * 189.100) / 498.433 },
    ],
  },
  {
    id: 'nahco3', name: 'Sodium Bicarbonate', formula: 'NaHCO₃', anhydrousMass: 84.007,
    hydrationForms: [{ label: 'Anhydrous', molarMass: 84.007 }],
    ions: [
      { ionId: 'sodium',     fraction: 22.990 / 84.007 },
      { ionId: 'bicarbonate', fraction: 61.017 / 84.007 },
    ],
  },
  {
    id: 'nacl', name: 'Sodium Chloride', formula: 'NaCl', anhydrousMass: 58.44,
    hydrationForms: [{ label: 'Anhydrous', molarMass: 58.44 }],
    ions: [
      { ionId: 'sodium',   fraction: 22.990 / 58.44 },
      { ionId: 'chloride', fraction: 35.450 / 58.44 },
    ],
  },
  {
    id: 'khco3', name: 'Potassium Bicarbonate', formula: 'KHCO₃', anhydrousMass: 100.115,
    hydrationForms: [{ label: 'Anhydrous', molarMass: 100.115 }],
    ions: [
      { ionId: 'potassium',  fraction: 39.098 / 100.115 },
      { ionId: 'bicarbonate', fraction: 61.017 / 100.115 },
    ],
  },
  {
    id: 'kcl', name: 'Potassium Chloride', formula: 'KCl', anhydrousMass: 74.551,
    hydrationForms: [{ label: 'Anhydrous', molarMass: 74.551 }],
    ions: [
      { ionId: 'potassium', fraction: 39.098 / 74.551 },
      { ionId: 'chloride',  fraction: 35.450 / 74.551 },
    ],
  },
  {
    id: 'mggly',
    name: 'Magnesium Glycinate',
    formula: 'Label-calibrated Mg bisglycinate',
    // The label is the product basis; the equal masses preserve the existing
    // salt-dose conversion while the elemental fractions come from the label.
    anhydrousMass: 172.42,
    hydrationForms: [
      { label: 'Label basis · 1 scoop (1.8 g, 210 mg Mg)', molarMass: 172.42 },
    ],
    ions: [
      { ionId: 'magnesium', fraction: MAGNESIUM_GLYCINATE_LABEL.elementalMagnesiumFraction },
    ],
    supplementalIons: [
      { ionId: 'glycinate', fraction: MAGNESIUM_GLYCINATE_LABEL.glycinateCarrierFraction },
    ],
  },
  {
    id: 'mgmalate',
    name: 'Magnesium Malate',
    formula: 'MgC₄H₄O₅',
    // Placeholder reference basis: one magnesium ion paired with one malate
    // anion. Hydration variants can be added once the product label is known.
    anhydrousMass: 156.376,
    hydrationForms: [
      { label: 'Anhydrous · reference basis', molarMass: 156.376 },
    ],
    ions: [
      { ionId: 'magnesium', fraction: 24.305 / 156.376 },
    ],
    supplementalIons: [
      { ionId: 'malate', fraction: 132.071 / 156.376 },
    ],
  },
  {
    id: 'mgoh2',
    name: 'Magnesium Hydroxide',
    formula: 'Mg(OH)₂ → Mg(HCO₃)₂',
    // Dose is the dry powder mass. The modeled bicarbonate includes CO₂
    // absorbed during carbonation: Mg(OH)₂ + 2CO₂ → Mg²⁺ + 2HCO₃⁻.
    anhydrousMass: 58.319,
    hydrationForms: [
      { label: 'Anhydrous powder', molarMass: 58.319 },
    ],
    defaultFormIdx: 0,
    ions: [
      { ionId: 'magnesium', fraction: 24.305 / 58.319 },
      { ionId: 'bicarbonate', fraction: (2 * 61.0168) / 58.319 },
    ],
  },
  {
    id: 'caco3',
    name: 'Calcium Carbonate',
    formula: 'CaCO₃ → Ca(HCO₃)₂',
    // Dose is the dry powder mass. The modeled bicarbonate includes CO₂
    // absorbed during carbonation: CaCO₃ + CO₂ + H₂O → Ca²⁺ + 2HCO₃⁻.
    anhydrousMass: 100.086,
    hydrationForms: [
      { label: 'Anhydrous powder', molarMass: 100.086 },
    ],
    defaultFormIdx: 0,
    ions: [
      { ionId: 'calcium', fraction: 40.078 / 100.086 },
      { ionId: 'bicarbonate', fraction: (2 * 61.0168) / 100.086 },
    ],
  },
];

export const WATERMANCER_SALT_ORDER = [
  'mgcl2',
  'cacl2',
  'nacl',
  'kcl',
  'mgso4',
  'caso4',
  'nahco3',
  'khco3',
  'calact',
  'mggly',
  'mgmalate',
  'mgcit',
  'cacit',
  'mgoh2',
  'caco3',
] as const;

/** Opt-in salts kept behind the meme-salts reveal control. */
export const MEME_SALT_IDS = new Set(['calact', 'mggly', 'mgmalate', 'mgoh2', 'caco3']);
/** The eight everyday salts every salt table shows; the rest sit behind "Show all salts" (owner, 2026-12-27). */
export const CORE_SALT_IDS: ReadonlySet<string> = new Set(['mgcl2', 'cacl2', 'nacl', 'kcl', 'mgso4', 'caso4', 'nahco3', 'khco3']);
/** Salts kept behind WaterMixer's separate specialty-salts reveal control. */
export const MIXER_MEME_SALT_IDS = new Set(['calact', 'mggly', 'mgoh2', 'caco3']);

export const ACTIVE_ION_IDS: IonId[] = [
  'sodium', 'potassium', 'magnesium', 'calcium', 'chloride', 'sulfate', 'bicarbonate', 'citrates',
];

// CaCO₃ equivalent: 50.04 / equivalent weight of ion
export const CACO3_FACTOR: Partial<Record<IonId, number>> = {
  magnesium: 4.118,
  calcium: 2.497,
  bicarbonate: 0.820,
  carbonate: 1.667,
};

export function classifyIon(ppm: number, ion: IonInfo): TrafficLevel;
export function classifyIon(ppm: number, ranges: IonRanges): TrafficLevel;
export function classifyIon(ppm: number, arg: IonInfo | IonRanges): TrafficLevel {
  const greenMax = 'greenMax' in arg ? arg.greenMax : 0;
  const yellowMax = 'yellowMax' in arg ? arg.yellowMax : 0;
  if (ppm < greenMax) return 'green';
  if (ppm <= yellowMax) return 'yellow';
  return 'red';
}

export function computeSaltMg(
  targetPpm: number, liters: number, hydrationMass: number, anhydrousMass: number,
): number {
  return targetPpm * liters * (hydrationMass / anhydrousMass);
}

export function computeSaltTargetPpm(
  massMg: number, liters: number, hydrationMass: number, anhydrousMass: number,
): number {
  if (!Number.isFinite(massMg) || !Number.isFinite(liters) || liters <= 0
    || !Number.isFinite(hydrationMass) || hydrationMass <= 0
    || !Number.isFinite(anhydrousMass) || anhydrousMass <= 0) {
    return 0;
  }
  return massMg * anhydrousMass / (liters * hydrationMass);
}

export function computeIonTotals(
  saltTargets: Record<string, number>,
  baseIons: Partial<Record<IonId, number>>,
  dilution: number,
): Record<IonId, number> {
  const totals = {} as Record<IonId, number>;
  for (const ion of IONS) totals[ion.id] = 0;
  for (const salt of SALTS) {
    const target = saltTargets[salt.id] || 0;
    for (const c of salt.ions) totals[c.ionId] += target * c.fraction;
  }
  for (const ion of IONS) totals[ion.id] += (baseIons[ion.id] || 0) * dilution;
  return totals;
}

/**
 * Return the total modeled mineral ppm added by one salt at its final-water
 * target. This is intentionally independent of hydration form and concentrate
 * strength: those affect the physical dose, while this value describes the
 * finished water.
 */
export function computeSaltIonPpmTotal(saltId: string, targetPpm: number): number {
  if (!Number.isFinite(targetPpm) || targetPpm <= 0) return 0;
  const ionTotals = computeIonTotals({ [saltId]: targetPpm }, {}, 1);
  return IONS.reduce((total, ion) => total + (ionTotals[ion.id] ?? 0), 0);
}

export function computeSupplementalIonTotals(
  saltTargets: Record<string, number>,
): Record<SupplementalIonId, number> {
  const totals = Object.fromEntries(
    SUPPLEMENTAL_IONS.map(ion => [ion.id, 0]),
  ) as Record<SupplementalIonId, number>;

  for (const salt of SALTS) {
    const target = saltTargets[salt.id] || 0;
    for (const contribution of salt.supplementalIons ?? []) {
      totals[contribution.ionId] += target * contribution.fraction;
    }
  }

  return totals;
}

/**
 * Return the sodium-chloride salt target needed to supply a sodium gap.
 * The result is expressed in ppm of NaCl, matching salt target units.
 */
export function computeNaClTargetForSodiumGap(sodiumGap: number): number {
  const sodiumFraction = SALTS
    .find(salt => salt.id === 'nacl')
    ?.ions.find(contribution => contribution.ionId === 'sodium')
    ?.fraction ?? 0;
  return sodiumGap > 0 && sodiumFraction > 0 ? sodiumGap / sodiumFraction : 0;
}

export interface IonOvershoot {
  id: IonId;
  amount: number;
}

/**
 * Find every modeled ion whose final concentration exceeds the original
 * salt-only recipe target. Zero-target ions are intentionally included so
 * unavoidable co-ions such as chloride are still reported.
 */
export function findIonOvershoots(
  actual: Partial<Record<IonId, number>>,
  target: Partial<Record<IonId, number>>,
  tolerance = 0.05,
): IonOvershoot[] {
  return IONS
    .map(({ id }) => ({
      id,
      amount: (actual[id] ?? 0) - (target[id] ?? 0),
    }))
    .filter(item => item.amount > tolerance);
}

/**
 * Find every modeled ion whose final concentration remains below a positive
 * salt-only recipe target. Zero-target ions are not underdosed by definition.
 */
export function findIonUnderdoses(
  actual: Partial<Record<IonId, number>>,
  target: Partial<Record<IonId, number>>,
  tolerance = 0.05,
): IonOvershoot[] {
  return IONS
    .map(({ id }) => ({
      id,
      amount: (target[id] ?? 0) - (actual[id] ?? 0),
    }))
    .filter(item => (target[item.id] ?? 0) > 0 && item.amount > tolerance);
}

export interface SaltRecipeEntry {
  target: string;
  formIdx: number;
  /** Published source value shown to users when the source uses GH/KH units. */
  sourceTarget?: string;
  sourceUnit?: 'salt-ppm' | 'gh-ppm-as-caco3' | 'kh-ppm-as-caco3';
}

export interface SourceRecipeAmount {
  label: string;
  amount: string;
}

export interface RecipeWaterSource {
  name: string;
  ions: Partial<Record<IonId, string>>;
  metadata: Partial<Record<'silica' | 'ph' | 'tds' | 'alkalinity', string>>;
  volumeMl: string;
  sourceLocalId?: string;
}

export interface RecipeWaterSources {
  liters: string;
  volumeUnit: 'liters' | 'gallons';
  mineralWaters: RecipeWaterSource[];
  additionWaters: RecipeWaterSource[];
  /**
   * The phone's "Water covers the recipe": true cuts the salts back by what the waters bring; false puts
   * them in as written, on top of the waters. Missing on older saves, which were made with it on.
   */
  waterCoversSalts?: boolean;
}

export interface SaltRecipe {
  id: string;
  name: string;
  salts: Record<string, SaltRecipeEntry>;
  /** Final source-water-plus-salt readings captured when the recipe was exported. */
  finishedWaterIons?: Partial<Record<IonId, number>>;
  finishedWaterMetadata?: Partial<Record<'silica' | 'ph' | 'tds' | 'alkalinity', number>>;
  /** Source waters and final volume needed to reproduce the exported mixture. */
  sourceWaters?: RecipeWaterSources;
  /** Public source metadata for recipes transcribed from external resources. */
  source?: string;
  sourceUrl?: string;
  attribution?: string;
  method?: string;
  notes?: string;
  conversion?: 'exact' | 'approximation';
  sourceAmounts?: SourceRecipeAmount[];
  /** Split stocks mode — absent/false means off */
  splitMode?: boolean;
  /** Per-group concentrate strengths (×N multiplier); absent means default (100 per group) */
  splitStrengths?: Record<string, number>;
  /** Per-group stock volumes in mL; absent means default ('500' per group) */
  splitMls?: Record<string, string>;
}

export const RECIPES: SaltRecipe[] = [
  {
    id: 'kimoi',
    name: 'Kimoi Water',
    source: 'Kimoi.coffee Resources',
    sourceUrl: 'https://kimoi.coffee/resources',
    attribution: 'Recipe credited to Kimoi.coffee',
    method: 'Water recipe',
    notes: 'Kimoi publishes GH/KH inputs per liter of distilled water. The calculator converts those source values into exact salt-target ppm for ion calculations and physical dosing.',
    conversion: 'exact',
    sourceAmounts: [
      { label: 'MgCl GH', amount: '10 ppm as CaCO₃' },
      { label: 'Epsom GH', amount: '5 ppm as CaCO₃' },
      { label: 'CaCl GH', amount: '10 ppm as CaCO₃' },
      { label: 'NaCl', amount: '10 ppm' },
      { label: 'Sodium bicarbonate KH', amount: '10 ppm as CaCO₃' },
      { label: 'Silica', amount: '6.6 mg' },
    ],
    salts: {
      mgcl2:  { target: '9.512', sourceTarget: '10', sourceUnit: 'gh-ppm-as-caco3', formIdx: 1 },
      mgso4:  { target: '6.013', sourceTarget: '5', sourceUnit: 'gh-ppm-as-caco3', formIdx: 1 },
      cacl2:  { target: '11.09', sourceTarget: '10', sourceUnit: 'gh-ppm-as-caco3', formIdx: 1 },
      nacl:   { target: '10',   sourceTarget: '10', sourceUnit: 'salt-ppm', formIdx: 0 },
      nahco3: { target: '16.79', sourceTarget: '10', sourceUnit: 'kh-ppm-as-caco3', formIdx: 0 },
    },
  },
  {
    id: 'terebat',
    name: 'Terebat Water',
    source: 'Kimoi.coffee Resources',
    sourceUrl: 'https://kimoi.coffee/resources',
    attribution: 'Recipe credited to Kimoi.coffee',
    method: 'Water recipe',
    notes: 'Kimoi publishes GH/KH inputs per liter of distilled water. The calculator converts those source values into exact salt-target ppm for ion calculations and physical dosing.',
    conversion: 'exact',
    sourceAmounts: [
      { label: 'MgCl GH', amount: '20 ppm as CaCO₃' },
      { label: 'NaCl', amount: '20 ppm' },
      { label: 'Sodium bicarbonate KH', amount: '6 ppm as CaCO₃' },
      { label: 'Silica', amount: '6.6 mg (optional)' },
    ],
    salts: {
      mgcl2:  { target: '19.024', sourceTarget: '20', sourceUnit: 'gh-ppm-as-caco3', formIdx: 1 },
      nacl:   { target: '20',   sourceTarget: '20', sourceUnit: 'salt-ppm', formIdx: 0 },
      nahco3: { target: '10.074', sourceTarget: '6', sourceUnit: 'kh-ppm-as-caco3', formIdx: 0 },
    },
  },
];

// ── Concentrate solubility & reaction checks ────────────────

/** Per-salt solubility limit in g/100mL water at ~20°C (anhydrous-equivalent). */
const SALT_SOLUBILITY_G_PER_100ML: Partial<Record<string, number>> = {
  mgso4:  35,
  mgcl2:  54,
  mgcit:  2,
  cacl2:  74.5,
  cacit:  0.085,
  nahco3: 9.6,
  khco3:  33,
  kcl:    34.2,
  nacl:   36,
};

/**
 * Grams of the chosen form that dissolve in 100 g of added water, from the anhydrous limit S (g per 100 g water).
 * A hydrate brings its own crystal water, which joins the solvent: x·f / (100 + x·(1 − f)) = S / 100, where f is
 * the anhydrous share of the hydrate's mass, so x = 100·S / (100·f − S·(1 − f)) (owner's pick, sweep 2, 2026-12-26).
 * When the crystal water alone could dissolve the salt (denominator ≤ 0), there is no practical limit.
 */
export function hydrateDissolvingLimitPer100GWater(anhydrousLimit: number, anhydrousMass: number, formMolarMass: number): number {
  const f = anhydrousMass / formMolarMass;
  if (!(f > 0) || f >= 1) return anhydrousLimit;
  const denominator = 100 * f - anhydrousLimit * (1 - f);
  return denominator > 0 ? (100 * anhydrousLimit) / denominator : Number.POSITIVE_INFINITY;
}

export function getSaltSolubilityLimitGPer100Ml(saltId: string, formIdx = 0): number | null {
  const salt = SALTS.find(item => item.id === saltId);
  const anhydrousLimit = SALT_SOLUBILITY_G_PER_100ML[saltId];
  if (!salt || anhydrousLimit == null) return null;
  const form = salt.hydrationForms[formIdx] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
  return form
    ? hydrateDissolvingLimitPer100GWater(anhydrousLimit, salt.anhydrousMass, form.molarMass)
    : anhydrousLimit;
}

/** Share of the saturated concentration a bottle may hold, so it stays dissolved in a cool cupboard. */
export const MASS_STOCK_SAFETY_FACTOR = 0.85;

export function getMassStockDissolvingLimit(saltId: string, formIdx = 0): {
  /** Grams of the chosen form that saturate 100 g of added water. */
  limitGPer100MlWater: number;
  /**
   * The most of the chosen form for 100 g of added water: 85% of the saturated concentration,
   * with a hydrate's crystal water counted as solvent, so every form gets the same headroom.
   */
  safeLimitGPer100GWater: number;
  safetyFactor: number;
  reliable: boolean;
} | null {
  const salt = SALTS.find(item => item.id === saltId);
  if (!salt) return null;
  const form = salt.hydrationForms[formIdx] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
  const inForm = (anhydrousLimit: number) => form
    ? hydrateDissolvingLimitPer100GWater(anhydrousLimit, salt.anhydrousMass, form.molarMass)
    : anhydrousLimit;
  // Trimagnesium dicitrate re-crystallises as a hydrate that dissolves to about 2% or less
  // (under 1 g/L for the nonahydrate), so only a precautionary ceiling can be given.
  if (saltId === 'mgcit') {
    return { limitGPer100MlWater: 2, safeLimitGPer100GWater: 2, safetyFactor: 1, reliable: false };
  }
  const reliableAnhydrousLimits: Partial<Record<string, number>> = {
    caso4: 0.17,
    calact: 4.6,
  };
  const reliableLimit = reliableAnhydrousLimits[saltId] ?? SALT_SOLUBILITY_G_PER_100ML[saltId];
  if (reliableLimit != null) {
    return {
      limitGPer100MlWater: inForm(reliableLimit),
      safeLimitGPer100GWater: inForm(reliableLimit * MASS_STOCK_SAFETY_FACTOR),
      safetyFactor: MASS_STOCK_SAFETY_FACTOR,
      reliable: true,
    };
  }
  if (saltId === 'mggly') {
    return { limitGPer100MlWater: 10, safeLimitGPer100GWater: 10, safetyFactor: 1, reliable: false };
  }
  if (saltId === 'mgmalate') {
    return { limitGPer100MlWater: 1, safeLimitGPer100GWater: 1, safetyFactor: 1, reliable: false };
  }
  return null;
}

export interface ConcentrateWarning {
  severity: 'error' | 'warning' | 'info';
  /** Display names of the salts involved (so the warning is specific). */
  saltNames: string[];
  /** User-facing message. */
  message: string;
  /** The maximum safe concentrate strength (if computable). */
  maxSafeStrength?: number;
}

export interface ConcentrateLimitingConstraint {
  kind: 'chemical' | 'dosing' | 'model-bound';
  maxSafeStrength: number;
  saltNames: string[];
  message: string;
}

/**
 * Check a concentrate recipe for precipitation/solubility risks.
 * @param strength - concentration multiplier (e.g. 50 = ×50)
 * @param saltTargetsBySaltId - map of salt.id → target ppm from the recipe
 * @returns sorted array of warnings (errors first, then severity)
 */
export function checkConcentrate(
  strength: number,
  saltTargetsBySaltId: Record<string, number>,
  formIdxBySaltId: Record<string, number> = {},
  stockVolumeMl = 1000,
): ConcentrateWarning[] {
  const warnings: ConcentrateWarning[] = [];

  if (
    !Number.isFinite(strength)
    || strength <= 1
    || !Number.isFinite(stockVolumeMl)
    || stockVolumeMl <= 0
  ) return warnings;
  if (Object.keys(saltTargetsBySaltId).length === 0) return warnings;
  const stockVolumeScale = 1000 / stockVolumeMl;

  // ── 1. Per-salt solubility check ─────────────────────────
  for (const salt of SALTS) {
    const target = saltTargetsBySaltId[salt.id] ?? 0;
    if (target <= 0) continue;
    const limit = SALT_SOLUBILITY_G_PER_100ML[salt.id];
    if (limit == null) continue;

    const selectedFormIdx = formIdxBySaltId[salt.id];
    const selectedForm = Number.isInteger(selectedFormIdx)
      ? salt.hydrationForms[selectedFormIdx] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0]
      : undefined;
    const hydrationFactor = selectedForm
      ? selectedForm.molarMass / salt.anhydrousMass
      : 1;
    // Physical hydrated-salt mass per liter of stock (mg/L). When no form
    // map is supplied, preserve the legacy anhydrous-equivalent behavior.
    const perLiterMg = target * strength * stockVolumeScale * hydrationFactor; // physical mg/L in stock
    // Convert to g/100mL  (1 mg/L = 0.0001 g/100mL)
    const gPer100mL = perLiterMg / 10_000;

    if (gPer100mL > limit) {
      // Compute max safe strength from this salt alone
      const maxForSalt = Math.floor((limit * 10_000) / (target * stockVolumeScale * hydrationFactor));
      warnings.push({
        severity: 'error',
        saltNames: [salt.name],
        message: `${salt.name} exceeds its solubility limit at ×${strength} (${gPer100mL.toFixed(2)} g/100mL, limit ~${limit} g/100mL) — max safe: ×${maxForSalt}`,
        maxSafeStrength: maxForSalt,
      });
    }
  }

  // ── 2. Reactive-pair checks (ion concentrations in stock) ──
  // Build a map of ion → total mM in the stock
  const ionMmolInStock: Partial<Record<IonId, number>> = {};
  const saltIonSources: Record<string, string[]> = {}; // ionId → salt names that provide it

  for (const salt of SALTS) {
    const target = saltTargetsBySaltId[salt.id] ?? 0;
    if (target <= 0) continue;
    for (const c of salt.ions) {
      // ppm (mg/L final) × fraction → mg/L of this ion in final
      // × strength → mg/L in stock
      // ÷ molar mass (g/mol) → mmol/L in stock
      const ionInfo = ION_MAP[c.ionId];
      if (!ionInfo) continue;
      const mgPerL_Stock = target * strength * stockVolumeScale * c.fraction;
      const mmolL = computeIonMmolPerL(c.ionId, mgPerL_Stock);
      if (mmolL <= 0) continue;
      ionMmolInStock[c.ionId] = (ionMmolInStock[c.ionId] ?? 0) + mmolL;
      if (!saltIonSources[c.ionId]) saltIonSources[c.ionId] = [];
      if (!saltIonSources[c.ionId]!.includes(salt.name)) {
        saltIonSources[c.ionId]!.push(salt.name);
      }
    }
  }

  // Helpers
  const mM = (id: IonId) => ionMmolInStock[id] ?? 0;
  const sources = (id: IonId) => saltIonSources[id] ?? [];

  // Ca²⁺ + SO₄²⁻ → gypsum (CaSO₄), Ksp ≈ 2.4e-5 → ~15 mM
  if (mM('calcium') > 1 && mM('sulfate') > 1) {
    const ca = mM('calcium'), so4 = mM('sulfate');
    const product = ca * so4; // mM² → (mmol/L)²
    // CaSO₄ solubility ~4.9 mM (as Ca or SO₄) in water, ~15 mmol/L total
    // Actually in pure water CaSO₄ solubility is ~15 mM, so [Ca²⁺][SO₄²⁻] limit ≈ 225 mM²
    const limitMmSq = 225; // ~15² for gypsum
    if (product > limitMmSq) {
      const maxStrength = Math.floor(strength * Math.sqrt(limitMmSq / product));
      const names = [...new Set([...sources('calcium'), ...sources('sulfate')])];
      warnings.push({
        severity: 'error',
        saltNames: names,
        message: `${names.join(' + ')} — calcium and sulfate may form gypsum (CaSO₄) at ×${strength}. Max safe: ×${Math.max(maxStrength, 1)}`,
        maxSafeStrength: Math.max(maxStrength, 1),
      });
    }
  }

  // Ca²⁺ + citrate³⁻ → calcium citrate (very low solubility, Ksp ~2.3e-18)
  // Rough: ~0.4 mM limit for Ca in presence of citrate
  if (mM('calcium') > 0.01 && mM('citrates') > 0.01) {
    const ca = mM('calcium'), cit = mM('citrates');
    // Ca₃(Cit)₂ → 3Ca²⁺ + 2Cit³⁻ . Ksp = [Ca]³[Cit]²
    // Very roughly, [Ca] limit ≈ 0.4 mM when [Cit] ≈ 0.4 mM
    // Estimate: Ca * Cit / 200 > 1 means risk
    const risk = (ca * cit) / 200;
    if (risk > 1) {
      const maxStrength = Math.floor(strength / Math.cbrt(risk));
      const names = [...new Set([...sources('calcium'), ...sources('citrates')])];
      warnings.push({
        severity: 'error',
        saltNames: names,
        message: `${names.join(' + ')} — calcium and citrate may form calcium citrate precipitate at ×${strength}. Max safe: ×${Math.max(maxStrength, 1)}`,
        maxSafeStrength: Math.max(maxStrength, 1),
      });
    }
  }

  // Ca²⁺ + CO₃²⁻ → calcite (very low solubility)
  if (mM('calcium') > 0.001 && mM('carbonate') > 0.001) {
    const ca = mM('calcium'), co3 = mM('carbonate');
    if (ca * co3 > 0.04) { // Ksp ~3.3e-9 → ~0.06 mM for each
      const maxStrength = Math.floor(strength * Math.sqrt(0.04 / (ca * co3)));
      const names = [...new Set([...sources('calcium'), ...sources('carbonate')])];
      warnings.push({
        severity: 'error',
        saltNames: names,
        message: `${names.join(' + ')} — calcium and carbonate may form CaCO₃ (calcite) at ×${strength}. Max safe: ×${Math.max(maxStrength, 1)}`,
        maxSafeStrength: Math.max(maxStrength, 1),
      });
    }
  }

  // Mg²⁺ + CO₃²⁻ → MgCO₃
  if (mM('magnesium') > 0.01 && mM('carbonate') > 0.01) {
    const mg = mM('magnesium'), co3 = mM('carbonate');
    if (mg * co3 > 3) { // Ksp ~6.8e-6 → ~2.6 mM
      const maxStrength = Math.floor(strength * Math.sqrt(3 / (mg * co3)));
      const names = [...new Set([...sources('magnesium'), ...sources('carbonate')])];
      warnings.push({
        severity: 'error',
        saltNames: names,
        message: `${names.join(' + ')} — magnesium and carbonate may form MgCO₃ at ×${strength}. Max safe: ×${Math.max(maxStrength, 1)}`,
        maxSafeStrength: Math.max(maxStrength, 1),
      });
    }
  }

  // --- Mg + bicarbonate → high pH risk (Mg(OH)₂)
  if (mM('magnesium') > 0.1 && mM('bicarbonate') > 1) {
    const mg = mM('magnesium'), hco3 = mM('bicarbonate');
    if (hco3 > 10 && mg > 1) {
      const names = [...new Set([...sources('magnesium'), ...sources('bicarbonate')])];
      warnings.push({
        severity: 'warning',
        saltNames: names,
        message: `${names.join(' + ')} — high bicarbonate in a concentrate raises pH and may cause Mg(OH)₂ precipitation. Consider separate alkalinity and hardness stocks.`,
      });
    }
  }

  // ── 3. Measurement precision warning at high × ─────────
  if (strength >= 150) {
    const ppmShift = +(0.5 / (1000 / strength) * 100).toFixed(1);
    warnings.push({
      severity: 'info',
      saltNames: [],
      message: `At ×${strength}, each 0.5 mL dosing error shifts targets by ~${ppmShift}%. Consider a lower strength (×50–×100 gives ${(1000 / 50).toFixed(0)}–${(1000 / 100).toFixed(0)} mL/L) for better accuracy.`,
    });
  }

  // ── 4. Total TDS check ──────────────────────────────
  let totalMgPerL = 0;
  for (const salt of SALTS) {
    const target = saltTargetsBySaltId[salt.id] ?? 0;
    if (target <= 0) continue;
    totalMgPerL += target * strength;
  }
  const totalGperL = totalMgPerL / 1000;
  if (totalGperL > 15) {
    warnings.push({
      severity: 'warning',
      saltNames: [],
      message: `Total dissolved solids at ×${strength} (~${totalGperL.toFixed(0)} g/L) — may dissolve slowly or require heat. A weaker stock will mix more readily.`,
    });
  }

  // ── 5. Stock separation recommendation ──────────────
  const hasBicarb = Object.keys(saltTargetsBySaltId).some(id =>
    (id === 'nahco3' || id === 'khco3') && (saltTargetsBySaltId[id] ?? 0) > 0
  );
  const hasCalciumCitrate = (saltTargetsBySaltId['cacit'] ?? 0) > 0;
  const hasOtherCaMg = Object.keys(saltTargetsBySaltId).some(id => {
    if ((saltTargetsBySaltId[id] ?? 0) <= 0) return false;
    if (id === 'cacit' || id === 'nahco3' || id === 'khco3' || id === 'nacl') return false;
    return true;
  });

  if (hasBicarb && hasOtherCaMg) {
    warnings.push({
      severity: 'info',
      saltNames: [],
      message: `For safety, prepare at least 2 separate stocks: combine all Ca/Mg salts (except Calcium Citrate) in one, and Sodium/Potassium Bicarbonate in another. Mix into the final brew water separately.`,
    });
  }
  if (hasCalciumCitrate) {
    const others = Object.keys(saltTargetsBySaltId).filter(id =>
      id !== 'cacit' && (saltTargetsBySaltId[id] ?? 0) > 0
    );
    if (others.length > 0) {
      warnings.push({
        severity: 'info',
        saltNames: ['Calcium Citrate'],
        message: `Calcium Citrate has very low solubility and should be kept as a separate stock from all other salts.`,
      });
    }
  }

  // Sort: errors first, then warnings, then info
  const order = { error: 0, warning: 1, info: 2 };
  warnings.sort((a, b) => order[a.severity] - order[b.severity]);

  return warnings;
}

export const ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH = 500;
export const ALL_IN_ONE_CONCENTRATE_SAFETY_FACTOR = 0.85;

export const CONCENTRATE_MINIMUM_DOSE_LITERS = 0.1;
export const CONCENTRATE_MINIMUM_WHOLE_DROPS = 1;

export type ConcentrateDosingOptions = {
  /** Minimum final-water volume for which a whole-drop dose must be possible. */
  minimumFinalLiters?: number;
  /** Active dropper calibration used to convert stock volume to drops. */
  dropsPerMl?: number;
  /** Minimum whole drops required at the minimum final-water volume. */
  minimumDrops?: number;
  /** Selected stock bottle volume used to convert strength into dose volume. */
  stockVolumeMl?: number;
};

/**
 * Return the strongest multiplier that still allows a whole-drop dose at the
 * minimum supported final-water volume.
 *
 * A recipe stock uses stockVolumeMl / strength mL per liter of final water, so the
 * number of drops for a batch is:
 *   stockVolumeMl / strength × finalLiters × dropsPerMl
 *
 * This is deliberately a separate constraint from solubility. It prevents an
 * otherwise safe stock from requiring a fractional drop for a 100 mL+ batch.
 */
export function findWholeDropDosingStrengthCeiling(
  {
    minimumFinalLiters = CONCENTRATE_MINIMUM_DOSE_LITERS,
    dropsPerMl = 20,
    minimumDrops = CONCENTRATE_MINIMUM_WHOLE_DROPS,
    stockVolumeMl = 1000,
  }: ConcentrateDosingOptions = {},
): number {
  if (
    !Number.isFinite(minimumFinalLiters)
    || minimumFinalLiters <= 0
    || !Number.isFinite(dropsPerMl)
    || dropsPerMl <= 0
    || !Number.isFinite(minimumDrops)
    || minimumDrops <= 0
    || !Number.isFinite(stockVolumeMl)
    || stockVolumeMl <= 0
  ) {
    return 1;
  }
  return Math.max(
    1,
    Math.floor((stockVolumeMl * minimumFinalLiters * dropsPerMl) / minimumDrops),
  );
}

/**
 * Find the strongest single-stock multiplier that passes the concentrate
 * safety checks and can be dosed in whole drops. Informational precision notes
 * are allowed; chemical errors and warnings disqualify a strength.
 */
export function findStrongestSafeConcentrateStrength(
  saltTargetsBySaltId: Record<string, number>,
  maxStrength = ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH,
  formIdxBySaltId: Record<string, number> = {},
  dosingOptions: ConcentrateDosingOptions = {},
  chemicalStockVolumeMl = dosingOptions.stockVolumeMl ?? 1000,
): number {
  const hasActiveTarget = Object.values(saltTargetsBySaltId).some(
    target => Number.isFinite(target) && target > 0,
  );
  const chemicalUpperBound = Math.max(1, Math.floor(maxStrength));
  const dosingUpperBound = findWholeDropDosingStrengthCeiling(dosingOptions);
  const upperBound = Math.min(chemicalUpperBound, dosingUpperBound);
  if (!hasActiveTarget || upperBound <= 1) return 1;

  const isSafe = (strength: number) =>
    checkConcentrate(strength, saltTargetsBySaltId, formIdxBySaltId, chemicalStockVolumeMl)
      .every(warning => warning.severity !== 'error');

  if (isSafe(upperBound)) return upperBound;

  let low = 1;
  let high = upperBound;
  while (low < high) {
    const midpoint = Math.ceil((low + high) / 2);
    if (isSafe(midpoint)) {
      low = midpoint;
    } else {
      high = midpoint - 1;
    }
  }
  return low;
}

/**
 * Recommend a deliberately conservative all-in-one strength.
 *
 * Unlike the general stock ceiling, an all-in-one stock treats precipitation
 * and high-solids warnings as limiting conditions because every active salt
 * must remain stable together. The recommendation then backs off from the
 * first modeled concern to leave room for temperature, mixing, and ingredient
 * variation. Informational dosing notes do not lower the recommendation.
 */
export function findRecommendedAllInOneConcentrateStrength(
  saltTargetsBySaltId: Record<string, number>,
  maxStrength = ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH,
  formIdxBySaltId: Record<string, number> = {},
  dosingOptions: ConcentrateDosingOptions = {},
): number {
  const hasActiveTarget = Object.values(saltTargetsBySaltId).some(
    target => Number.isFinite(target) && target > 0,
  );
  if (!hasActiveTarget) return 1;

  const upperBound = Math.min(
    Math.max(1, Math.floor(maxStrength)),
    findWholeDropDosingStrengthCeiling(dosingOptions),
  );
  const stockVolumeMl = dosingOptions.stockVolumeMl ?? 1000;
  const hasModeledConcern = (strength: number) =>
    checkConcentrate(strength, saltTargetsBySaltId, formIdxBySaltId, stockVolumeMl)
      .some(warning => warning.severity === 'error' || warning.severity === 'warning');

  let low = 1;
  let high = upperBound;
  while (low < high) {
    const midpoint = Math.ceil((low + high) / 2);
    if (hasModeledConcern(midpoint)) {
      high = midpoint - 1;
    } else {
      low = midpoint;
    }
  }

  const concernFreeStrength = low;
  if (concernFreeStrength <= 1) return 1;
  return Math.max(
    1,
    Math.floor(concernFreeStrength * ALL_IN_ONE_CONCENTRATE_SAFETY_FACTOR),
  );
}

/**
 * Explain what limits an all-in-one stock. A result at the documented search
 * bound is intentionally called model-bound rather than "unlimited".
 */
export function findConcentrateLimitingConstraint(
  saltTargetsBySaltId: Record<string, number>,
  formIdxBySaltId: Record<string, number> = {},
  maxStrength = ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH,
  dosingOptions: ConcentrateDosingOptions = {},
): ConcentrateLimitingConstraint {
  const chemicalUpperBound = Math.max(1, Math.floor(maxStrength));
  const dosingUpperBound = findWholeDropDosingStrengthCeiling(dosingOptions);
  const upperBound = Math.min(chemicalUpperBound, dosingUpperBound);
  const chemicalSafeStrength = findStrongestSafeConcentrateStrength(
    saltTargetsBySaltId,
    chemicalUpperBound,
    formIdxBySaltId,
    {},
    dosingOptions.stockVolumeMl ?? 1000,
  );
  const maxSafeStrength = findStrongestSafeConcentrateStrength(
    saltTargetsBySaltId,
    chemicalUpperBound,
    formIdxBySaltId,
    dosingOptions,
  );
  const hasActiveTarget = Object.values(saltTargetsBySaltId).some(
    target => Number.isFinite(target) && target > 0,
  );

  if (
    hasActiveTarget
    && dosingUpperBound < chemicalUpperBound
    && maxSafeStrength < chemicalSafeStrength
  ) {
    return {
      kind: 'dosing',
      maxSafeStrength,
      saltNames: [],
      message: `Whole-drop dosing sets the current ceiling at ×${dosingUpperBound}: at least ${dosingOptions.minimumDrops ?? CONCENTRATE_MINIMUM_WHOLE_DROPS} drop is available for a ${((dosingOptions.minimumFinalLiters ?? CONCENTRATE_MINIMUM_DOSE_LITERS) * 1000).toFixed(0)} mL batch.`,
    };
  }

  if (!hasActiveTarget || maxSafeStrength >= upperBound) {
    return {
      kind: 'model-bound',
      maxSafeStrength,
      saltNames: [],
      message: `No modeled chemical limit was reached before the current model ceiling of ×${upperBound}.`,
    };
  }

  const limitingWarning = checkConcentrate(
    maxSafeStrength + 1,
    saltTargetsBySaltId,
    formIdxBySaltId,
    dosingOptions.stockVolumeMl ?? 1000,
  ).find(warning => warning.severity === 'error');
  return {
    kind: 'chemical',
    maxSafeStrength,
    saltNames: limitingWarning?.saltNames ?? [],
    message: limitingWarning?.message
      ?? `A modeled chemical limit sets the maximum safe strength at ×${maxSafeStrength}.`,
  };
}

// ── Stock splitting ──────────────────────────────────────

export interface StockGroup {
  id: 'hardness' | 'alkalinity' | 'citrate';
  name: string;
  saltIds: string[];
  color: 'sky' | 'violet' | 'amber';
}

/**
 * Split active salts into compatible stock groups for safe concentrate mixing.
 * Only returns groups that contain at least one active salt.
 *
 * Groups:
 *   hardness  — Ca/Mg salts without citrate (CaCl₂, MgCl₂, MgSO₄, NaCl, …)
 *   alkalinity — bicarbonate/carbonate salts (NaHCO₃, KHCO₃)
 *   citrate   — citrate-containing salts (Ca citrate, Mg citrate)
 */
export function splitIntoStockGroups(
  saltTargets: Record<string, number>,
): StockGroup[] {
  const ALKALINITY = new Set(['nahco3', 'khco3']);
  const CITRATE    = new Set(['cacit', 'mgcit']);

  const groups: StockGroup[] = [
    { id: 'hardness',   name: 'Hardness Stock',  saltIds: [], color: 'sky' },
    { id: 'alkalinity', name: 'Alkalinity Stock', saltIds: [], color: 'violet' },
    { id: 'citrate',    name: 'Citrate Stock',    saltIds: [], color: 'amber' },
  ];

  for (const salt of SALTS) {
    const target = saltTargets[salt.id] ?? 0;
    if (target <= 0) continue;
    if (ALKALINITY.has(salt.id))   groups[1].saltIds.push(salt.id);
    else if (CITRATE.has(salt.id)) groups[2].saltIds.push(salt.id);
    else                           groups[0].saltIds.push(salt.id);
  }

  return groups.filter(g => g.saltIds.length > 0);
}

export function computeGH(totals: Record<IonId, number>): number {
  return totals.magnesium * (CACO3_FACTOR.magnesium ?? 0)
       + totals.calcium   * (CACO3_FACTOR.calcium ?? 0);
}

export function computeKH(totals: Partial<Record<IonId, number>>): number {
  return (totals.bicarbonate ?? 0) * (CACO3_FACTOR.bicarbonate ?? 0)
       + (totals.carbonate ?? 0) * (CACO3_FACTOR.carbonate ?? 0);
}
