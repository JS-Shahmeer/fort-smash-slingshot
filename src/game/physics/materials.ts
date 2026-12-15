import type { Material } from '@/art/Block';

export type MaterialSpec = {
  density: number;
  friction: number;
  restitution: number;
  /** Health of a 2000-unit² block; scales with the square root of area. */
  baseHealth: number;
  /** Points for destroying a 2000-unit² block. */
  basePoints: number;
  /** Sound + particle colour keys. */
  crackSound: 'woodCrack' | 'iceShatter' | 'stoneThud';
  particle: string[];
};

export const MATERIALS: Record<Material, MaterialSpec> = {
  wood: {
    density: 0.0012,
    friction: 0.75,
    restitution: 0.08,
    baseHealth: 110,
    basePoints: 500,
    crackSound: 'woodCrack',
    particle: ['#B5733B', '#8A5428', '#D0924F'],
  },
  ice: {
    density: 0.0009,
    friction: 0.25,
    restitution: 0.1,
    baseHealth: 45,
    basePoints: 400,
    crackSound: 'iceShatter',
    particle: ['#A8E6FF', '#FFFFFF', '#7CCBF0'],
  },
  stone: {
    density: 0.0026,
    friction: 0.9,
    restitution: 0.04,
    baseHealth: 260,
    basePoints: 800,
    crackSound: 'stoneThud',
    particle: ['#8D99AE', '#5C677D', '#B5BFCD'],
  },
};

export function blockHealth(m: Material, w: number, h: number) {
  return MATERIALS[m].baseHealth * Math.sqrt((w * h) / 2000);
}

export function blockPoints(m: Material, w: number, h: number) {
  return Math.round((MATERIALS[m].basePoints * Math.sqrt((w * h) / 2000)) / 50) * 50;
}
