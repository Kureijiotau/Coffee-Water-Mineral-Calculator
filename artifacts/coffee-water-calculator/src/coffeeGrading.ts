import { getAccountSyncStorageKey, notifyAccountSyncLocalChange } from './accountSyncStorage';

/**
 * Coffee grades live under the storage key and account-sync fields first used
 * for water tastings, so the account database needs no new column.
 */
export const COFFEE_GRADE_STORAGE_KEY = 'cwm.waterTastings.v1';

/**
 * The eight sections of the SCA Coffee Value Assessment affective form, in card order.
 * Each hint is the short explanation shown when hovering the section's slider.
 */
export const CVA_SECTIONS = [
  { id: 'fragrance', label: 'Fragrance', hint: 'The smell of the dry grounds, before any water touches them.' },
  { id: 'aroma', label: 'Aroma', hint: 'The smell of the wet coffee: the crust when cupping, or the brewed cup.' },
  { id: 'flavor', label: 'Flavor', hint: 'Taste and smell together while the coffee is in your mouth.' },
  { id: 'aftertaste', label: 'Aftertaste', hint: 'The flavor that stays after you swallow or spit.' },
  { id: 'acidity', label: 'Acidity', hint: 'The brightness or tang. Rate how pleasant it is, not how strong.' },
  { id: 'sweetness', label: 'Sweetness', hint: 'How sweet the coffee seems. Rate how pleasant it is, not how strong.' },
  { id: 'mouthfeel', label: 'Mouthfeel', hint: 'How it feels in your mouth: body, weight and texture.' },
  { id: 'overall', label: 'Overall', hint: 'Your impression of the whole cup.' },
] as const;

export type CvaSectionId = typeof CVA_SECTIONS[number]['id'];
export type CvaScores = Record<CvaSectionId, number>;

/**
 * A short example for each score from 1 to 9, shown beside the level word
 * ("Mouthfeel 9 · Outstanding · plush, like syrup") so a number is easier to place.
 * They describe how good the part is, never which flavor it has: a chocolatey cup can
 * earn a 9 and a floral one a 5.
 */
const CVA_EXAMPLES: Record<CvaSectionId, readonly string[]> = {
  fragrance: [
    'foul, like burnt rubber',
    'stale, like cardboard',
    'faint and dull',
    'plain, a bit flat',
    'clean, ordinary coffee',
    'pleasant and clear',
    'rich and inviting',
    'vivid, with many layers',
    'stunning, fills the room',
  ],
  aroma: [
    'acrid, like ash',
    'stale, like paper',
    'faint and muddy',
    'plain, a bit dull',
    'clean, ordinary coffee',
    'pleasant and clear',
    'rich, makes you lean in',
    'vivid, with many layers',
    'stunning, unforgettable',
  ],
  flavor: [
    'harsh, like ash',
    'bitter and burnt',
    'muddy and hollow',
    'plain and thin',
    'clean, ordinary coffee',
    'tasty, a clear note or two',
    'rich, clear and balanced',
    'vivid, complex, in tune',
    'stunning, one of a kind',
  ],
  aftertaste: [
    'harsh and ashy',
    'bitter, lingers badly',
    'dry, like strong tea',
    'gone in a moment',
    'short and clean',
    'pleasant, lingers a bit',
    'long and sweet',
    'long, sweet, evolving',
    'lingers for minutes',
  ],
  acidity: [
    'harsh, like vinegar',
    'sour, like unripe fruit',
    'sharp and biting',
    'flat or a little sour',
    'mild, unremarkable',
    'soft and pleasant',
    'bright and clean',
    'sparkling and balanced',
    'vivid and juicy, flawless',
  ],
  sweetness: [
    'none, harsh',
    'barely any',
    'faint',
    'a hint of sugar',
    'mildly sweet',
    'like brown sugar',
    'like caramel',
    'like ripe fruit',
    'like honey',
  ],
  mouthfeel: [
    'gritty and harsh',
    'rough and drying',
    'thin, like water',
    'light, like skim milk',
    'medium, like milk',
    'smooth and round',
    'silky, like whole milk',
    'creamy, like cream',
    'plush, like syrup',
  ],
  overall: [
    'undrinkable',
    'like burnt diner coffee',
    'like instant coffee',
    'like supermarket coffee',
    'a decent everyday cup',
    'a good café cup',
    'one to buy again',
    'a standout cup, rare',
    'one of the best you’ve had',
  ],
};

/** The everyday example for a section's score, such as "plush, like syrup" for Mouthfeel 9. */
export function cvaExample(id: CvaSectionId, score: number): string {
  return CVA_EXAMPLES[id][Math.min(9, Math.max(1, Math.round(score))) - 1];
}

/**
 * Plain words for 1 to 9, shown instead of the form's quality words: most good
 * specialty coffee sits around 6, and 8 or 9 should be rare.
 */
export const CVA_LEVEL_WORDS = [
  'Awful',
  'Poor',
  'Below average',
  'A bit below average',
  'Average',
  'Good',
  'Very good',
  'Excellent',
  'Outstanding',
] as const;

/**
 * Where a final score lands, shown beside the score ring. A typical good specialty
 * coffee lands around 87–88; 90 and up is rare, and the band says so.
 */
export function scoreBand(score: number): { label: string; rare: boolean } {
  if (score >= 90) return { label: 'Outstanding · rare', rare: true };
  if (score >= 85) return { label: 'Solid specialty', rare: false };
  if (score >= 80) return { label: 'Specialty', rare: false };
  return { label: 'Below specialty', rare: false };
}

/** A nudge shown at 8 and 9, so standout scores stay for standout cups. */
export function cvaLevelNote(score: number): string | undefined {
  if (score >= 9) return 'Rare: one of the best cups you’ve had';
  if (score >= 8) return 'Rare: save for standout cups';
  return undefined;
}

/** The form's "impression of quality" words for 1 to 9. */
export const CVA_QUALITY_WORDS = [
  'Extremely low',
  'Very low',
  'Moderately low',
  'Slightly low',
  'Neither high nor low',
  'Slightly high',
  'Moderately high',
  'Very high',
  'Extremely high',
] as const;

export const CVA_DEFECTS = [
  { id: 'moldy', label: 'Moldy', hint: 'A musty, damp or mildewy taint. Takes 4 off the score.' },
  { id: 'phenolic', label: 'Phenolic', hint: 'A medicinal, plasticky or iodine-like taint. Takes 4 off the score.' },
  { id: 'potato', label: 'Potato', hint: 'A raw potato or pea-shell smell, often from insect-damaged beans. Takes 4 off the score.' },
] as const;

export type CvaDefectId = typeof CVA_DEFECTS[number]['id'];

export interface CvaFlavorTag {
  id: string;
  label: string;
  /** The short explanation shown when hovering the tag; a plain note needs none. */
  hint?: string;
  /** Shown once this tag is picked. Picking the tag off clears them. */
  children?: readonly CvaFlavorTag[];
}

function note(id: string, label: string, hint?: string): CvaFlavorTag {
  return hint ? { id, label, hint } : { id, label };
}

/**
 * Tasting notes in three levels: a family, its words, then specific notes.
 * The families and the first words of each (Berry, Dried fruit, Citrus fruit, Sour,
 * Fermented, Chemical, Musty / earthy, Woody, Cereal, Burnt, Tobacco, Nutty, Cocoa,
 * Vanilla / vanillin, Brown sugar) follow the CVA descriptive form, in form order.
 * The other words and the notes follow the SCA flavor wheel and roasters' tasting notes.
 */
