import { useCallback, useEffect, useRef, useState } from 'react';
import { WastelandCanvas } from './components/WastelandCanvas';
import { WastelandHUD } from './components/WastelandHUD';
import { HudState, VehicleTuning } from './game/types';
import { wastelandAudio } from './audio/WastelandAudio';

const INITIAL_HUD: HudState = {
  mph: 98,
  rpmRatio: 0.72,
  gear: 4,
  nitroCharge: 1.0,
  isBoosting: false,
  hullIntegrity: 100,
  repairCharges: 8,
  thunderpoonAmmo: 11,
  vulcanAmmo: 18,
  convoyDistanceMeters: 380,
  convoyBossHpRatio: 1.0,
  escortsAlive: 4,
  escortsTotal: 4,
  convoyDestroyedCount: 0,
  scrapCollected: 240,
  headingDeg: 0,
  radarBlips: [
    { id: 'boss-goliath', relX: 0, relZ: -175, isBoss: true, hpRatio: 1, destroyed: false },
    { id: 'escort-1', relX: -12, relZ: -135, isBoss: false, hpRatio: 1, destroyed: false },
    { id: 'escort-2', relX: 12, relZ: -105, isBoss: false, hpRatio: 1, destroyed: false },
    { id: 'escort-3', relX: -8, relZ: -75, isBoss: false, hpRatio: 1, destroyed: false },
    { id: 'escort-4', relX: 8, relZ: -45, isBoss: false, hpRatio: 1, destroyed: false },
  ],
  convoyWaypoint: {
    visible: true,
    x: 50,
    y: 12,
    distanceMeters: 380,
    label: 'CONVOY INTERCEPT',
    hpRatio: 1.0,
  },
  enemyMarkers: [],
  combatMessage: null,
  cameraMode: 'SAND_CHASE',
};

export function App() {
  const [hud, setHud] = useState<HudState>(INITIAL_HUD);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [cameraMode, setCameraMode] = useState<'SAND_CHASE' | 'LOW_INTERCEPT' | 'CINEMATIC'>(
    'SAND_CHASE'
  );
  const [tuning, setTuning] = useState<VehicleTuning>({
    spikeScale: 1.08,
    engineStage: 1,
    dustIntensity: 1.0,
    timeOfDay: 'SCORCHED_NOON',
  });

  const actionTriggerRef = useRef({
    resetConvoy: false,
    triggerRepair: false,
    fireThunderpoon: false,
    triggerBoost: false,
  });

  const handleUpdateHud = useCallback((nextHud: HudState) => {
    setHud(nextHud);
  }, []);

  const handleToggleMute = useCallback(() => {
    wastelandAudio.init();
    const next = !wastelandAudio.getMuted();
    wastelandAudio.setMuted(next);
    setIsMuted(next);
  }, []);

  const handleCycleCamera = useCallback(() => {
    setCameraMode((prev) =>
      prev === 'SAND_CHASE'
        ? 'LOW_INTERCEPT'
        : prev === 'LOW_INTERCEPT'
        ? 'CINEMATIC'
        : 'SAND_CHASE'
    );
  }, []);

  const handleChangeTuning = useCallback((partial: Partial<VehicleTuning>) => {
    setTuning((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleResetConvoy = useCallback(() => {
    actionTriggerRef.current.resetConvoy = true;
  }, []);

  const handleTriggerRepair = useCallback(() => {
    actionTriggerRef.current.triggerRepair = true;
  }, []);

  const handleFireThunderpoon = useCallback(() => {
    wastelandAudio.init();
    actionTriggerRef.current.fireThunderpoon = true;
  }, []);

  const handleTriggerBoost = useCallback(() => {
    wastelandAudio.init();
    actionTriggerRef.current.triggerBoost = true;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyC') {
        handleCycleCamera();
      } else if (e.code === 'KeyM') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleCycleCamera, handleToggleMute]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#B87338]">
      <WastelandCanvas
        tuning={tuning}
        cameraMode={cameraMode}
        onUpdateHud={handleUpdateHud}
        actionTriggerRef={actionTriggerRef}
      />
      <WastelandHUD
        hud={hud}
        tuning={tuning}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onChangeTuning={handleChangeTuning}
        onCycleCamera={handleCycleCamera}
        onResetConvoy={handleResetConvoy}
        onTriggerRepair={handleTriggerRepair}
        onFireThunderpoon={handleFireThunderpoon}
        onTriggerBoost={handleTriggerBoost}
      />
    </main>
  );
}

export default App;
