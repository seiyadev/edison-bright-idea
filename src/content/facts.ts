export type InventionId = 'microphone' | 'phonograph' | 'bulb' | 'electric' | 'kinetoscope';

export interface Invention {
  id: InventionId;
  name: string;
  tag: string;
  lines: string[];
  short: string;
}

export const INVENTIONS: Invention[] = [
  {
    id: 'microphone',
    name: 'Carbon Microphone',
    tag: 'Menlo Park lab',
    lines: ['Edison improved the <b>carbon microphone</b>.', 'People could hear voices better on the <b>telephone</b>.'],
    short: 'Better voices on the telephone',
  },
  {
    id: 'phonograph',
    name: 'Phonograph',
    tag: 'Menlo Park lab',
    lines: ['The <b>phonograph</b> can <b>record</b> sounds.', 'Then it can <b>play</b> the sounds again!'],
    short: 'Records and plays sounds',
  },
  {
    id: 'bulb',
    name: 'Light Bulb',
    tag: '1879',
    lines: ['In <b>1879</b>, Edison made a better <b>light bulb</b>.', 'It had a <b>bamboo</b> filament and lasted a long time.'],
    short: 'Light for everybody',
  },
  {
    id: 'electric',
    name: 'Electrical System',
    tag: 'Electricity',
    lines: ['Edison helped to bring <b>electricity</b>', 'to <b>homes</b> and <b>businesses</b>.'],
    short: 'Electricity for homes',
  },
  {
    id: 'kinetoscope',
    name: 'Kinetoscope',
    tag: 'Movies',
    lines: ['The <b>Kinetoscope</b> showed <b>moving pictures</b>.', 'It helped to start the <b>cinema</b>!'],
    short: 'Moving pictures',
  },
];

export const INVENTION_BY_ID = Object.fromEntries(INVENTIONS.map((i) => [i.id, i])) as Record<InventionId, Invention>;

export const FINAL_FACT = [
  'Thomas Alva Edison registered <b>1,093 patents</b>!',
  'He died on October 18, 1931, in West Orange, New Jersey.',
];

export const INTRO_TOAST = "Hi! I'm Thomas Edison. Let's find my 5 inventions!";