export const CVA_FLAVOR_TAGS: readonly CvaFlavorTag[] = [
  {
    id: 'floral',
    label: 'Floral',
    hint: 'Flowers and blossoms: jasmine, rose, chamomile, black tea.',
    children: [
      {
        id: 'flowers',
        label: 'Flowers',
        hint: 'Blossoms and petals.',
        children: [
          note('jasmine', 'Jasmine'),
          note('rose', 'Rose'),
          note('orange-blossom', 'Orange blossom'),
          note('honeysuckle', 'Honeysuckle'),
          note('lavender', 'Lavender'),
          note('chamomile', 'Chamomile'),
          note('hibiscus', 'Hibiscus', 'Tart and red, like hibiscus tea.'),
          note('elderflower', 'Elderflower'),
          note('lilac', 'Lilac'),
          note('violet', 'Violet'),
          note('coffee-blossom', 'Coffee blossom', 'The coffee plant’s own white flowers, close to jasmine.'),
          note('osmanthus', 'Osmanthus', 'A Chinese flower that smells of apricot and peach.'),
          note('cherry-blossom', 'Cherry blossom', 'Soft and delicate, a little almond-like.'),
          note('apple-blossom', 'Apple blossom'),
          note('peony', 'Peony'),
          note('gardenia', 'Gardenia'),
          note('magnolia', 'Magnolia'),
          note('geranium', 'Rose geranium', 'A rosy, slightly minty leaf.'),
          note('linden', 'Linden blossom', 'Honeyed and soft, like linden tea.'),
        ],
      },
      {
        id: 'tea',
        label: 'Tea',
        hint: 'Tea-like notes: black, green, Earl Grey, oolong.',
        children: [
          note('black-tea', 'Black tea'),
          note('earl-grey', 'Earl Grey', 'Black tea scented with bergamot.'),
          note('darjeeling', 'Darjeeling', 'A light, floral black tea with a grape-like note.'),
          note('assam', 'Assam', 'A strong, malty black tea.'),
          note('lapsang-souchong', 'Lapsang souchong', 'Black tea smoked over pine.'),
          note('green-tea', 'Green tea'),
          note('jasmine-tea', 'Jasmine tea'),
          note('sencha', 'Sencha', 'Japanese green tea: grassy and fresh.'),
          note('matcha', 'Matcha', 'Powdered green tea: grassy, sweet and savory.'),
          note('genmaicha', 'Genmaicha', 'Green tea with toasted brown rice.'),
          note('hojicha', 'Hojicha', 'Roasted green tea: toasty, a little caramel.'),
          note('oolong', 'Oolong', 'Partly oxidized tea: toasty, floral and honeyed.'),
          note('white-tea', 'White tea'),
          note('pu-erh', 'Pu-erh', 'An aged, fermented tea: earthy and deep.'),
          note('chrysanthemum-tea', 'Chrysanthemum tea', 'Floral and honeyed.'),
          note('barley-tea', 'Barley tea', 'Roasted barley tea: toasty and nutty.'),
          note('rooibos', 'Rooibos', 'Red bush tea: woody and honeyed, a little like vanilla.'),
          note('yerba-mate', 'Yerba mate', 'A South American tea-like drink: grassy and a little smoky.'),
        ],
      },
    ],
  },
  {
    id: 'fruity',
    label: 'Fruity',
    hint: 'Fresh or cooked fruit of any kind.',
    children: [
      {
        id: 'berry',
        label: 'Berry',
        hint: 'Blackberry, raspberry, blueberry, strawberry, currants.',
        children: [
          note('blackberry', 'Blackberry'),
          note('raspberry', 'Raspberry'),
          note('black-raspberry', 'Black raspberry'),
          note('blueberry', 'Blueberry'),
          note('strawberry', 'Strawberry'),
          note('wild-strawberry', 'Wild strawberry'),
          note('blackcurrant', 'Blackcurrant', 'Cassis: dark, tart and a little savory. Common in Kenyan coffees.'),
          note('redcurrant', 'Redcurrant'),
          note('cranberry', 'Cranberry'),
          note('boysenberry', 'Boysenberry', 'A cross of blackberry and raspberry.'),
          note('marionberry', 'Marionberry', 'A deep, sweet-tart blackberry from Oregon.'),
          note('mulberry', 'Mulberry'),
          note('huckleberry', 'Huckleberry'),
          note('elderberry', 'Elderberry'),
          note('lingonberry', 'Lingonberry', 'A small, tart Nordic berry, like cranberry.'),
          note('gooseberry', 'Gooseberry', 'A tart green berry.'),
          note('goji-berry', 'Goji berry', 'Sweet-tart and a little like dried tomato.'),
          note('cloudberry', 'Cloudberry', 'A Nordic berry that tastes a little like apricot.'),
        ],
      },
      {
        id: 'dried-fruit',
        label: 'Dried fruit',
        hint: 'Raisin, prune, date, fig.',
        children: [
          note('raisin', 'Raisin'),
          note('golden-raisin', 'Golden raisin'),
          note('prune', 'Prune'),
          note('date', 'Date'),
          note('fig', 'Fig'),
          note('dried-apricot', 'Dried apricot'),
          note('dried-cherry', 'Dried cherry'),
          note('dried-cranberry', 'Dried cranberry'),
          note('dried-blueberry', 'Dried blueberry'),
          note('dried-mango', 'Dried mango'),
          note('dried-persimmon', 'Dried persimmon', 'Chewy and honey-sweet, like Japanese hoshigaki.'),
          note('candied-peel', 'Candied peel', 'Candied orange or lemon peel.'),
        ],
      },
      {
        id: 'citrus-fruit',
        label: 'Citrus fruit',
        hint: 'Lemon, lime, orange, grapefruit.',
        children: [
          note('lemon', 'Lemon'),
          note('meyer-lemon', 'Meyer lemon', 'A sweeter, rounder lemon.'),
          note('lime', 'Lime'),
          note('key-lime', 'Key lime', 'A small, aromatic, tart lime.'),
          note('makrut-lime', 'Makrut lime', 'Very fragrant lime leaf and peel, as in Thai cooking.'),
          note('orange', 'Orange'),
          note('blood-orange', 'Blood orange'),
          note('cara-cara', 'Cara cara orange', 'A pink, very sweet orange with a berry-like note.'),
          note('mandarin', 'Mandarin / tangerine'),
          note('clementine', 'Clementine'),
          note('grapefruit', 'Grapefruit'),
          note('pomelo', 'Pomelo', 'A large, mild citrus, like a sweet grapefruit.'),
          note('bergamot', 'Bergamot', 'The perfumed citrus in Earl Grey tea.'),
          note('yuzu', 'Yuzu', 'A Japanese citrus, between lemon, mandarin and grapefruit.'),
          note('sudachi', 'Sudachi', 'A small green Japanese citrus: tart, like lime.'),
          note('dekopon', 'Dekopon', 'A large, very sweet Japanese mandarin.'),
          note('calamansi', 'Calamansi', 'A small, sour Philippine citrus, between lime and mandarin.'),
          note('kumquat', 'Kumquat', 'A small citrus eaten whole: sweet peel, tart flesh.'),
          note('citrus-zest', 'Citrus zest', 'The fragrant, slightly bitter peel.'),
        ],
      },
      {
        id: 'stone-fruit',
        label: 'Stone fruit',
        hint: 'Peach, apricot, plum, cherry.',
        children: [
          note('peach', 'Peach'),
          note('white-peach', 'White peach'),
          note('yellow-peach', 'Yellow peach'),
          note('canned-peach', 'Canned peach', 'Soft peach in syrup.'),
          note('nectarine', 'Nectarine'),
          note('apricot', 'Apricot'),
          note('plum', 'Plum'),
          note('greengage', 'Greengage', 'A green plum, honey-sweet.'),
          note('damson', 'Damson plum', 'A small, dark, tart plum.'),
          note('mirabelle', 'Mirabelle', 'A small, sweet yellow plum.'),
          note('pluot', 'Pluot', 'A plum and apricot cross.'),
          note('cherry', 'Cherry'),
          note('black-cherry', 'Black cherry'),
          note('rainier-cherry', 'Rainier cherry', 'A yellow-blush cherry, very sweet.'),
          note('sour-cherry', 'Sour cherry'),
          note('maraschino-cherry', 'Maraschino cherry', 'A candied cherry, a little almond-like.'),
        ],
      },
      {
        id: 'tropical-fruit',
        label: 'Tropical fruit',
        hint: 'Pineapple, mango, passion fruit, lychee.',
        children: [
          note('pineapple', 'Pineapple'),
          note('mango', 'Mango'),
          note('passion-fruit', 'Passion fruit'),
          note('papaya', 'Papaya'),
          note('guava', 'Guava'),
          note('lychee', 'Lychee', 'Juicy and floral, close to rose.'),
          note('banana', 'Banana'),
          note('coconut', 'Coconut'),
          note('kiwi', 'Kiwi'),
          note('dragon-fruit', 'Dragon fruit'),
          note('star-fruit', 'Star fruit'),
          note('jackfruit', 'Jackfruit', 'Sweet, like banana and pineapple together.'),
        ],
      },
      {
        id: 'melon',
        label: 'Melon',
        hint: 'Watermelon, honeydew, cantaloupe.',
        children: [
          note('watermelon', 'Watermelon'),
          note('honeydew', 'Honeydew melon'),
          note('cantaloupe', 'Cantaloupe'),
          note('hami-melon', 'Hami melon', 'A crisp, very sweet Chinese melon.'),
          note('korean-melon', 'Korean melon', 'A yellow melon: crisp, mild, between pear and cucumber.'),
        ],
      },
      {
        id: 'orchard-fruit',
        label: 'Apple / pear',
        hint: 'Apple, pear and quince.',
        children: [
          note('red-apple', 'Red apple'),
          note('green-apple', 'Green apple'),
          note('pear', 'Pear'),
          note('asian-pear', 'Asian pear', 'Crisp and juicy, lighter than a pear.'),
          note('quince', 'Quince', 'Fragrant, like apple and pear, usually cooked.'),
        ],
      },
      {
        id: 'asian-fruit',
        label: 'Asian fruit',
        hint: 'Longan, rambutan, mangosteen, durian and other fruit from Asia.',
        children: [
          note('longan', 'Longan', 'Like lychee, but muskier and less floral.'),
          note('rambutan', 'Rambutan', 'A hairy-shelled cousin of lychee: juicy and sweet.'),
          note('mangosteen', 'Mangosteen', 'Sweet-tart, between peach, lychee and citrus.'),
          note('durian', 'Durian', 'Custardy and sweet, with a strong, oniony funk.'),
          note('jujube', 'Jujube', 'Red date: crisp and apple-like fresh, date-like dried.'),
          note('loquat', 'Loquat', 'Between apricot, plum and citrus.'),
          note('yangmei', 'Yangmei', 'Chinese bayberry: sweet-tart, like raspberry and cranberry.'),
          note('salak', 'Salak', 'Snake fruit: crunchy, like pineapple and pear, a little astringent.'),
          note('langsat', 'Langsat', 'Sweet-sour, like grape with a grapefruit tang.'),
          note('wax-apple', 'Wax apple', 'Rose apple: crisp, watery and mildly sweet.'),
          note('ume', 'Ume', 'Japanese apricot: very sour, used for plum wine and pickles.'),
          note('monk-fruit', 'Monk fruit', 'An intensely sweet Chinese melon, used as a sweetener.'),
        ],
      },
      {
        id: 'latin-fruit',
        label: 'Latin American fruit',
        hint: 'Lulo, tamarillo, cupuaçu, soursop and other fruit from Latin America.',
        children: [
          note('lulo', 'Lulo', 'Naranjilla: tart, like rhubarb, lime and pineapple.'),
          note('tamarillo', 'Tamarillo', 'Tree tomato: tart, like tomato and passion fruit.'),
          note('cupuacu', 'Cupuaçu', 'A cacao cousin: like chocolate, pineapple and banana.'),
          note('feijoa', 'Feijoa', 'Pineapple guava: like guava, pineapple and mint.'),
          note('goldenberry', 'Goldenberry', 'Physalis or uchuva: tart, like tomato and pineapple.'),
          note('granadilla', 'Granadilla', 'A sweet, mild passion fruit.'),
          note('cherimoya', 'Cherimoya', 'Custard apple: like banana, pineapple and vanilla custard.'),
          note('soursop', 'Soursop', 'Guanábana: creamy and tangy, like pineapple and strawberry.'),
          note('acerola', 'Acerola', 'Barbados cherry: very tart.'),
          note('camu-camu', 'Camu camu', 'A very sour Amazon berry.'),
          note('pitanga', 'Pitanga', 'Surinam cherry: sweet-tart and a little resinous.'),
          note('mamey', 'Mamey', 'Like sweet potato, pumpkin and almond.'),
          note('black-sapote', 'Black sapote', 'The “chocolate pudding fruit”.'),
          note('acai', 'Açaí', 'An earthy berry, a little like chocolate.'),
          note('jabuticaba', 'Jabuticaba', 'A Brazilian fruit like a thick-skinned grape.'),
          note('prickly-pear', 'Prickly pear', 'Cactus fruit: like watermelon and bubblegum.'),
        ],
      },
      {
        id: 'other-fruit',
        label: 'Other fruit',
        hint: 'Grape, pomegranate, fig, rhubarb, tomato.',
        children: [
          note('red-grape', 'Red grape'),
          note('white-grape', 'White grape'),
          note('concord-grape', 'Concord grape', 'Purple grape, like grape jelly.'),
          note('muscat-grape', 'Muscat grape', 'A perfumed, floral grape.'),
          note('pomegranate', 'Pomegranate'),
          note('fresh-fig', 'Fresh fig'),
          note('persimmon', 'Persimmon'),
          note('tamarind', 'Tamarind', 'Sweet-sour, date-like pulp.'),
          note('rhubarb', 'Rhubarb'),
          note('tomato', 'Tomato', 'Ripe, savory-sweet tomato. Common in Kenyan coffees.'),
        ],
      },
      {
        id: 'cooked-fruit',
        label: 'Jam / cooked fruit',
        hint: 'Jam, marmalade, compote, baked fruit.',
        children: [
          note('jam', 'Jam'),
          note('marmalade', 'Marmalade'),
          note('compote', 'Compote / stewed fruit'),
          note('baked-apple', 'Baked apple'),
          note('poached-pear', 'Poached pear'),
          note('grilled-pineapple', 'Grilled pineapple'),
          note('fruit-leather', 'Fruit leather'),
        ],
      },
    ],
  },
  {
    id: 'sour-fermented',
    label: 'Sour / fermented',
    hint: 'A sharp sourness, or a winey, boozy ferment.',
    children: [
      {
        id: 'sour',
        label: 'Sour',
        hint: 'Sharp and tart, like vinegar or unripe fruit. Its notes name the kind of acidity.',
        children: [
          note('citric', 'Citric', 'Bright and sharp, like lemon or orange.'),
          note('malic', 'Malic', 'Crisp and tart, like green apple.'),
          note('tartaric', 'Tartaric', 'Grape-like tartness, as in wine.'),
          note('lactic', 'Lactic', 'Soft, round sourness, like yogurt.'),
          note('phosphoric', 'Phosphoric', 'Sparkling, like cola.'),
          note('acetic', 'Acetic / vinegar', 'Vinegar-like: pleasant when faint, a fault when strong.'),
          note('butyric', 'Butyric', 'Like rancid butter or cheese. A fault.'),
          note('isovaleric', 'Isovaleric', 'Sweaty or cheesy. A fault.'),
        ],
      },
      {
        id: 'fermented',
        label: 'Fermented',
        hint: 'Winey, boozy or overripe fruit.',
        children: [
          note('winey', 'Winey / red wine', 'Ripe, deep fruit with a wine-like tang.'),
          note('white-wine', 'White wine'),
          note('sparkling-wine', 'Sparkling wine'),
          note('port', 'Port', 'A sweet, fortified red wine.'),
          note('sherry', 'Sherry', 'A nutty, fortified wine.'),
          note('sangria', 'Sangria', 'Red wine with fruit.'),
          note('mead', 'Mead', 'Honey wine.'),
          note('plum-wine', 'Plum wine', 'Umeshu: sweet and almond-like.'),
          note('sake', 'Sake'),
          note('cider', 'Cider'),
          note('whiskey', 'Whiskey'),
          note('bourbon', 'Bourbon', 'Sweet whiskey with vanilla and oak.'),
          note('rum', 'Rum'),
          note('brandy', 'Brandy'),
          note('kirsch', 'Kirsch', 'Cherry brandy.'),
          note('liqueur', 'Liqueur', 'Sweet, boozy fruit, like cherry or orange liqueur.'),
          note('kombucha', 'Kombucha', 'Fermented tea: tart and fizzy, a little like vinegar.'),
          note('yeasty', 'Yeasty', 'Like rising bread dough.'),
          note('overripe', 'Overripe fruit'),
          note('funky', 'Funky', 'A wild, yeasty or barnyard edge, common in anaerobic and natural coffees.'),
        ],
      },
    ],
  },
  {
    id: 'green-vegetative',
    label: 'Green / vegetative',
    hint: 'Fresh grass, peapod, herbs, hay, or raw beany notes.',
    children: [
      {
        id: 'herbal',
        label: 'Herbal',
        hint: 'Fresh or dried herbs.',
        children: [
          note('mint', 'Mint'),
          note('basil', 'Basil'),
          note('shiso', 'Shiso', 'A Japanese herb, between mint and basil.'),
          note('lemongrass', 'Lemongrass', 'A citrusy grass used in Thai cooking.'),
          note('lemon-verbena', 'Lemon verbena', 'An intensely lemony herb.'),
          note('pandan', 'Pandan', 'A Southeast Asian leaf: grassy, nutty, like vanilla.'),
          note('sage', 'Sage'),
          note('thyme', 'Thyme'),
          note('rosemary', 'Rosemary'),
          note('tarragon', 'Tarragon', 'An anise-like herb.'),
          note('cilantro', 'Cilantro'),
          note('dill', 'Dill'),
          note('bay-leaf', 'Bay leaf'),
          note('eucalyptus', 'Eucalyptus', 'Cool and minty, a little medicinal.'),
          note('hops', 'Hops', 'Beer hops: piney, citrusy and bitter.'),
        ],
      },
      {
        id: 'fresh-green',
        label: 'Fresh green',
        hint: 'Grass, peapod and green vegetables.',
        children: [
          note('fresh-grass', 'Fresh-cut grass'),
          note('peapod', 'Peapod / snap pea'),
          note('green-bean', 'Green bean'),
          note('cucumber', 'Cucumber'),
          note('celery', 'Celery'),
          note('bell-pepper', 'Green bell pepper'),
          note('tomato-leaf', 'Tomato leaf', 'The sharp green smell of tomato vines.'),
          note('under-ripe', 'Under-ripe fruit'),
          note('olive-oil', 'Olive oil', 'Grassy and peppery, like fresh olive oil.'),
        ],
      },
      {
        id: 'vegetable',
        label: 'Vegetable / savory',
        hint: 'Sweet or savory vegetables.',
        children: [
          note('sweet-potato', 'Sweet potato'),
          note('pumpkin', 'Pumpkin'),
          note('sweet-corn', 'Sweet corn'),
          note('carrot', 'Carrot'),
          note('beetroot', 'Beetroot', 'Earthy and sweet.'),
          note('black-olive', 'Black olive'),
          note('seaweed', 'Seaweed', 'Briny and savory, like nori.'),
        ],
      },
      {
        id: 'hay-beany',
        label: 'Hay / beany',
        hint: 'Dry hay and straw, or raw beans and peanuts.',
        children: [
          note('hay', 'Hay'),
          note('straw', 'Straw'),
          note('beany', 'Raw / beany', 'Like raw beans or raw peanuts, often from under-roasting.'),
        ],
      },
    ],
  },
  {
    id: 'other',
    label: 'Other',
    hint: 'Woody, earthy and chemical notes, including off notes and taints.',
    children: [
      {
        id: 'chemical',
        label: 'Chemical',
        hint: 'Rubber, medicine, petrol or a harsh chemical edge.',
        children: [
          note('rubber', 'Rubber'),
          note('medicinal', 'Medicinal'),
          note('petroleum', 'Petroleum'),
          note('skunky', 'Skunky'),
          note('metallic', 'Metallic'),
          note('soapy', 'Soapy'),
          note('chlorine', 'Chlorine'),
          note('bitter', 'Bitter'),
          note('salty', 'Salty'),
        ],
      },
      {
        id: 'musty-earthy',
        label: 'Musty / earthy',
        hint: 'Damp earth, dust, a cellar or mildew.',
        children: [
          note('damp-earth', 'Damp earth'),
          note('petrichor', 'Petrichor', 'The smell of rain on dry ground.'),
          note('forest-floor', 'Forest floor', 'Damp leaves and soil, as in some Sumatran coffees.'),
          note('mushroom', 'Mushroom'),
          note('truffle', 'Truffle', 'Earthy and musky.'),
          note('leather', 'Leather'),
          note('mineral', 'Mineral', 'Like wet stone or flint.'),
          note('musty-dusty', 'Musty / dusty'),
          note('moldy-damp', 'Moldy / damp'),
          note('animalic', 'Animalic', 'Like a barnyard or a wet animal. A fault.'),
          note('meaty', 'Meaty / brothy', 'Savory, like broth.'),
        ],
      },
      {
        id: 'woody',
        label: 'Woody',
        hint: 'Wood and resin, or paper and cardboard.',
        children: [
          note('cedar', 'Cedar'),
          note('oak', 'Oak'),
          note('whiskey-barrel', 'Whiskey barrel', 'Barrel-aged coffee: oak, vanilla and a little booze.'),
          note('sandalwood', 'Sandalwood', 'Soft, creamy, perfumed wood.'),
          note('hinoki', 'Hinoki', 'Japanese cypress: clean, lemony wood.'),
          note('pine', 'Pine / resin'),
          note('incense', 'Incense', 'Resinous, sweet smoke.'),
          note('pencil-shavings', 'Pencil shavings'),
          note('papery', 'Papery'),
          note('cardboard', 'Cardboard'),
          note('stale', 'Stale', 'Flat and old, like coffee kept too long.'),
        ],
      },
    ],
  },
  {
    id: 'roasted',
    label: 'Roasted',
    hint: 'Notes that come from the roast.',
    children: [
      {
        id: 'cereal',
        label: 'Cereal',
        hint: 'Grain, malt, toast or bread crust.',
        children: [
          note('grain', 'Grain'),
          note('malt', 'Malt'),
          note('roasted-barley', 'Roasted barley'),
          note('toast', 'Toast'),
          note('bread-crust', 'Bread crust'),
          note('rye', 'Rye bread'),
          note('biscuit', 'Biscuit / cookie'),
          note('graham-cracker', 'Graham cracker'),
          note('pie-crust', 'Pie crust'),
          note('granola', 'Granola'),
          note('oatmeal', 'Oatmeal'),
          note('toasted-rice', 'Toasted rice'),
          note('rice-cracker', 'Rice cracker', 'Like Japanese senbei: toasty and a little savory.'),
          note('pretzel', 'Pretzel'),
          note('popcorn', 'Popcorn'),
          note('kettle-corn', 'Kettle corn', 'Sweet and salty popcorn.'),
        ],
      },
      {
        id: 'burnt',
        label: 'Burnt',
        hint: 'Smoky, ashy, charred or acrid.',
        children: [
          note('smoky', 'Smoky'),
          note('campfire', 'Campfire'),
          note('ashy', 'Ashy'),
          note('charred', 'Charred'),
          note('charcoal', 'Charcoal'),
          note('burnt-toast', 'Burnt toast'),
          note('acrid', 'Acrid'),
          note('brown-roast', 'Brown roast', 'The dark, toasty taste of a darker roast.'),
        ],
      },
      {
        id: 'tobacco',
        label: 'Tobacco',
        hint: 'Pipe tobacco or dry tobacco leaf.',
        children: [
          note('pipe-tobacco', 'Pipe tobacco'),
          note('tobacco-leaf', 'Dry tobacco leaf'),
          note('cigar', 'Cigar'),
          note('cigar-box', 'Cigar box', 'Cedar and tobacco together.'),
        ],
      },
    ],
  },
  {
    id: 'nutty-cocoa',
    label: 'Nutty / cocoa',
    hint: 'Nuts and chocolate.',
    children: [
      {
        id: 'nutty',
        label: 'Nutty',
        hint: 'Almond, hazelnut, peanut.',
        children: [
          note('almond', 'Almond'),
          note('hazelnut', 'Hazelnut'),
          note('peanut', 'Peanut'),
          note('peanut-butter', 'Peanut butter'),
          note('walnut', 'Walnut'),
          note('pecan', 'Pecan'),
          note('cashew', 'Cashew'),
          note('macadamia', 'Macadamia'),
          note('pistachio', 'Pistachio'),
          note('brazil-nut', 'Brazil nut'),
          note('pine-nut', 'Pine nut'),
          note('chestnut', 'Roasted chestnut'),
          note('toasted-sesame', 'Toasted sesame'),
          note('black-sesame', 'Black sesame', 'Deep and nutty, as in Asian desserts.'),
          note('praline', 'Praline', 'Nuts cooked in caramel.'),
          note('peanut-brittle', 'Peanut brittle'),
        ],
      },
      {
        id: 'cocoa',
        label: 'Cocoa',
        hint: 'Chocolate, dark chocolate, cocoa powder.',
        children: [
          note('milk-chocolate', 'Milk chocolate'),
          note('dark-chocolate', 'Dark chocolate'),
          note('white-chocolate', 'White chocolate'),
          note('cocoa-powder', 'Cocoa powder'),
          note('cacao-nib', 'Cacao nib', 'Crushed roasted cacao beans: chocolatey, nutty, a little bitter.'),
          note('cacao-fruit', 'Cacao fruit', 'The tart, tropical pulp around cacao beans.'),
          note('bakers-chocolate', 'Baker’s chocolate', 'Unsweetened chocolate.'),
          note('hot-chocolate', 'Hot chocolate'),
          note('malted-chocolate', 'Malted chocolate', 'Like a malted chocolate drink.'),
          note('mexican-chocolate', 'Mexican chocolate', 'Chocolate with cinnamon, a little grainy.'),
          note('gianduja', 'Gianduja', 'Hazelnut chocolate.'),
          note('mint-chocolate', 'Mint chocolate'),
          note('chocolate-covered-cherry', 'Chocolate-covered cherry'),
          note('brownie', 'Brownie'),
        ],
      },
    ],
  },
  {
    id: 'spice',
    label: 'Spice',
    hint: 'Cinnamon, clove, nutmeg, anise, black pepper.',
    children: [
      {
        id: 'brown-spice',
        label: 'Brown spice',
        hint: 'Warm baking spices.',
        children: [
          note('cinnamon', 'Cinnamon'),
          note('clove', 'Clove'),
          note('nutmeg', 'Nutmeg'),
          note('allspice', 'Allspice'),
          note('anise', 'Anise / star anise'),
          note('licorice', 'Licorice'),
          note('baking-spice', 'Baking spice', 'Cinnamon, nutmeg and clove together, as in spice cake.'),
          note('pumpkin-spice', 'Pumpkin spice'),
          note('five-spice', 'Five-spice', 'Chinese five-spice: star anise, clove, cinnamon, Sichuan pepper, fennel.'),
        ],
      },
      {
        id: 'pepper',
        label: 'Pepper',
        hint: 'Black, white or pink pepper.',
        children: [
          note('black-pepper', 'Black pepper'),
          note('white-pepper', 'White pepper'),
          note('pink-peppercorn', 'Pink peppercorn', 'Fruity and resinous, milder than black pepper.'),
          note('sichuan-pepper', 'Sichuan pepper', 'Citrusy, with a tingling numbness.'),
        ],
      },
      {
        id: 'aromatic-spice',
        label: 'Aromatic spice',
        hint: 'Cardamom, ginger, chai and other fragrant spices.',
        children: [
          note('cardamom', 'Cardamom'),
          note('ginger', 'Ginger'),
          note('galangal', 'Galangal', 'A ginger cousin: sharp, piney and citrusy.'),
          note('chai', 'Chai', 'Spiced tea: cardamom, cinnamon, ginger and clove.'),
          note('fennel', 'Fennel'),
          note('coriander', 'Coriander seed'),
          note('juniper', 'Juniper', 'Piney, like gin.'),
          note('sumac', 'Sumac', 'Tart and lemony.'),
          note('saffron', 'Saffron'),
        ],
      },
    ],
  },
  {
    id: 'sweet',
    label: 'Sweet',
    hint: 'Sweet-smelling notes.',
    children: [
      {
        id: 'vanilla',
        label: 'Vanilla / vanillin',
        hint: 'Vanilla bean or vanilla extract.',
        children: [
          note('vanilla-bean', 'Vanilla bean'),
          note('custard', 'Vanilla custard'),
          note('creme-brulee', 'Crème brûlée'),
          note('flan', 'Flan', 'Caramel custard.'),
        ],
      },
      {
        id: 'brown-sugar',
        label: 'Brown sugar',
        hint: 'Caramel, molasses, maple syrup, honey.',
        children: [
          note('caramel', 'Caramel'),
          note('salted-caramel', 'Salted caramel'),
          note('toffee', 'Toffee'),
          note('butterscotch', 'Butterscotch'),
          note('molasses', 'Molasses'),
          note('maple-syrup', 'Maple syrup'),
          note('honey', 'Honey'),
          note('golden-syrup', 'Golden syrup', 'A light, buttery cane syrup.'),
          note('agave', 'Agave syrup'),
          note('panela', 'Panela', 'Unrefined cane sugar from Latin America: deep, close to molasses.'),
          note('jaggery', 'Jaggery', 'Unrefined Indian cane sugar: caramel and a little earthy.'),
          note('palm-sugar', 'Palm sugar', 'A Southeast Asian sugar: caramel with a hint of coconut.'),
          note('kokuto', 'Kokuto', 'Okinawan black sugar: deep and mineral, like molasses.'),
          note('muscovado', 'Muscovado', 'Moist, dark unrefined sugar.'),
          note('demerara', 'Demerara', 'Light, crunchy raw cane sugar.'),
          note('cane-sugar', 'Cane sugar'),
          note('burnt-sugar', 'Burnt sugar'),
          note('dulce-de-leche', 'Dulce de leche', 'Milk caramel.'),
        ],
      },
      {
        id: 'candy',
        label: 'Candy',
        hint: 'Sweets: cotton candy, gummies, marshmallow, hard candy.',
        children: [
          note('cotton-candy', 'Cotton candy'),
          note('marshmallow', 'Marshmallow'),
          note('toasted-marshmallow', 'Toasted marshmallow'),
          note('gummy-candy', 'Gummy candy'),
          note('sour-candy', 'Sour candy'),
          note('fruit-chews', 'Fruit chews'),
          note('hard-candy', 'Hard candy'),
          note('lemon-drop', 'Lemon drop', 'A lemon hard candy.'),
          note('jelly-beans', 'Jelly beans'),
          note('bubblegum', 'Bubblegum'),
          note('red-licorice', 'Red licorice', 'The sweet, fruity candy, not anise.'),
          note('candy-cane', 'Candy cane', 'Peppermint candy.'),
          note('candied-fruit', 'Candied fruit'),
          note('honeycomb-toffee', 'Honeycomb toffee', 'Crunchy, airy toffee.'),
          note('nougat', 'Nougat'),
          note('marzipan', 'Marzipan', 'Sweet almond paste.'),
          note('fudge', 'Fudge'),
          note('turkish-delight', 'Turkish delight', 'A rose-scented jelly candy.'),
        ],
      },
      {
        id: 'drinks',
        label: 'Soda / drinks',
        hint: 'Soft drinks and sweet drinks.',
        children: [
          note('fruit-punch', 'Fruit punch'),
          note('cola', 'Cola'),
          note('cherry-cola', 'Cherry cola'),
          note('cream-soda', 'Cream soda'),
          note('root-beer', 'Root beer'),
          note('sarsaparilla', 'Sarsaparilla', 'Like root beer, more herbal.'),
          note('ginger-ale', 'Ginger ale'),
          note('lemonade', 'Lemonade'),
          note('orange-soda', 'Orange soda'),
          note('grape-soda', 'Grape soda'),
          note('ramune', 'Ramune', 'A Japanese lemon-lime soda.'),
          note('horchata', 'Horchata', 'A rice drink with cinnamon and vanilla.'),
          note('thai-iced-tea', 'Thai iced tea', 'Spiced black tea with condensed milk.'),
          note('milk-tea', 'Milk tea'),
        ],
      },
      {
        id: 'dairy',
        label: 'Dairy / creamy',
        hint: 'Cream, butter, condensed milk, yogurt.',
        children: [
          note('cream', 'Cream'),
          note('butter', 'Butter'),
          note('brown-butter', 'Brown butter', 'Butter cooked until toasty and nutty.'),
          note('condensed-milk', 'Condensed milk', 'Sweet, cooked milk.'),
          note('whipped-cream', 'Whipped cream'),
          note('vanilla-ice-cream', 'Vanilla ice cream'),
          note('malted-milk', 'Malted milk', 'Milky and toasty, like a malted milkshake.'),
          note('yogurt', 'Yogurt'),
          note('cream-cheese', 'Cream cheese'),
        ],
      },
      {
        id: 'bakery',
        label: 'Bakery / dessert',
        hint: 'Pastries, cakes and desserts.',
        children: [
          note('pastry', 'Pastry'),
          note('croissant', 'Croissant'),
          note('cinnamon-roll', 'Cinnamon roll'),
          note('banana-bread', 'Banana bread'),
          note('pound-cake', 'Pound cake'),
          note('cheesecake', 'Cheesecake'),
          note('tiramisu', 'Tiramisu'),
          note('apple-pie', 'Apple pie'),
          note('baklava', 'Baklava', 'Honey, nuts and flaky pastry.'),
          note('churro', 'Churro', 'Fried dough with cinnamon sugar.'),
          note('shortbread', 'Shortbread'),
          note('cookie-dough', 'Cookie dough'),
          note('gingerbread', 'Gingerbread'),
          note('speculoos', 'Speculoos', 'A spiced, caramelized biscuit.'),
          note('mochi', 'Mochi', 'A chewy Japanese rice cake: mild and milky.'),
          note('red-bean-paste', 'Red bean paste', 'Sweet azuki beans: earthy, like chestnut.'),
          note('egg-tart', 'Egg tart', 'A custard tart.'),
          note('castella', 'Castella', 'A Japanese honey sponge cake.'),
          note('ube', 'Ube', 'Purple yam: like vanilla, nuts and a little coconut.'),
        ],
      },
    ],
  },
];

