export type WorldId = 1 | 2 | 3;

export type WorldTheme = {
  id: WorldId;
  name: string;
  tagline: string;
  /** Card / background colours for this world. */
  skyTop: string;
  skyBottom: string;
  ground: string;
  groundDark: string;
  accent: string;
};

export const LEVELS_PER_WORLD = 10;

export const WORLDS: WorldTheme[] = [
  {
    id: 1,
    name: 'Sunny Orchard',
    tagline: 'Wooden forts among the fruit trees',
    skyTop: '#6EC6FF',
    skyBottom: '#BDEBFF',
    ground: '#5CB85C',
    groundDark: '#3E8E41',
    accent: '#FF8C1A',
  },
  {
    id: 2,
    name: 'Frosty Peaks',
    tagline: 'Slippery ice towers on the mountains',
    skyTop: '#7FA8E8',
    skyBottom: '#E3F2FF',
    ground: '#EAF6FF',
    groundDark: '#A9CBE6',
    accent: '#4FA8F0',
  },
  {
    id: 3,
    name: 'Goblin Castle',
    tagline: 'Stone walls of the goblin king',
    skyTop: '#5B4B8A',
    skyBottom: '#F2A65A',
    ground: '#6E8B3D',
    groundDark: '#4B5F2A',
    accent: '#8D99AE',
  },
];

export const levelId = (world: WorldId, index: number) => `${world}-${index}`;

export const getWorld = (id: number) => WORLDS.find((w) => w.id === id) ?? WORLDS[0];
