export interface RadarBlip {
  id: string;
  relX: number; // relative lateral distance in meters (player frame)
  relZ: number; // relative forward distance in meters (player frame)
  isBoss: boolean;
  hpRatio: number;
  destroyed: boolean;
}

export interface ScreenWaypoint {
  visible: boolean;
  x: number; // 0 to 100 percentage of screen width
  y: number; // 0 to 100 percentage of screen height
  distanceMeters: number;
  label: string;
  hpRatio: number;
}

export interface EnemyScreenMarker {
  id: string;
  name: string;
  isBoss: boolean;
  x: number;
  y: number;
  distanceMeters: number;
  hpRatio: number;
  locked: boolean;
}

export interface HudState {
  mph: number;
  rpmRatio: number; // 0 to 1
  gear: number;
  nitroCharge: number; // 0 to 5 bars (continuous 0..1)
  isBoosting: boolean;
  hullIntegrity: number; // 0 to 100
  repairCharges: number;
  thunderpoonAmmo: number; // e.g., 11 in screenshot
  vulcanAmmo: number; // e.g., 18 in screenshot
  convoyDistanceMeters: number;
  convoyBossHpRatio: number;
  escortsAlive: number;
  escortsTotal: number;
  convoyDestroyedCount: number;
  scrapCollected: number;
  headingDeg: number; // 0 = N, 90 = E, etc.
  radarBlips: RadarBlip[];
  convoyWaypoint: ScreenWaypoint;
  enemyMarkers: EnemyScreenMarker[];
  combatMessage: string | null;
  cameraMode: 'SAND_CHASE' | 'LOW_INTERCEPT' | 'CINEMATIC';
}

export interface VehicleTuning {
  spikeScale: number; // 0.7 to 1.6
  engineStage: number; // 1, 2, 3 (affects top speed & acceleration)
  dustIntensity: number; // 0.5 to 1.5
  timeOfDay: 'SCORCHED_NOON' | 'BLOOD_DUSK' | 'SANDSTORM_HAZE';
}