function allFlavorTags(tags: readonly CvaFlavorTag[]): CvaFlavorTag[] {
  return tags.flatMap(tag => [tag, ...allFlavorTags(tag.children ?? [])]);
}

const FLAVOR_TAG_LABELS = new Map<string, string>(
  allFlavorTags(CVA_FLAVOR_TAGS).map(tag => [tag.id, tag.label] as const),
);

/** Every tag under this one, at any depth. */
export function flavorTagDescendantIds(tag: CvaFlavorTag): string[] {
  return allFlavorTags(tag.children ?? []).map(child => child.id);
}

/** The most specific picks, in tree order: a picked note stands in for its word and family. */
export function tastingNotes(flavorTags: readonly string[]): string[] {
  return tastingNoteTags(flavorTags).map(tag => tag.label);
}

/** The most specific picks, each with the family it belongs to (for its color). */
export function tastingNoteTags(flavorTags: readonly string[]): { id: string; label: string; family: string }[] {
  const picked = new Set(flavorTags);
  const notesIn = (tags: readonly CvaFlavorTag[], family?: string): { id: string; label: string; family: string }[] => tags.flatMap(tag => {
    const root = family ?? tag.id;
    const deeper = notesIn(tag.children ?? [], root);
    if (deeper.length) return deeper;
    return picked.has(tag.id) ? [{ id: tag.id, label: tag.label, family: root }] : [];
  });
  return notesIn(CVA_FLAVOR_TAGS);
}

