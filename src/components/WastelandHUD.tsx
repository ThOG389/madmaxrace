import React, { useState } from 'react';
import { Volume2, VolumeX, Wrench, Camera, RotateCcw, Crosshair, Flame, ShieldAlert } from 'lucide-react';
import { HudState, VehicleTuning } from '../game/types';

interface WastelandHUDProps {
  hud: HudState;
  tuning: VehicleTuning;
  isMuted: boolean;
  onToggleMute: () => void;
  onChangeTuning: (next: Partial<VehicleTuning>) => void;
  onCycleCamera: () => void;
  onResetConvoy: () => void;
  onTriggerRepair: () => void;
  onFireThunderpoon: () => void;
  onTriggerBoost: () => void;
}

export const WastelandHUD: React.FC<WastelandHUDProps> = ({
  hud,
  tuning,
  isMuted,
  onToggleMute,
  onChangeTuning,
  onCycleCamera,
  onResetConvoy,
  onTriggerRepair,
  onFireThunderpoon,
  onTriggerBoost,
}) => {
  const [showGarage, setShowGarage] = useState(false);
  const [showControlsHint, setShowControlsHint] = useState(true);

  // Calculate 5 vertical bar fill levels (matching the 5 vertical white/amber bars at bottom-right of screenshot)
  const activeBars = Math.round(hud.nitroCharge * 5);

  // Compass strip calculation
  const compassPoints = [
    { deg: 0, label: 'N' },
    { deg: 45, label: 'NE' },
    { deg: 90, label: 'E' },
    { deg: 135, label: 'SE' },
    { deg: 180, label: 'S' },
    { deg: 225, label: 'SW' },
    { deg: 270, label: 'W' },
    { deg: 315, label: 'NW' },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none">
      {/* Subtle sun-bleached desert lens vignette */}
      <div className="wasteland-vignette wasteland-grit absolute inset-0 pointer-events-none" />

      {/* =====================================================================
          TOP-LEFT: CONVOY INTERCEPT OBJECTIVE READOUT (matches screenshot)
         ===================================================================== */}
      <div className="absolute top-5 left-6 flex flex-col gap-1.5">
        <div className="flex items-center gap-2 text-[11px] tracking-[0.18em] text-[#E5A93C]/65 uppercase font-mono-hud">
          <span>SECTOR 04 // GREAT SALT FLATS</span>
          <span>•</span>
          <span>WAR RIG TRACKED</span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Orange diamond/arrow objective icon matching top-left of screenshot */}
          <div className="relative flex h-5 w-5 items-center justify-center">
            <div className="h-3.5 w-3.5 rotate-45 border border-[#E5A93C] bg-[#D96B27]/80 shadow-[0_0_8px_rgba(217,107,39,0.7)]" />
            <div className="absolute h-1.5 w-1.5 rotate-45 bg-[#F4EFE6]" />
          </div>

          <div className="flex items-baseline gap-2.5 text-[#E5A93C]/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
            <span className="font-teko text-2xl font-semibold tracking-[0.14em] uppercase">
              CONVOY INTERCEPT
            </span>
            <span className="font-mono-hud text-sm font-bold text-[#F4EFE6]/85">
              {hud.convoyDistanceMeters}m
            </span>
          </div>
        </div>

        {/* Subtle Convoy Lead Integrity & Escort Skulls */}
        <div className="mt-0.5 flex items-center gap-3 pl-7">
          <div className="h-1.5 w-36 overflow-hidden bg-[#241308]/60 border border-[#E5A93C]/25">
            <div
              className="h-full bg-gradient-to-r from-[#D9381E] via-[#D96B27] to-[#E5A93C] transition-all duration-150"
              style={{ width: `${Math.max(0, Math.min(100, hud.convoyBossHpRatio * 100))}%` }}
            />
          </div>
          <span className="font-mono-hud text-[10px] tracking-wider text-[#F4EFE6]/70">
            ESCORTS {hud.escortsAlive}/{hud.escortsTotal}
          </span>
        </div>
      </div>

      {/* =====================================================================
          TOP-CENTER: HORIZON COMPASS & FLOATING SMOKE COLUMN WAYPOINT
          (Matches the centered "CONVOY INTERCEPT 380m" on the smoke plume!)
         ===================================================================== */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 flex flex-col items-center">
        {/* Faint top compass tick strip */}
        <div className="relative h-5 w-72 overflow-hidden border-b border-[#F4EFE6]/15 opacity-55">
          <div className="absolute inset-x-0 top-0 flex justify-between px-4 text-[9px] font-mono-hud tracking-widest text-[#F4EFE6]/75">
            {compassPoints.slice(0, 5).map((pt) => (
              <div key={pt.label} className="flex flex-col items-center">
                <div className="h-1.5 w-[1px] bg-[#F4EFE6]/50 mb-0.5" />
                <span>{pt.label}</span>
              </div>
            ))}
          </div>
          {/* Center lubber tick */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-2 w-0.5 bg-[#E5A93C]" />
        </div>
      </div>

      {/* Floating 3D-projected waypoint label over the smoke column (or fixed upper-center like screenshot) */}
      {hud.convoyWaypoint.visible && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
          style={{
            left: `${Math.max(18, Math.min(82, hud.convoyWaypoint.x))}%`,
            top: `${Math.max(10, Math.min(35, hud.convoyWaypoint.y))}%`,
          }}
        >
          <div className="flex items-center gap-2 px-2.5 py-0.5 text-[#E5A93C]/85 drop-shadow-[0_1px_4px_rgba(20,10,4,0.75)]">
            <span className="inline-block h-2.5 w-2.5 rotate-45 border border-[#E5A93C] bg-[#D96B27]/85" />
            <span className="font-teko text-[21px] font-semibold tracking-[0.15em] text-[#F4EFE6]/85 uppercase">
              CONVOY INTERCEPT
            </span>
            <span className="font-teko text-[21px] font-semibold tracking-[0.08em] text-[#E5A93C]/90">
              {hud.convoyDistanceMeters}m
            </span>
          </div>
        </div>
      )}

      {/* Floating Lock-On / Enemy Vehicle Reticles when close */}
      {hud.enemyMarkers.map((m) => (
        <div
          key={m.id}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${m.x}%`, top: `${m.y}%` }}
        >
          <div className="flex flex-col items-center">
            {m.locked && (
              <div className="mb-1 flex items-center gap-1 rounded bg-[#180C05]/75 px-1.5 py-0.5 border border-[#D9381E]/60">
                <Crosshair className="h-3 w-3 text-[#D9381E] animate-spin" />
                <span className="font-mono-hud text-[9px] font-bold text-[#F4EFE6] uppercase">
                  {m.name} • {m.distanceMeters}m
                </span>
              </div>
            )}
            <div className="h-1 w-12 overflow-hidden bg-black/50 border border-[#F4EFE6]/20">
              <div
                className={`h-full ${m.isBoss ? 'bg-[#E5A93C]' : 'bg-[#D9381E]'}`}
                style={{ width: `${Math.max(0, m.hpRatio * 100)}%` }}
              />
            </div>
          </div>
        </div>
      ))}

      {/* Combat / Convoy Takedown Banner */}
      {hud.combatMessage && (
        <div className="
          absolute top-22 left-1/2 -translate-x-1/2
          animate-pulse-amber border-y border-[#E5A93C]/50
          bg-gradient-to-r from-transparent via-[#1F1007]/80 to-transparent
          px-10 py-1.5 text-center
        ">
          <div className="font-teko text-2xl tracking-[0.22em] text-[#E5A93C] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            {hud.combatMessage}
          </div>
        </div>
      )}

      {/* =====================================================================
          TOP-RIGHT: SUBTLE INTERACTIVE CONTROLS & GARAGE TUNER
         ===================================================================== */}
      <div className="pointer-events-auto absolute top-5 right-6 flex items-center gap-2">
        <button
          onClick={() => setShowControlsHint((v) => !v)}
          className="flex items-center gap-1.5 rounded border border-[#F4EFE6]/20 bg-[#1E1108]/55 px-2.5 py-1 text-xs font-mono-hud tracking-wider text-[#F4EFE6]/85 backdrop-blur-xs hover:border-[#E5A93C] hover:text-[#E5A93C] transition cursor-pointer"
          title="Toggle Controls Guide"
        >
          <span>KEYS</span>
        </button>

        <button
          onClick={onCycleCamera}
          className="flex items-center gap-1.5 rounded border border-[#F4EFE6]/20 bg-[#1E1108]/55 px-2.5 py-1 text-xs font-mono-hud tracking-wider text-[#F4EFE6]/85 backdrop-blur-xs hover:border-[#E5A93C] hover:text-[#E5A93C] transition cursor-pointer"
          title="Cycle Camera Angle (C)"
        >
          <Camera className="h-3.5 w-3.5 text-[#E5A93C]" />
          <span className="hidden sm:inline">{hud.cameraMode.replace('_', ' ')}</span>
        </button>

        <button
          onClick={() => setShowGarage((v) => !v)}
          className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-mono-hud tracking-wider backdrop-blur-xs transition cursor-pointer ${
            showGarage
              ? 'border-[#E5A93C] bg-[#D96B27]/35 text-[#F4EFE6]'
              : 'border-[#F4EFE6]/20 bg-[#1E1108]/55 text-[#F4EFE6]/85 hover:border-[#E5A93C]'
          }`}
          title="Open Magnum Interceptor Garage"
        >
          <Wrench className="h-3.5 w-3.5 text-[#E5A93C]" />
          <span>GARAGE</span>
        </button>

        <button
          onClick={onResetConvoy}
          className="flex items-center gap-1.5 rounded border border-[#F4EFE6]/20 bg-[#1E1108]/55 px-2.5 py-1 text-xs font-mono-hud tracking-wider text-[#F4EFE6]/85 backdrop-blur-xs hover:border-[#E5A93C] hover:text-[#E5A93C] transition cursor-pointer"
          title="Respawn Convoy Ahead"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#E5A93C]" />
          <span className="hidden md:inline">INTERCEPT</span>
        </button>

        <button
          onClick={onToggleMute}
          className="flex items-center justify-center rounded border border-[#F4EFE6]/20 bg-[#1E1108]/55 p-1.5 text-[#F4EFE6]/85 backdrop-blur-xs hover:border-[#E5A93C] hover:text-[#E5A93C] transition cursor-pointer"
          title={isMuted ? 'Unmute V8 Engine Audio' : 'Mute Audio'}
        >
          {isMuted ? <VolumeX className="h-4 w-4 text-[#D9381E]" /> : <Volume2 className="h-4 w-4 text-[#E5A93C]" />}
        </button>
      </div>

      {/* Collapsible Controls Strip */}
      {showControlsHint && (
        <div className="pointer-events-auto absolute top-14 right-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded border border-[#E5A93C]/25 bg-[#1B0E06]/65 px-3.5 py-1.5 text-[11px] font-mono-hud text-[#F4EFE6]/80 backdrop-blur-xs">
          <span><strong className="text-[#E5A93C]">W/A/S/D</strong> DRIVE & DRIFT</span>
          <span><strong className="text-[#E5A93C]">SHIFT / SPACE</strong> NITRO BOOST</span>
          <span><strong className="text-[#E5A93C]">CLICK / F</strong> VULCAN TURRET</span>
          <span><strong className="text-[#E5A93C]">R-CLICK / E</strong> THUNDERPOON</span>
          <span><strong className="text-[#E5A93C]">R</strong> REPAIR</span>
        </div>
      )}

      {/* Collapsible Wasteland Garage Modal */}
      {showGarage && (
        <div className="pointer-events-auto absolute top-24 right-6 w-76 rounded border border-[#E5A93C]/40 bg-[#190D05]/88 p-4 text-[#F4EFE6] shadow-2xl backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between border-b border-[#E5A93C]/25 pb-2">
            <div>
              <h3 className="font-teko text-xl tracking-[0.14em] text-[#E5A93C] uppercase leading-none">
                MAGNUM INTERCEPTOR TUNING
              </h3>
              <p className="text-[10px] font-mono-hud text-[#F4EFE6]/60">
                BLACKFINGER FIELD MODIFICATIONS
              </p>
            </div>
            <span className="rounded bg-[#D96B27]/25 px-2 py-0.5 font-mono-hud text-[10px] text-[#E5A93C]">
              SCRAP: {hud.scrapCollected}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            {/* Side Spike Length */}
            <div>
              <div className="mb-1 flex justify-between font-mono-hud text-[11px]">
                <span className="text-[#F4EFE6]/80">PORCUPINE SPIKE LENGTH</span>
                <span className="text-[#E5A93C]">{Math.round(tuning.spikeScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.65}
                step={0.05}
                value={tuning.spikeScale}
                onChange={(e) => onChangeTuning({ spikeScale: parseFloat(e.target.value) })}
                className="w-full accent-[#D96B27] cursor-pointer"
              />
            </div>

            {/* V8 Blower Stage */}
            <div>
              <div className="mb-1 flex justify-between font-mono-hud text-[11px]">
                <span className="text-[#F4EFE6]/80">V8 SUPERCHARGER STAGE</span>
                <span className="text-[#E5A93C]">STAGE {tuning.engineStage}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[1, 2, 3].map((stage) => (
                  <button
                    key={stage}
                    onClick={() => onChangeTuning({ engineStage: stage })}
                    className={`rounded border py-1 font-mono-hud text-[11px] transition cursor-pointer ${
                      tuning.engineStage === stage
                        ? 'border-[#E5A93C] bg-[#D96B27]/40 text-[#F4EFE6]'
                        : 'border-[#F4EFE6]/15 bg-black/30 text-[#F4EFE6]/60 hover:border-[#E5A93C]/50'
                    }`}
                  >
                    {stage === 1 ? '98 MPH' : stage === 2 ? '118 MPH' : '142 MPH'}
                  </button>
                ))}
              </div>
            </div>

            {/* Rooster-Tail Dust Density */}
            <div>
              <div className="mb-1 flex justify-between font-mono-hud text-[11px]">
                <span className="text-[#F4EFE6]/80">ROOSTER-TAIL DUST PLUME</span>
                <span className="text-[#E5A93C]">{Math.round(tuning.dustIntensity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.1}
                value={tuning.dustIntensity}
                onChange={(e) => onChangeTuning({ dustIntensity: parseFloat(e.target.value) })}
                className="w-full accent-[#D96B27] cursor-pointer"
              />
            </div>

            {/* Desert Atmosphere Preset */}
            <div>
              <div className="mb-1 font-mono-hud text-[11px] text-[#F4EFE6]/80">
                WASTELAND ATMOSPHERE
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'SCORCHED_NOON', label: 'OCHRE HAZE' },
                    { id: 'SANDSTORM_HAZE', label: 'DEEP STORM' },
                    { id: 'BLOOD_DUSK', label: 'RUST DUSK' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => onChangeTuning({ timeOfDay: mode.id })}
                    className={`rounded border py-1 font-mono-hud text-[10px] transition cursor-pointer ${
                      tuning.timeOfDay === mode.id
                        ? 'border-[#E5A93C] bg-[#D96B27]/40 text-[#F4EFE6]'
                        : 'border-[#F4EFE6]/15 bg-black/30 text-[#F4EFE6]/60 hover:border-[#E5A93C]/50'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          BOTTOM-LEFT: CIRCULAR TACTICAL RADAR & SECONDARY VEHICLE STATUS RING
          (Exact match to the bottom-left cluster of the reference screenshot!)
         ===================================================================== */}
      <div className="absolute bottom-5 left-7 flex items-end gap-5">
        {/* 1. Circular Tactical Radar (144px diameter) */}
        <div className="relative h-36 w-36 rounded-full border border-[#F4EFE6]/20 bg-[#3B1E0B]/35 shadow-[inset_0_0_24px_rgba(20,9,3,0.55)] backdrop-blur-[2px]">
          {/* Subtle perimeter compass tick marks */}
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="47"
              fill="none"
              stroke="rgba(244, 239, 230, 0.14)"
              strokeWidth="0.8"
              strokeDasharray="1.5 4.5"
            />
            <circle
              cx="50"
              cy="50"
              r="32"
              fill="none"
              stroke="rgba(229, 169, 60, 0.10)"
              strokeWidth="0.6"
            />
            {/* Faint Convoy Route Line ahead of player (vertical line up from center like screenshot) */}
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="12"
              stroke="rgba(217, 56, 30, 0.35)"
              strokeWidth="1.2"
              strokeDasharray="2 2"
            />
          </svg>

          {/* Small SW / edge marker matching the tiny white notch at bottom-left of radar in screenshot */}
          <div className="absolute bottom-3 left-3 text-[9px] font-mono-hud font-bold text-[#F4EFE6]/75 -rotate-45">
            ▲
          </div>

          {/* Enemy Convoy Radar Blips (Red triangles/dots aligned ahead like the screenshot!) */}
          {hud.radarBlips.map((blip) => {
            if (blip.destroyed) return null;
            // Map relative X/Z (-260m..260m) into radar circle coordinates (14..86%)
            const radarRange = 280;
            const normX = Math.max(-0.82, Math.min(0.82, blip.relX / radarRange));
            // relZ < 0 means ahead of player -> top half of radar (y < 50%)
            const normY = Math.max(-0.82, Math.min(0.82, blip.relZ / radarRange));

            const leftPct = 50 + normX * 44;
            const topPct = 50 + normY * 44;

            return (
              <div
                key={blip.id}
                className="
                  absolute -translate-x-1/2 -translate-y-1/2
                  transition-all duration-75
                "
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              >
                {blip.isBoss ? (
                  <div className="h-2.5 w-2.5 rotate-45 bg-[#D9381E] border border-[#F4EFE6]/70 shadow-[0_0_6px_#D9381E]" />
                ) : (
                  <div
                    className="h-0 w-0 border-x-[4px] border-x-transparent border-b-[7px] border-b-[#D9381E] drop-shadow-[0_0_4px_rgba(217,56,30,0.9)]"
                  />
                )}
              </div>
            );
          })}

          {/* Player Center White/Cream Chevron Arrow (▲) */}
          <div className="absolute top-[56%] left-1/2 -translate-x-1/2 -translate-y-1/2">
            <svg width="12" height="14" viewBox="0 0 12 14" className="drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
              <path d="M6 1L11 12.5L6 9.8L1 12.5L6 1Z" fill="#F4EFE6" />
            </svg>
          </div>
        </div>

        {/* 2. Secondary Circular Vehicle Armor / Repair Status Gauge (Right next to radar, matching screenshot!) */}
        <button
          onClick={onTriggerRepair}
          title="Click or Press R to Trigger Chumbucket Field Repair"
          className="pointer-events-auto group relative flex flex-col items-center cursor-pointer"
        >
          <div className="relative flex h-13 w-13 items-center justify-center rounded-full bg-[#2A1508]/35">
            {/* Curved segmented side brackets matching the small circular gauge in the screenshot */}
            <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 60 60">
              {/* Background arc segments */}
              <circle
                cx="30"
                cy="30"
                r="24"
                fill="none"
                stroke="rgba(244, 239, 230, 0.22)"
                strokeWidth="2.5"
                strokeDasharray="36 18 36 18"
              />
              {/* Active Hull Integrity Arc */}
              <circle
                cx="30"
                cy="30"
                r="24"
                fill="none"
                stroke={hud.hullIntegrity > 35 ? '#F4EFE6' : '#D9381E'}
                strokeWidth="2.8"
                strokeDasharray={`${(hud.hullIntegrity / 100) * 150} 160`}
                className="transition-all duration-200"
              />
            </svg>

            {/* Center wheel/skull emblem */}
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F4EFE6]/35 bg-[#1B0D05]/60 text-[#F4EFE6]/85 group-hover:border-[#E5A93C] group-hover:text-[#E5A93C] transition">
              <ShieldAlert className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* Small numeric indicator beneath the secondary circle (like the "8" at the bottom-left of screenshot) */}
          <span className="mt-0.5 font-teko text-base leading-none tracking-wider text-[#F4EFE6]/80">
            {hud.repairCharges}
          </span>
        </button>
      </div>

      {/* =====================================================================
          BOTTOM-RIGHT: 5-BAR VERTICAL BOOST GAUGE + AMMO CIRCLES (11, 18) + 98 MPH ARC
          (Pixel-faithful layout to the bottom-right of the reference screenshot!)
         ===================================================================== */}
      <div className="absolute bottom-3 right-6 flex items-end gap-4">
        {/* 1. 5 Vertical White/Cream Tachometer / Nitro Bars (|||||) */}
        <button
          onClick={onTriggerBoost}
          title="Click or Hold SHIFT / SPACE for V8 Nitro Flame Boost"
          className="pointer-events-auto flex items-end gap-1.5 pb-1 cursor-pointer group"
        >
          {[0, 1, 2, 3, 4].map((barIdx) => {
            const isFilled = barIdx < activeBars;
            return (
              <div
                key={barIdx}
                className={`h-9 w-2 transition-all duration-100 ${
                  hud.isBoosting
                    ? 'bg-[#E5A93C] shadow-[0_0_10px_#D96B27]'
                    : isFilled
                    ? 'bg-[#F4EFE6]/85 group-hover:bg-[#E5A93C]'
                    : 'bg-[#F4EFE6]/22'
                }`}
              />
            );
          })}
        </button>

        {/* 2. First Circular Munition Badge: "11" (Thunderpoon Explosive Rockets) */}
        <button
          onClick={onFireThunderpoon}
          title="Fire Explosive Thunderpoon Rocket (Right-Click or E)"
          className="pointer-events-auto group relative flex h-10 w-10 items-center justify-center rounded-full border border-[#F4EFE6]/30 bg-[#2C1609]/35 hover:border-[#E5A93C] transition cursor-pointer mb-0.5"
        >
          {/* Tiny upper dot indicator seen above the "11" circle in screenshot */}
          <span className="
            absolute -top-3 left-1/2 -translate-x-1/2
            h-1.5 w-1.5 rounded-full bg-[#F4EFE6]/70 group-hover:bg-[#E5A93C]
          " />
          <span className="font-teko text-xl font-semibold tracking-wider text-[#F4EFE6]/85 leading-none pt-0.5">
            {hud.thunderpoonAmmo}
          </span>
        </button>

        {/* 3. Second Circular Munition Badge & Speedometer Arc Assembly */}
        <div className="relative flex items-end">
          {/* Circular Badge "18" (Vulcan / Harpoon Rounds) nested at bottom-left of the Speedometer arc */}
          <div
            title="Roof Vulcan & Harpoon Munitions (Left-Click or F)"
            className="relative z-10 -mr-3 mb-0.5 flex h-11 w-11 items-center justify-center rounded-full border border-[#F4EFE6]/35 bg-[#2C1609]/45"
          >
            <span className="font-teko text-[22px] font-semibold tracking-wider text-[#F4EFE6]/90 leading-none pt-0.5">
              {hud.vulcanAmmo}
            </span>
          </div>

          {/* Semi-Circular Speedometer Dial ("MPH" above bold condensed "98") */}
          <div className="relative flex h-28 w-34 flex-col items-center justify-end pb-2">
            {/* Subtle translucent semi-circular gauge backdrop & arc */}
            <svg className="
              absolute inset-0 h-full w-full overflow-visible
            " viewBox="0 0 140 115">
              <defs>
                <radialGradient id="speedoGlow" cx="50%" cy="65%" r="55%">
                  <stop offset="0%" stopColor="rgba(62, 32, 14, 0.42)" />
                  <stop offset="80%" stopColor="rgba(42, 20, 8, 0.22)" />
                  <stop offset="100%" stopColor="rgba(42, 20, 8, 0)" />
                </radialGradient>
              </defs>
              {/* Soft circular dial tint */}
              <circle cx="72" cy="68" r="56" fill="url(#speedoGlow)" />

              {/* Outer speedometer arc track */}
              <path
                d="M 24 88 A 54 54 0 1 1 120 88"
                fill="none"
                stroke="rgba(244, 239, 230, 0.18)"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Active MPH speed arc */}
              <path
                d="M 24 88 A 54 54 0 1 1 120 88"
                fill="none"
                stroke={hud.isBoosting ? '#E5A93C' : 'rgba(244, 239, 230, 0.68)'}
                strokeWidth="2.8"
                strokeDasharray="220"
                strokeDashoffset={Math.max(0, 220 - (Math.min(150, hud.mph) / 150) * 220)}
                strokeLinecap="round"
                className="transition-all duration-75"
              />
            </svg>

            {/* "MPH" Label */}
            <span className="relative z-10 font-chakra text-[10px] font-bold tracking-[0.22em] text-[#F4EFE6]/60 uppercase -mb-1.5">
              MPH
            </span>

            {/* Large Condensed Speed Readout ("98" in screenshot) */}
            <div className="relative z-10 flex items-baseline">
              <span
                className={`font-teko text-[54px] font-bold leading-[0.88] tracking-tight transition-colors ${
                  hud.isBoosting
                    ? 'text-[#E5A93C] drop-shadow-[0_0_12px_rgba(229,169,60,0.65)]'
                    : 'text-[#F4EFE6]/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]'
                }`}
              >
                {hud.mph}
              </span>
            </div>

            {/* Tiny flame icon indicator when Nitro is roaring */}
            {hud.isBoosting && (
              <div className="absolute top-3 right-3 flex items-center gap-0.5 text-[9px] font-mono-hud text-[#E5A93C]">
                <Flame className="h-3 w-3 fill-[#D96B27] text-[#E5A93C] animate-bounce" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
