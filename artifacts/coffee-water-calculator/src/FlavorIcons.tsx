import type { ReactNode } from 'react';

// Small line drawings for the grading card's flavor families, their words and the defects,
// drawn in the chip's own color (owner, 2026-12-27: "floral would have a flower, berry a berry").
const soft = { fill: 'currentColor', fillOpacity: 0.2 } as const;
const dot = { strokeWidth: 2.4 } as const;

const flower = (
  <>
    {[0, 72, 144, 216, 288].map(angle => (
      <ellipse key={angle} cx="12" cy="6.6" rx="2.6" ry="3.6" transform={`rotate(${angle} 12 12)`} {...soft} />
    ))}
    <circle cx="12" cy="12" r="2" fill="currentColor" fillOpacity={0.45} />
  </>
);

const FLAVOR_ICONS: Record<string, ReactNode> = {
  // Families
  floral: flower,
  // A pair of cherries on one stem.
  fruity: (
    <>
      <circle cx="7.5" cy="16.5" r="3.5" {...soft} />
      <circle cx="16" cy="17" r="3.5" {...soft} />
      <path d="M7.5 13c.6-4 2.6-7 5.5-9M16 13.5c-.4-4-1.4-7-3-9.5" />
      <path d="M13 4c1.6-1.1 3.6-1.1 5.2 0-1.6 1.5-3.6 1.5-5.2 0z" {...soft} />
    </>
  ),
  // A wine glass: winey, boozy, fermented.
  'sour-fermented': (
    <>
      <path d="M7.5 3.5h9l-.4 5a4.1 4.1 0 0 1-8.2 0z" {...soft} />
      <path d="M12 12.6v7M8.5 20.5h7" />
    </>
  ),
  // A leaf.
  'green-vegetative': (
    <>
      <path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15z" {...soft} />
      <path d="M5 19c4-4 7-7 10.5-10.5" />
    </>
  ),
  // Aroma rising in three wavy lines.
  other: (
    <path d="M7 20.5c-2-3 2-5 0-8.2s2-5 0-8.3M12 20.5c-2-3 2-5 0-8.2s2-5 0-8.3M17 20.5c-2-3 2-5 0-8.2s2-5 0-8.3" />
  ),
  // A coffee bean.
  roasted: (
    <>
      <ellipse cx="12" cy="12" rx="6" ry="8.5" transform="rotate(35 12 12)" {...soft} />
      <path d="M7.6 16.6c3-1.6 2.6-4.6 4.2-6.6s3-2.1 4.4-3.6" />
    </>
  ),
  // An almond.
  'nutty-cocoa': (
    <>
      <path d="M12 3c4 3 6 7 6 10.5a6 6 0 0 1-12 0C6 10 8 6 12 3z" {...soft} />
      <path d="M12 7c-1.5 2.5-2 5-1.4 8" />
    </>
  ),
  // A mortar and pestle.
  spice: (
    <>
      <path d="M4 11h16a8 7 0 0 1-16 0z" {...soft} />
      <path d="M13 11l5-7.4a1.4 1.4 0 0 1 2.3 1.6L15.6 11" />
      <path d="M8.5 21h7" />
    </>
  ),
  // A lollipop.
  sweet: (
    <>
      <circle cx="12" cy="9" r="6" {...soft} />
      <path d="M12 15v6.5" />
      <path d="M9.4 9a2.6 2.6 0 1 1 2.6 2.6 1.3 1.3 0 0 1 0-2.6" />
    </>
  ),

  // Floral words
  // A tulip.
  flowers: (
    <>
      <path d="M12 21v-8" />
      <path d="M7 4.5l2.5 2.5L12 3.5l2.5 3.5L17 4.5V9a5 5 0 0 1-10 0z" {...soft} />
      <path d="M12 18c-2-2-4.5-2.2-6-1.6M12 18c2-2 4.5-2.2 6-1.6" />
    </>
  ),
  // A cup with a tea bag tag.
  tea: (
    <>
      <path d="M5 9.5h11V14a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" {...soft} />
      <path d="M16 11h1.2a2 2 0 0 1 0 4H16" />
      <path d="M10.5 9.5V5.5" />
      <rect x="9" y="3" width="3" height="2.5" rx=".5" />
      <path d="M4 21.5h14" />
    </>
  ),

  // Fruity words
  // A raspberry: drupelets under a little crown.
  berry: (
    <>
      <path d="M9 5.6c1-1.6 2-2.1 3-2.1s2 .5 3 2.1" />
      {[[10, 8.6], [14, 8.6], [8, 12.2], [12, 12.2], [16, 12.2], [10, 15.8], [14, 15.8], [12, 19.2]].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2" {...soft} />
      ))}
    </>
  ),
  // A wrinkled raisin.
  'dried-fruit': (
    <>
      <path d="M7 8c2-3 8-3 10 0s2 9-1 11-8 2-10-1-1-7 1-10z" {...soft} />
      <path d="M9.5 10c1 1 2 1 3 0M10 14c1.2.8 2.8.8 4 0M11.5 17.3h2" />
    </>
  ),
  // A citrus slice.
  'citrus-fruit': (
    <>
      <circle cx="12" cy="12" r="8.5" {...soft} />
      <circle cx="12" cy="12" r="6.3" />
      <path d="M12 5.7v12.6M5.7 12h12.6M7.5 7.5l9 9M16.5 7.5l-9 9" />
    </>
  ),
  // A peach with its crease and a leaf.
  'stone-fruit': (
    <>
      <path d="M12 7.5c-4-2.5-8.5.5-8 5.5.5 5 4.5 8 8 8s7.5-3 8-8c.5-5-4-8-8-5.5z" {...soft} />
      <path d="M12 7.5c-1 3-1 7 0 13" />
      <path d="M12 7.5c.5-2 2-3.5 4-4-.3 2-1.8 3.5-4 4z" />
    </>
  ),
  // A pineapple.
  'tropical-fruit': (
    <>
      <path d="M12 8.5c-1-2-3-3.5-5-3.5 1.5 1 2.5 2.5 3 3.5M12 8.5c1-2 3-3.5 5-3.5-1.5 1-2.5 2.5-3 3.5M12 8.5V3.5" />
      <ellipse cx="12" cy="15" rx="5" ry="6.3" {...soft} />
      <path d="M8.2 12l7.6 6M15.8 12l-7.6 6" />
    </>
  ),
  // A melon slice with seeds.
  melon: (
    <>
      <path d="M3 9.5a9 9 0 0 0 18 0z" {...soft} />
      <path d="M5.6 9.5a6.4 6.4 0 0 0 12.8 0" />
      <path d="M9 12.5v.1M12 14v.1M15 12.5v.1" {...dot} />
    </>
  ),
  // An apple.
  'orchard-fruit': (
    <>
      <path d="M12 7.5c-2-1.5-7-1.5-7.5 3.5-.4 4.5 2.5 9.5 5 9.5 1.2 0 1.7-.6 2.5-.6s1.3.6 2.5.6c2.5 0 5.4-5 5-9.5C19 6 14 6 12 7.5z" {...soft} />
      <path d="M12 7.5c0-2 .5-3.5 1.5-4.5" />
      <path d="M13.5 5c1.5-1.5 3.5-1.5 4.5-1-.5 1.5-2.5 2.3-4.5 1z" />
    </>
  ),
  // A bumpy lychee on its stem.
  'asian-fruit': (
    <>
      <circle cx="12" cy="13.5" r="7" {...soft} />
      <path d="M12 6.5V4c1-1 2.5-1 3.5-.5" />
      <path d="M9 11v.1M12 10v.1M15 11v.1M10 14v.1M14 14v.1M12 17v.1M8.5 16.5v.1M15.5 16.5v.1" strokeWidth={2.2} />
    </>
  ),
  // A passion fruit cut in half.
  'latin-fruit': (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="6" {...soft} />
      <path d="M10 10v.1M14 10v.1M12 12.5v.1M9.5 14v.1M14.5 14v.1M12 9v.1" {...dot} />
    </>
  ),
  // A bunch of grapes.
  'other-fruit': (
    <>
      <path d="M12 6V3M12 4.5c1.5-1.5 3.5-1.5 5-.5" />
      {[[8, 8.5], [12, 8.5], [16, 8.5], [10, 12.2], [14, 12.2], [12, 15.9], [8, 12.2], [16, 12.2], [12, 19.5]].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2" {...soft} />
      ))}
    </>
  ),
  // A jar of jam.
  'cooked-fruit': (
    <>
      <rect x="6" y="8" width="12" height="12.5" rx="2" {...soft} />
      <path d="M5.5 5h13v3h-13z" />
      <path d="M9 13.5c1-1 2-1 3 0s2 1 3 0" />
    </>
  ),

  // Sour and fermented words
  // A lemon.
  sour: (
    <>
      <ellipse cx="12" cy="12" rx="7.5" ry="5.5" transform="rotate(-35 12 12)" {...soft} />
      <path d="M17.6 5.4l1.6-1.6M6.4 18.6l-1.6 1.6" />
    </>
  ),
  // A jar with bubbles rising.
  fermented: (
    <>
      <path d="M7 7.5h10v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" {...soft} />
      <path d="M6.5 4.5h11v3h-11z" />
      <circle cx="10.5" cy="16" r="1.2" />
      <circle cx="13.5" cy="12.5" r="1" />
      <circle cx="11.5" cy="10.5" r=".7" />
    </>
  ),

  // Green and vegetative words
  // A sprig of herbs.
  herbal: (
    <>
      <path d="M12 21V6" />
      <path d="M12 9c-2.5 0-4.5-1.5-5-4 2.5 0 4.5 1.5 5 4zM12 9c2.5 0 4.5-1.5 5-4-2.5 0-4.5 1.5-5 4zM12 14c-2.5 0-4.5-1.5-5-4 2.5 0 4.5 1.5 5 4zM12 14c2.5 0 4.5-1.5 5-4-2.5 0-4.5 1.5-5 4z" {...soft} />
    </>
  ),
  // A sprout.
  'fresh-green': (
    <>
      <path d="M12 21v-8" />
      <path d="M12 13c-4 0-7-3-7-7 4 0 7 3 7 7zM12 15.5c3.5 0 6-2.5 6-6-3.5 0-6 2.5-6 6z" {...soft} />
    </>
  ),
  // A pea pod.
  vegetable: (
    <>
      <path d="M4 15c3-6 10-10 16-10-1 6-7 12-13 13-2 .3-3.5-1-3-3z" {...soft} />
      <circle cx="9" cy="13.5" r="1.6" />
      <circle cx="12.5" cy="10.8" r="1.6" />
      <circle cx="16" cy="8.3" r="1.6" />
    </>
  ),
  // A sheaf of hay.
  'hay-beany': (
    <>
      <path d="M8 21l2-9M12 21V12M16 21l-2-9" />
      <path d="M6.5 12h11" strokeWidth={2.4} />
      <path d="M10 12L7 4M12 12V3.5M14 12l3-8" />
    </>
  ),

  // Other words
  // A flask.
  chemical: (
    <>
      <path d="M9.5 3.5h5M10.5 3.5V9L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2l-5.5-10V3.5" />
      <path d="M7.4 15h9.2l2.4 4a1.5 1.5 0 0 1-1.3 2H6.3A1.5 1.5 0 0 1 5 19z" fill="currentColor" fillOpacity={0.3} stroke="none" />
    </>
  ),
  // A mushroom.
  'musty-earthy': (
    <>
      <path d="M3.5 12a8.5 7 0 0 1 17 0z" {...soft} />
      <path d="M9.5 12v6.5a2.5 2.5 0 0 0 5 0V12" />
      <path d="M8 8.6v.1M12 6.6v.1M15.6 8.6v.1" {...dot} />
    </>
  ),
  // A log, end on.
  woody: (
    <>
      <path d="M17 7H7a3.5 5 0 0 0 0 10h10" />
      <ellipse cx="17" cy="12" rx="3.5" ry="5" {...soft} />
      <ellipse cx="17" cy="12" rx="1.3" ry="2" />
    </>
  ),

  // Roasted words
  // An ear of wheat.
  cereal: (
    <>
      <path d="M12 21.5V5" />
      <path d="M12 8c-2 0-3.5-1.5-3.5-3.5 2 0 3.5 1.5 3.5 3.5zM12 8c2 0 3.5-1.5 3.5-3.5-2 0-3.5 1.5-3.5 3.5zM12 12.5c-2 0-3.5-1.5-3.5-3.5 2 0 3.5 1.5 3.5 3.5zM12 12.5c2 0 3.5-1.5 3.5-3.5-2 0-3.5 1.5-3.5 3.5zM12 17c-2 0-3.5-1.5-3.5-3.5 2 0 3.5 1.5 3.5 3.5zM12 17c2 0 3.5-1.5 3.5-3.5-2 0-3.5 1.5-3.5 3.5z" {...soft} />
    </>
  ),
  // A flame.
  burnt: (
    <>
      <path d="M12 21c-4 0-6.5-2.8-6.5-6.3 0-3.7 3-5.4 3.5-9.2 2 1.2 3 3 3 4.7 1-1 1.5-2.3 1.5-3.7 2.8 2 5 5 5 8.2 0 3.5-2.5 6.3-6.5 6.3z" {...soft} />
      <path d="M12 21c-1.7 0-2.8-1.2-2.8-2.8 0-1.8 1.4-2.5 2.3-4 1.6 1.2 3.3 2.4 3.3 4 0 1.6-1.1 2.8-2.8 2.8z" />
    </>
  ),
  // A pipe with a wisp of smoke.
  tobacco: (
    <>
      <path d="M13 9.5h6V14a3 3 0 0 1-6 0z" {...soft} />
      <path d="M13 12.5H8c-2 0-3.5-.8-4.5-2" />
      <path d="M15 7c-.5-1 .5-1.5 0-2.5M17.5 7c-.5-1 .5-1.5 0-2.5" />
    </>
  ),

  // Nutty and cocoa words
  // An acorn.
  nutty: (
    <>
      <path d="M5.5 10.5h13a6.5 7.5 0 0 1-13 0z" {...soft} />
      <path d="M5 10.5c0-3 3-4.5 7-4.5s7 1.5 7 4.5z" fill="currentColor" fillOpacity={0.35} />
      <path d="M12 6V3.5" />
    </>
  ),
  // A bar of chocolate.
  cocoa: (
    <>
      <rect x="6" y="3.5" width="12" height="17" rx="1.5" {...soft} />
      <path d="M6 9.2h12M6 14.8h12M12 3.5v17" />
    </>
  ),

  // Spice words
  // Two cinnamon sticks.
  'brown-spice': (
    <>
      <rect x="3" y="7.2" width="18" height="3.8" rx="1.9" transform="rotate(-20 12 9.1)" {...soft} />
      <rect x="3" y="13" width="18" height="3.8" rx="1.9" transform="rotate(-20 12 14.9)" {...soft} />
    </>
  ),
  // Peppercorns.
  pepper: (
    <>
      <circle cx="8" cy="9" r="3" {...soft} />
      <circle cx="15.5" cy="8" r="2.6" {...soft} />
      <circle cx="11.5" cy="15.5" r="3.2" {...soft} />
      <circle cx="17.5" cy="15.2" r="2.2" {...soft} />
    </>
  ),
  // A star anise.
  'aromatic-spice': (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map(angle => (
        <path key={angle} d="M12 12l-1.6-6.2a1.6 1.6 0 0 1 3.2 0z" transform={`rotate(${angle} 12 12)`} {...soft} />
      ))}
      <circle cx="12" cy="12" r="1.3" />
    </>
  ),

  // Sweet words
  // A vanilla pod with its flower.
  vanilla: (
    <>
      <path d="M5 20.5c3-5 8-11 14-16" strokeWidth={3.4} strokeOpacity={0.3} />
      <path d="M5 20.5c3-5 8-11 14-16" />
      <circle cx="6.5" cy="7" r="1.2" fill="currentColor" fillOpacity={0.45} />
      <path d="M6.5 5.8V3.5M7.6 7.4l2.1.9M5.4 7.4l-2.1.9" />
    </>
  ),
  // Two sugar cubes.
  'brown-sugar': (
    <>
      <path d="M3.5 13l4.5-2.3 4.5 2.3v5l-4.5 2.3-4.5-2.3z" {...soft} />
      <path d="M3.5 13L8 15.3l4.5-2.3M8 15.3v5" />
      <path d="M11.5 7l4.5-2.3L20.5 7v5L16 14.3 11.5 12z" {...soft} />
      <path d="M11.5 7L16 9.3 20.5 7M16 9.3v5" />
    </>
  ),
  // A wrapped sweet.
  candy: (
    <>
      <ellipse cx="12" cy="12" rx="4.6" ry="3.6" {...soft} />
      <path d="M7.4 12L3.5 8.5v7zM16.6 12l3.9-3.5v7z" />
    </>
  ),
  // A tumbler with ice.
  drinks: (
    <>
      <path d="M5.5 6h13l-1.5 13a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8z" {...soft} />
      <rect x="8.8" y="10" width="3.2" height="3.2" rx=".6" transform="rotate(12 10.4 11.6)" />
      <rect x="12.6" y="12.8" width="3" height="3" rx=".6" />
    </>
  ),
  // A milk carton.
  dairy: (
    <>
      <path d="M8 3.5h8v2l2 3V21H6V8.5l2-3z" {...soft} />
      <path d="M6 8.5h12M8 5.5h8" />
    </>
  ),
  // A croissant.
  bakery: (
    <>
      <path d="M3.5 15c1-5 5-8.5 8.5-8.5s7.5 3.5 8.5 8.5c-1.5 1-3 .5-4-1-1 1.5-3 2-4.5 2s-3.5-.5-4.5-2c-1 1.5-2.5 2-4 1z" {...soft} />
      <path d="M9.5 8l1.5 7M14.5 8L13 15" />
    </>
  ),
};