const FLAVOR_FAMILY_BY_ID = new Map<string, string>();
(function mapFamilies(tags: readonly CvaFlavorTag[], family?: string) {
  for (const tag of tags) {
    FLAVOR_FAMILY_BY_ID.set(tag.id, family ?? tag.id);
    mapFamilies(tag.children ?? [], family ?? tag.id);
  }
})(CVA_FLAVOR_TAGS);

/** The top-level family a flavor tag sits under (a family is its own). */
export function flavorFamilyOf(tagId: string): string | undefined {
  return FLAVOR_FAMILY_BY_ID.get(tagId);
}

export const BREW_METHODS = ['Pour-over', 'Espresso', 'AeroPress', 'Immersion', 'Cupping'] as const;

/** Every slider starts here, so a fresh card already shows 79. */
export const CVA_START_SCORE = 5;
const CVA_DEFECT_PENALTY = 4;

export function createStartingScores(): CvaScores {
  return Object.fromEntries(
    CVA_SECTIONS.map(({ id }) => [id, CVA_START_SCORE]),
  ) as CvaScores;
}

/**
 * SCA-104 section 5.5: 0.65625 times the sum of the eight scores, plus 52.75,
 * minus 4 for a defective cup, rounded to the nearest 0.25. All 5s give 79 and
 * all 9s give 100. With a single cup there is no non-uniform cup to count: a
 * defective lone cup is every cup, so only the defect penalty applies.
 */
