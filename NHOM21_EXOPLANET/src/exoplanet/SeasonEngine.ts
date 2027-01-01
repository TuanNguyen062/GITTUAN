import * as THREE from 'three';

export interface SeasonDefinition {
  name: string;
  temperature: number;
  foliage: string;
  snow: number;
  daylight: number;
  rain: number;
  fog: number;
}

export const SEASONS_LIST: SeasonDefinition[] = [
  {
    name: 'Mùa xuân',
    temperature: 20,
    foliage: '#79b84c',
    snow: 0,
    daylight: 12,
    rain: 0.4,
    fog: 0.15,
  },
  {
    name: 'Mùa hè',
    temperature: 32,
    foliage: '#348c35',
    snow: 0,
    daylight: 15,
    rain: 0.25,
    fog: 0.05,
  },
  {
    name: 'Mùa thu',
    temperature: 14,
    foliage: '#d18b38',
    snow: 0,
    daylight: 11,
    rain: 0.5,
    fog: 0.35,
  },
  {
    name: 'Mùa đông',
    temperature: -8,
    foliage: '#778899',
    snow: 1,
    daylight: 8,
    rain: 0,
    fog: 0.45,
  },
];

export interface SeasonEngineState {
  name: string;
  temperature: number;
  foliage: THREE.Color;
  snow: number;
  daylight: number;
  rain: number;
  fog: number;
  progress: number;
  year: number;
}

export class SeasonEngine {
  public daysPerSeason: number;
  public day = 0;

  constructor(daysPerSeason = 15) {
    this.daysPerSeason = Math.max(1, daysPerSeason);
  }

  public update(day: number): SeasonEngineState {
    this.day = Math.max(0, day);
    const index = Math.floor(this.day / this.daysPerSeason) % 4;
    const progress = (this.day % this.daysPerSeason) / this.daysPerSeason;

    const current = SEASONS_LIST[index];
    const next = SEASONS_LIST[(index + 1) % 4];
    const t = THREE.MathUtils.smoothstep(progress, 0.75, 1);
    const lerp = THREE.MathUtils.lerp;

    return {
      name: current.name,
      temperature: lerp(current.temperature, next.temperature, t),
      foliage: new THREE.Color(current.foliage).lerp(new THREE.Color(next.foliage), t),
      snow: lerp(current.snow, next.snow, t),
      daylight: lerp(current.daylight, next.daylight, t),
      rain: lerp(current.rain, next.rain, t),
      fog: lerp(current.fog, next.fog, t),
      progress,
      year: Math.floor(this.day / (this.daysPerSeason * 4)) + 1,
    };
  }
}
