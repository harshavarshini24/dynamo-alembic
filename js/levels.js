/**
 * Level blueprints for G0517: Dynamo Alembic.
 * Level 1: Guided calm starter stage in a calm section of hydroelectric turbine pits.
 * Level 2: Advanced multi-node stage with periodic wind gusts, unguarded ledges, and backspin torque spikes.
 */
export const LEVELS = [
  {
    id: 1,
    code: 'L1 · CALM PIT',
    name: 'Calm Turbine Pit',
    subtitle: 'Guided starter stage — practice condensing pure elixirs without overheating flasks.',
    targetElixirs: 3,
    startingIntegrity: 3,
    targetTime: 65,
    playerStartX: 430,
    guided: true,
    tip: 'Hold Space near a coil to enter the GREEN RPM band · Press Q to vent flask heat',

    ledges: [
      {
        id: 'l1-left',
        x: 185,
        y: 515,
        w: 395,
        h: 24,
        guardLeft: true,
        guardRight: false,
      },
      {
        id: 'l1-center',
        x: 605,
        y: 515,
        w: 420,
        h: 24,
        guardLeft: false,
        guardRight: true,
      },
    ],

    nodes: [
      {
        id: 'A1',
        label: 'NODE α',
        x: 340,
        y: 350,
        outletX: 340,
        outletY: 455,
        ejectVx: 105,
        heatScale: 0.9,
        condenseScale: 1.15,
        startHeat: 12,
        startRpm: 16,
      },
      {
        id: 'A2',
        label: 'NODE β',
        x: 750,
        y: 350,
        outletX: 750,
        outletY: 455,
        ejectVx: 90,
        heatScale: 0.95,
        condenseScale: 1.05,
        startHeat: 8,
        startRpm: 0,
      },
    ],

    collectors: [
      {
        id: 'C1',
        label: 'PURE VIAL',
        x: 918,
        y: 443,
        w: 78,
        h: 72,
      },
    ],

    wind: {
      enabled: false,
      intervalMin: 12,
      intervalMax: 16,
      warnDuration: 2.5,
      gustDuration: 3.0,
      strengthMin: 60,
      strengthMax: 90,
    },

    torque: {
      enabled: false,
      intervalMin: 11,
      intervalMax: 15,
      warnDuration: 2.2,
    },
  },

  {
    id: 2,
    code: 'L2 · MULTI-NODE GALE',
    name: 'Multi-Node Gale',
    subtitle: 'Isolate pure elixirs while wind gusts push tokens off unguarded ledges and backspin torque spikes strike!',
    targetElixirs: 5,
    startingIntegrity: 3,
    targetTime: 95,
    playerStartX: 640,
    guided: false,
    tip: 'Watch wind banners & torque arcs! Use Shift to anchor tokens and rush spiked nodes',

    ledges: [
      {
        id: 'l2-left',
        x: 110,
        y: 525,
        w: 315,
        h: 22,
        guardLeft: false,
        guardRight: false,
      },
      {
        id: 'l2-center',
        x: 470,
        y: 495,
        w: 340,
        h: 22,
        guardLeft: false,
        guardRight: false,
      },
      {
        id: 'l2-right',
        x: 855,
        y: 525,
        w: 315,
        h: 22,
        guardLeft: false,
        guardRight: false,
      },
    ],

    nodes: [
      {
        id: 'B1',
        label: 'NODE α',
        x: 265,
        y: 345,
        outletX: 265,
        outletY: 452,
        ejectVx: 82,
        heatScale: 1.05,
        condenseScale: 1.08,
        startHeat: 16,
        startRpm: 12,
      },
      {
        id: 'B2',
        label: 'NODE β',
        x: 640,
        y: 325,
        outletX: 640,
        outletY: 432,
        ejectVx: 0,
        heatScale: 1.12,
        condenseScale: 1.18,
        startHeat: 22,
        startRpm: 20,
      },
      {
        id: 'B3',
        label: 'NODE γ',
        x: 1015,
        y: 345,
        outletX: 1015,
        outletY: 452,
        ejectVx: -82,
        heatScale: 1.05,
        condenseScale: 1.08,
        startHeat: 14,
        startRpm: 8,
      },
    ],

    collectors: [
      {
        id: 'C2-LEFT',
        label: 'VIAL I',
        x: 520,
        y: 423,
        w: 70,
        h: 72,
      },
      {
        id: 'C2-RIGHT',
        label: 'VIAL II',
        x: 690,
        y: 423,
        w: 70,
        h: 72,
      },
    ],

    wind: {
      enabled: true,
      intervalMin: 6.2,
      intervalMax: 9.0,
      warnDuration: 2.0,
      gustDuration: 3.1,
      strengthMin: 165,
      strengthMax: 245,
    },

    torque: {
      enabled: true,
      intervalMin: 6.8,
      intervalMax: 9.8,
      warnDuration: 1.85,
    },
  },
];

export function getLevelConfig(levelId) {
  return LEVELS.find((lvl) => lvl.id === levelId) || LEVELS[0];
}