export function cvaScore(scores: CvaScores, defect?: CvaDefectId): number {
  const sum = CVA_SECTIONS.reduce((total, { id }) => total + scores[id], 0);
  const raw = 0.65625 * sum + 52.75 - (defect ? CVA_DEFECT_PENALTY : 0);
  return Math.round(raw * 4) / 4;
}

export interface CoffeeGradeWater {
  sourceId: string;
  name: string;
}

export interface CoffeeGradeCoffee {
  name?: string;
  brewMethod?: string;
}

export interface CoffeeGradeDraft {
  coffee: CoffeeGradeCoffee;
  scores: CvaScores;
  defect?: CvaDefectId;
  flavorTags: string[];
  water?: CoffeeGradeWater;
  notes?: string;
}

export interface CoffeeGrade extends CoffeeGradeDraft {
  id: string;
  scoringVersion: 3;
  createdAt: string;
  updatedAt: string;
}

export interface CoffeeGradeDeletionMarker {
  id: string;
  deletedAt: string;
}

export interface CoffeeGradeCollection {
  records: CoffeeGrade[];
  deletions: CoffeeGradeDeletionMarker[];
}

export type CoffeeGradeStorageError =
  | 'unavailable'
  | 'invalid-data'
  | 'invalid-records'
  | 'changed-data'
  | 'write-failed';

