export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;

export const RAIL_Y = 178;
export const PIT_WATER_Y = 668;
export const MIN_RIG_X = 96;
export const MAX_RIG_X = 1184;

export const RIG = {
  WIDTH: 92,
  HEIGHT: 48,
  SPEED: 520,
  ACCEL: 2800,
  DRAG: 9.5,
  INTERACT_RANGE: 175,
  ANCHOR_RANGE: 215,
  PULSE_RANGE: 230,
  PULSE_COOLDOWN: 0.45,
};

export const FLYWHEEL = {
  MIN_RPM: -100,
  MAX_RPM: 145,
  SPIN_ACCEL: 88,
  FRICTION: 19,
  OPTIMAL_MIN: 52,
  OPTIMAL_MAX: 96,
  OVERDRIVE_THRESHOLD: 102,
  CONDENSE_RATE: 34, // % per second at ideal RPM
  CONDENSE_RATE_LOW: 9,
  BACKSPIN_IMPULSE: -95,
};

export const THERMAL = {
  MAX_HEAT: 100,
  PASSIVE_COOL: 6.5,
  SPIN_HEAT_RATE: 11.5,
  OVERDRIVE_HEAT_RATE: 22.0,
  BACKSPIN_HEAT_BURST: 14,
  BACKSPIN_HEAT_RATE: 12.5,
  VENT_COOL_AMOUNT: 36,
  VENT_RPM_PENALTY: 22,
  VENT_COOLDOWN: 0.65,
  WARN_THRESHOLD: 70,
  CRITICAL_THRESHOLD: 88,
  MELTDOWN_GRACE: 0.85,
};

export const TOKEN = {
  RADIUS: 16,
  GRAVITY: 980,
  BOUNCE: 0.32,
  GROUND_FRICTION: 2.35,
  AIR_DRAG: 0.45,
  MAX_SPEED_X: 430,
  WIND_MULTIPLIER: 1.0,
  ANCHOR_DAMPING: 12.0,
  PULSE_FORCE: 245,
  RIG_MAGNET_PULL: 290,
  SPAWN_SPEED_Y: -220,
};

export const SCORE = {
  CONDENSE_PURE: 120,
  DELIVER_ELIXIR: 300,
  VENT_SAFE: 40,
  STABILIZE_SPIKE: 150,
  SAVED_TOKEN_WIND: 60,
  STAGE_CLEAR_BONUS: 400,
  RESERVE_BONUS: 150,
};

export const PALETTE = {
  bgDark: '#06141a',
  bgMid: '#0c2731',
  waterDeep: '#06202a',
  waterSurface: '#187c8a',
  brass: '#d6a456',
  brassBright: '#f2cb7c',
  brassDark: '#6e4d1f',
  copper: '#c86d42',
  cyan: '#38e4d7',
  cyanSoft: '#8ff9ef',
  amber: '#f59e0b',
  violet: '#a78bfa',
  danger: '#f4564b',
  success: '#46e094',
  steel: '#26434d',
  steelLight: '#496e7a',
};