const DEFECT_ICONS: Record<string, ReactNode> = {
  // A cloud of spores.
  moldy: (
    <>
      <path d="M6.5 16.5a4 4 0 0 1 .6-7.9 5 5 0 0 1 9.6-.6 3.6 3.6 0 0 1 .8 7.1 3 3 0 0 1-1.5 1.4z" {...soft} />
      <path d="M8 20v.1M12 20.6v.1M16 20v.1M10 12v.1M14 11v.1" {...dot} />
    </>
  ),
  // A sticking plaster: medicinal.
  phenolic: (
    <>
      <rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)" {...soft} />
      <rect x="9" y="9" width="6" height="6" rx="1" transform="rotate(-45 12 12)" />
      <path d="M11 12v.1M13 12v.1M12 11v.1M12 13v.1" strokeWidth={2} />
    </>
  ),
  // A potato with its eyes.
  potato: (
    <>
      <path d="M5 13c-.5-4 2.5-7.5 7-8s8 2 7.5 6.5c-.4 3.5-2 7-7 7.5S5.4 16.5 5 13z" {...soft} />
      <path d="M9 10v.1M14 9v.1M12 14v.1M16 14v.1" {...dot} />
    </>
  ),
};

/** Flavor families and their words that have a drawing. Notes (the third level) have none. */
export const FLAVOR_ICON_IDS: ReadonlySet<string> = new Set(Object.keys(FLAVOR_ICONS));
export const DEFECT_ICON_IDS: ReadonlySet<string> = new Set(Object.keys(DEFECT_ICONS));

function LineIcon({ children, className, testId }: { children: ReactNode; className?: string; testId: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      data-testid={testId}
    >
      {children}
    </svg>
  );
}

export function FlavorIcon({ id, className }: { id: string; className?: string }) {
  const icon = FLAVOR_ICONS[id];
  return icon ? <LineIcon className={className} testId={`icon-flavor-${id}`}>{icon}</LineIcon> : null;
}

export function DefectIcon({ id, className }: { id: string | undefined; className?: string }) {
  const icon = id ? DEFECT_ICONS[id] : undefined;
  return icon ? <LineIcon className={className} testId={`icon-defect-${id}`}>{icon}</LineIcon> : null;
}