export type CoffeeGradeCollectionLoadResult =
  | { ok: true; collection: CoffeeGradeCollection }
  | { ok: false; error: CoffeeGradeStorageError };

export type CoffeeGradeSaveResult =
  | { ok: true }
  | { ok: false; error: CoffeeGradeStorageError };

export interface CoffeeGradeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const COLLECTION_VERSION = 2;
// The account API's limits; a longer value would make the whole sync fail.
export const COFFEE_TEXT_LIMIT = 200;
const WATER_TEXT_LIMIT = 500;
export const NOTES_LIMIT = 2000;
const ID_LIMIT = 200;
const TAG_LIMIT = 100;

const SECTION_IDS = new Set<string>(CVA_SECTIONS.map(section => section.id));
const DEFECT_IDS = new Set<string>(CVA_DEFECTS.map(defect => defect.id));
const COFFEE_FIELDS = new Set(['name', 'brewMethod']);
const WATER_FIELDS = new Set(['sourceId', 'name']);

function resolveStorage(storage?: CoffeeGradeStorage): CoffeeGradeStorage | null {
  if (storage) return storage;
  try {
    if (typeof localStorage === 'undefined') return null;
    return {
      getItem: key => localStorage.getItem(getAccountSyncStorageKey(key)),
      setItem: (key, value) => localStorage.setItem(getAccountSyncStorageKey(key), value),
    };
  } catch {
    return null;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.trim() !== '' && value.length <= limit;
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isValidScores(value: unknown): value is CvaScores {
  if (!isObject(value)) return false;
  const entries = Object.entries(value);
  return entries.length === CVA_SECTIONS.length
    && entries.every(([key, score]) => (
      SECTION_IDS.has(key)
      && typeof score === 'number'
      && Number.isInteger(score)
      && score >= 1
      && score <= 9
    ));
}

function isValidCoffee(value: unknown): value is CoffeeGradeCoffee {
  return isObject(value) && Object.entries(value).every(([key, field]) => (
    COFFEE_FIELDS.has(key) && isText(field, COFFEE_TEXT_LIMIT)
  ));
}

function isValidWater(value: unknown): value is CoffeeGradeWater {
  return isObject(value)
    && Object.keys(value).every(key => WATER_FIELDS.has(key))
    && isText(value.sourceId, WATER_TEXT_LIMIT)
    && isText(value.name, WATER_TEXT_LIMIT);
}

function isValidGrade(value: unknown): value is CoffeeGrade {
  return isObject(value)
    && value.scoringVersion === 3
    && isText(value.id, ID_LIMIT)
    && isDate(value.createdAt)
    && isDate(value.updatedAt)
    && isValidCoffee(value.coffee)
    && isValidScores(value.scores)
    && (value.defect === undefined || (typeof value.defect === 'string' && DEFECT_IDS.has(value.defect)))
    && Array.isArray(value.flavorTags)
    && value.flavorTags.length <= TAG_LIMIT
    && value.flavorTags.every(tag => typeof tag === 'string' && FLAVOR_TAG_LABELS.has(tag))
    && new Set(value.flavorTags).size === value.flavorTags.length
    && (value.water === undefined || isValidWater(value.water))
    && (value.notes === undefined || isText(value.notes, NOTES_LIMIT));
}

function isValidRecordList(value: unknown): value is CoffeeGrade[] {
  if (!Array.isArray(value) || !value.every(isValidGrade)) return false;
  return new Set(value.map(record => record.id)).size === value.length;
}

function isValidDeletionMarkerList(value: unknown): value is CoffeeGradeDeletionMarker[] {
  if (!Array.isArray(value)) return false;
  if (!value.every(marker => isObject(marker) && isText(marker.id, ID_LIMIT) && isDate(marker.deletedAt))) {
    return false;
  }
  return new Set(value.map(marker => marker.id)).size === value.length;
}

function isValidCollection(value: unknown): value is CoffeeGradeCollection {
  return isObject(value)
    && isValidRecordList(value.records)
    && isValidDeletionMarkerList(value.deletions);
}

/** Water tastings (both earlier formats) were deleted for good on this day. */
const WATER_TASTINGS_RETIRED_AT = Date.parse('2026-12-04T00:00:00.000Z');

/**
 * Turns every water tasting from the retired formats into a deletion marker, so
 * the deletion spreads to the account and every device through the normal
 * merge. A marker is dated just after the tasting's last edit, and never before
 * the retirement day, so every device makes the very same marker.
 */
export function retireWaterTastings(
  records: readonly unknown[],
  deletions: readonly CoffeeGradeDeletionMarker[],
): { records: unknown[]; deletions: CoffeeGradeDeletionMarker[]; retired: number } {
  const kept: unknown[] = [];
  const markers = new Map(deletions.map(marker => [marker.id, marker]));
  let retired = 0;
  for (const record of records) {
    if (!isObject(record) || record.scoringVersion === 3 || typeof record.id !== 'string') {
      kept.push(record);
      continue;
    }
    const editedAt = typeof record.updatedAt === 'string' ? Date.parse(record.updatedAt) : NaN;
    const deletedAt = Math.max(
      WATER_TASTINGS_RETIRED_AT,
      Number.isFinite(editedAt) ? editedAt + 1 : 0,
    );
    const previous = markers.get(record.id);
    if (!previous || Date.parse(previous.deletedAt) < deletedAt) {
      markers.set(record.id, { id: record.id, deletedAt: new Date(deletedAt).toISOString() });
    }
    retired += 1;
  }
  return { records: kept, deletions: [...markers.values()], retired };
}

function serializeCollection(collection: CoffeeGradeCollection): string {
  return JSON.stringify({
    version: COLLECTION_VERSION,
    records: collection.records,
    deletions: collection.deletions,
  });
}

export function loadCoffeeGradeCollection(
  storage?: CoffeeGradeStorage,
): CoffeeGradeCollectionLoadResult {
  const target = resolveStorage(storage);
  if (!target) return { ok: false, error: 'unavailable' };

  let raw: string | null;
  try {
    raw = target.getItem(COFFEE_GRADE_STORAGE_KEY);
  } catch {
    return { ok: false, error: 'unavailable' };
  }
  if (raw === null) return { ok: true, collection: { records: [], deletions: [] } };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return { ok: false, error: 'invalid-data' };
  }

  // The first water tasting format stored a bare list.
  const stored = Array.isArray(parsed)
    ? { records: parsed, deletions: [] }
    : isObject(parsed)
      && parsed.version === COLLECTION_VERSION
      && Array.isArray(parsed.records)
      && isValidDeletionMarkerList(parsed.deletions)
      ? { records: parsed.records, deletions: parsed.deletions }
      : null;
  if (!stored) return { ok: false, error: 'invalid-data' };

  const kept = retireWaterTastings(stored.records, stored.deletions);
  const collection = { records: kept.records, deletions: kept.deletions };
  if (!isValidCollection(collection)) return { ok: false, error: 'invalid-data' };
  if (kept.retired > 0) {
    try {
      target.setItem(COFFEE_GRADE_STORAGE_KEY, serializeCollection(collection));
    } catch {
      // The tastings stay hidden and are written away at the next save.
    }
  }
  return { ok: true, collection };
}

export function saveCoffeeGradeCollection(
  collection: CoffeeGradeCollection,
  expectedCollection: CoffeeGradeCollection,
  storage?: CoffeeGradeStorage,
  notifyLocalChange = storage === undefined,
): CoffeeGradeSaveResult {
  if (!isValidCollection(collection) || !isValidCollection(expectedCollection)) {
    return { ok: false, error: 'invalid-records' };
  }
  const target = resolveStorage(storage);
  if (!target) return { ok: false, error: 'unavailable' };

  const current = loadCoffeeGradeCollection(target);
  if (!current.ok) return current;
  if (JSON.stringify(current.collection) !== JSON.stringify(expectedCollection)) {
    return { ok: false, error: 'changed-data' };
  }

  try {
    target.setItem(COFFEE_GRADE_STORAGE_KEY, serializeCollection(collection));
    if (notifyLocalChange) notifyAccountSyncLocalChange();
    return { ok: true };
  } catch {
    return { ok: false, error: 'write-failed' };
  }
}

export function replaceCoffeeGradeCollection(
  collection: CoffeeGradeCollection,
  storage?: CoffeeGradeStorage,
  notifyLocalChange = storage === undefined,
): CoffeeGradeSaveResult {
  const current = loadCoffeeGradeCollection(storage);
  if (!current.ok) return current;
  return saveCoffeeGradeCollection(collection, current.collection, storage, notifyLocalChange);
}

function trimmed(value: string | undefined, limit: number): string | undefined {
  const text = value?.trim().slice(0, limit).trim();
  return text ? text : undefined;
}

function normalizeDraft(draft: CoffeeGradeDraft): CoffeeGradeDraft {
  const name = trimmed(draft.coffee.name, COFFEE_TEXT_LIMIT);
  const brewMethod = trimmed(draft.coffee.brewMethod, COFFEE_TEXT_LIMIT);
  const waterName = trimmed(draft.water?.name, WATER_TEXT_LIMIT);
  const notes = trimmed(draft.notes, NOTES_LIMIT);
  return {
    coffee: {
      ...(name ? { name } : {}),
      ...(brewMethod ? { brewMethod } : {}),
    },
    scores: Object.fromEntries(
      CVA_SECTIONS.map(({ id }) => [id, draft.scores[id]]),
    ) as CvaScores,
    ...(draft.defect ? { defect: draft.defect } : {}),
    flavorTags: [...new Set(draft.flavorTags)].filter(tag => FLAVOR_TAG_LABELS.has(tag)).slice(0, TAG_LIMIT),
    ...(draft.water?.sourceId && waterName
      ? { water: { sourceId: draft.water.sourceId, name: waterName } }
      : {}),
    ...(notes ? { notes } : {}),
  };
}

function createRecordId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return `coffee-grade-${uuid ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`}`;
}

export function createCoffeeGrade(
  draft: CoffeeGradeDraft,
  now = new Date(),
  id = createRecordId(),
): CoffeeGrade {
  const timestamp = now.toISOString();
  return {
    id,
    scoringVersion: 3,
    ...normalizeDraft(draft),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function updateCoffeeGrade(
  record: CoffeeGrade,
  draft: CoffeeGradeDraft,
  now = new Date(),
): CoffeeGrade {
  const updatedAt = new Date(Math.max(now.getTime(), Date.parse(record.updatedAt) + 1));
  return {
    id: record.id,
    scoringVersion: 3,
    ...normalizeDraft(draft),
    createdAt: record.createdAt,
    updatedAt: updatedAt.toISOString(),
  };
}

export function createCoffeeGradeDeletionMarker(
  record: CoffeeGrade,
  now = new Date(),
  previous?: CoffeeGradeDeletionMarker,
): CoffeeGradeDeletionMarker {
  const deletedAt = new Date(Math.max(
    now.getTime(),
    Date.parse(record.updatedAt) + 1,
    previous ? Date.parse(previous.deletedAt) + 1 : 0,
  )).toISOString();
  return { id: record.id, deletedAt };
}

export function sortCoffeeGradesNewestFirst(records: readonly CoffeeGrade[]): CoffeeGrade[] {
  return records
    .map((record, index) => ({ record, index }))
    .sort((a, b) => Date.parse(b.record.createdAt) - Date.parse(a.record.createdAt) || a.index - b.index)
    .map(({ record }) => record);
}

/** History by coffee name, A–Z; unnamed cups go last. Only the shown list is sorted. */
export function sortCoffeeGradesByName(records: readonly CoffeeGrade[]): CoffeeGrade[] {
  const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });
  return records
    .map((record, index) => ({ record, index }))
    .sort((a, b) => {
      const nameA = a.record.coffee.name;
      const nameB = b.record.coffee.name;
      if (!nameA || !nameB) return Number(!nameA) - Number(!nameB) || a.index - b.index;
      return collator.compare(nameA, nameB) || a.index - b.index;
    })
    .map(({ record }) => record);
}

export type CoffeeWaterGroup = 'Alchemist' | 'Watermancer';

export interface CoffeeWaterSource {
  sourceId: string;
  name: string;
}

export interface CoffeeWaterOption extends CoffeeWaterSource {
  group: CoffeeWaterGroup;
}

export function buildCoffeeWaterOptions(
  alchemistSources: ReadonlyArray<CoffeeWaterSource>,
  watermancerSources: ReadonlyArray<CoffeeWaterSource>,
): CoffeeWaterOption[] {
  const seenSourceIds = new Set<string>();
  const appendGroup = (
    sources: ReadonlyArray<CoffeeWaterSource>,
    group: CoffeeWaterGroup,
  ): CoffeeWaterOption[] => sources.map(source => {
    if (!source.sourceId.trim() || !source.name.trim()) {
      throw new Error('Coffee grading water sources need a source ID and name.');
    }
    if (seenSourceIds.has(source.sourceId)) {
      throw new Error(`Duplicate coffee grading water source ID: ${source.sourceId}`);
    }
    seenSourceIds.add(source.sourceId);
    return { sourceId: source.sourceId, name: source.name, group };
  });

  return [
    ...appendGroup(alchemistSources, 'Alchemist'),
    ...appendGroup(watermancerSources, 'Watermancer'),
  ];
}

function waterSortName(name: string): string {
  return name.trim().replace(/^(?:Recipe|Profile) · /i, '').trim();
}

export function sortCoffeeWaterOptionsByName(
  options: readonly CoffeeWaterOption[],
): CoffeeWaterOption[] {
  const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });
  const groupOrder = (group: CoffeeWaterGroup) => group === 'Alchemist' ? 0 : 1;
  return options
    .map((option, index) => ({ option, index }))
    .sort((a, b) => (
      groupOrder(a.option.group) - groupOrder(b.option.group)
      || collator.compare(waterSortName(a.option.name), waterSortName(b.option.name))
      || a.index - b.index
    ))
    .map(({ option }) => option);
}

/** This device's last water and brew method, so the next card starts there. */
const LAST_CHOICES_KEY = 'cwm.coffeeGrading.lastChoices.v1';

export interface CoffeeGradeLastChoices {
  waterSourceId?: string;
  brewMethod?: string;
}

export function loadCoffeeGradeLastChoices(): CoffeeGradeLastChoices {
  try {
    const parsed = JSON.parse(localStorage.getItem(LAST_CHOICES_KEY) ?? '{}') as unknown;
    if (!isObject(parsed)) return {};
    return {
      ...(typeof parsed.waterSourceId === 'string' ? { waterSourceId: parsed.waterSourceId } : {}),
      ...(typeof parsed.brewMethod === 'string' ? { brewMethod: parsed.brewMethod } : {}),
    };
  } catch {
    return {};
  }
}

export function saveCoffeeGradeLastChoices(choices: CoffeeGradeLastChoices): void {
  try {
    localStorage.setItem(LAST_CHOICES_KEY, JSON.stringify(choices));
  } catch {
    // Only a convenience; the grade itself is already saved.
  }
}
