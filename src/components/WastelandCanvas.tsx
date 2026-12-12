import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createDesertSandTexture,
  createRustedMetalTexture,
  createSmokePuffTexture,
  createSpikedShadowTexture,
} from '../game/textures';
import {
  createConvoyBossWarRig,
  createConvoyEscortBuggy,
  createPlayerInterceptor,
} from '../game/vehicles';
import { EnemyScreenMarker, HudState, RadarBlip, VehicleTuning } from '../game/types';
import { wastelandAudio } from '../audio/WastelandAudio';

interface WastelandCanvasProps {
  tuning: VehicleTuning;
  cameraMode: 'SAND_CHASE' | 'LOW_INTERCEPT' | 'CINEMATIC';
  onUpdateHud: (hud: HudState) => void;
  actionTriggerRef: React.MutableRefObject<{
    resetConvoy: boolean;
    triggerRepair: boolean;
    fireThunderpoon: boolean;
    triggerBoost: boolean;
  }>;
}

interface DustParticle {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
}

interface SmokePlumeParticle {
  sprite: THREE.Sprite;
  heightOffset: number;
  swirlAngle: number;
  swirlRadius: number;
  riseSpeed: number;
  baseScale: number;
}

interface Projectile {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  isThunderpoon: boolean;
  age: number;
  targetEnemyId?: string;
}

interface ExplosionParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  age: number;
  maxAge: number;
}

interface ConvoyEnemy {
  id: string;
  name: string;
  isBoss: boolean;
  root: THREE.Group;
  wheels: THREE.Object3D[];
  smokestackPoint?: THREE.Object3D;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  offsetX: number;
  offsetZ: number;
  weavePhase: number;
  hitFlashTimer: number;
}

export const WastelandCanvas: React.FC<WastelandCanvasProps> = ({
  tuning,
  cameraMode,
  onUpdateHud,
  actionTriggerRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const tuningRef = useRef<VehicleTuning>(tuning);
  const cameraModeRef = useRef(cameraMode);

  useEffect(() => {
    tuningRef.current = tuning;
  }, [tuning]);

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // =========================================================================
    // 1. SCENE, CAMERA, & RENDERER (Tuned to the scorched ochre screenshot)
    // =========================================================================
    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xd29258);
    const fogColor = new THREE.Color(0xc98549);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(fogColor.getHex(), 0.0042);

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.5,
      1200
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    // =========================================================================
    // 2. SCORCHED WASTELAND LIGHTING
    // =========================================================================
    const hemiLight = new THREE.HemisphereLight(0xf6d2a4, 0x8c4c22, 1.35);
    hemiLight.position.set(0, 80, 0);
    scene.add(hemiLight);

    // Directional sun angled from front-right so the vehicle casts its shadow
    // slightly to the rear-left just like the reference image!
    const sunLight = new THREE.DirectionalLight(0xffe1b5, 2.6);
    sunLight.position.set(22, 48, -36);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 160;
    const d = 24;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // =========================================================================
    // 3. PROCEDURAL TEXTURES & INFINITE DESERT SALT FLATS
    // =========================================================================
    const sandTex = createDesertSandTexture();
    const smokeTex = createSmokePuffTexture();
    const metalTex = createRustedMetalTexture();
    const spikedShadowTex = createSpikedShadowTexture();

    const groundGeo = new THREE.PlaneGeometry(1600, 1600, 64, 64);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      color: 0xd49154,
      roughness: 0.94,
      metalness: 0.02,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Horizon Haze Dome / Gradient Band for smooth sky-to-desert blending
    const skyDomeGeo = new THREE.SphereGeometry(900, 32, 16);
    const skyDomeMat = new THREE.MeshBasicMaterial({
      color: 0xdba067,
      side: THREE.BackSide,
      fog: true,
    });
    const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    scene.add(skyDome);

    // Scattered Desert Rocks & Rusted Wasteland Props (recycled around player)
    const propGroup = new THREE.Group();
    scene.add(propGroup);
    const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x8f5228,
      roughness: 0.95,
      metalness: 0.05,
    });
    const desertProps: THREE.Mesh[] = [];
    for (let i = 0; i < 65; i++) {
      const rock = new THREE.Mesh(rockGeo, rockMat);
      const angle = Math.random() * Math.PI * 2;
      const dist = 18 + Math.random() * 280;
      rock.position.set(Math.cos(angle) * dist, 0.15, Math.sin(angle) * dist);
      rock.scale.set(
        0.8 + Math.random() * 2.8,
        0.25 + Math.random() * 0.7,
        0.8 + Math.random() * 2.5
      );
      rock.rotation.y = Math.random() * Math.PI;
      rock.castShadow = true;
      rock.receiveShadow = true;
      propGroup.add(rock);
      desertProps.push(rock);
    }

    // =========================================================================
    // 4. PLAYER WAR-RIG ("MAGNUM INTERCEPTOR") & TIRE TRACK TRAILS
    // =========================================================================
    const playerRig = createPlayerInterceptor(metalTex, spikedShadowTex);
    scene.add(playerRig.root);

    // Dual dark-ochre tire track ribbons directly behind the rear wheels
    // (Matches the two dark brown/orange tire tracks trailing from the rear wheels in the screenshot!)
    const trackGroup = new THREE.Group();
    scene.add(trackGroup);
    const trackMat = new THREE.MeshBasicMaterial({
      color: 0x7d4218,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    for (const side of [-1, 1]) {
      const trackGeo = new THREE.PlaneGeometry(0.76, 26);
      trackGeo.rotateX(-Math.PI / 2);
      const track = new THREE.Mesh(trackGeo, trackMat);
      track.position.set(side * 1.42, 0.025, 14.2);
      trackGroup.add(track);
    }

    // =========================================================================
    // 5. REAR-WHEEL ROOSTER-TAIL DUST PLUME SYSTEM
    // =========================================================================
    const wheelDustParticles: DustParticle[] = [];
    const dustGroup = new THREE.Group();
    scene.add(dustGroup);

    const createWheelDustPool = () => {
      for (let i = 0; i < 110; i++) {
        const mat = new THREE.SpriteMaterial({
          map: smokeTex,
          color: i % 2 === 0 ? 0xa8612b : 0xc47b40,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.visible = false;
        dustGroup.add(sprite);
        wheelDustParticles.push({
          sprite,
          vel: new THREE.Vector3(),
          age: 999,
          maxAge: 1.0,
          startScale: 1.1,
          endScale: 3.8,
          baseOpacity: 0.42,
        });
      }
    };
    createWheelDustPool();
    let dustSpawnIndex = 0;

    const spawnWheelDust = (
      worldPos: THREE.Vector3,
      carVel: THREE.Vector3,
      scaleMul: number = 1,
      opacityMul: number = 1
    ) => {
      const p = wheelDustParticles[dustSpawnIndex];
      dustSpawnIndex = (dustSpawnIndex + 1) % wheelDustParticles.length;

      p.sprite.position.copy(worldPos);
      p.sprite.position.x += (Math.random() - 0.5) * 0.45;
      p.sprite.position.y = 0.35 + Math.random() * 0.25;
      p.sprite.position.z += (Math.random() - 0.5) * 0.45;

      // Kick dust slightly up and outward behind the tire
      p.vel.set(
        (Math.random() - 0.5) * 3.2,
        1.2 + Math.random() * 1.8,
        (Math.random() - 0.5) * 3.2
      );
      // Inherit partial car velocity so it trails smoothly
      p.vel.addScaledVector(carVel, 0.25);

      p.age = 0;
      p.maxAge = 0.55 + Math.random() * 0.45;
      p.startScale = (1.1 + Math.random() * 0.45) * scaleMul;
      p.endScale = (3.2 + Math.random() * 1.6) * scaleMul;
      p.baseOpacity = Math.min(0.65, (0.34 + Math.random() * 0.16) * opacityMul);
      p.sprite.scale.setScalar(p.startScale);
      p.sprite.material.opacity = p.baseOpacity;
      p.sprite.visible = true;
    };

    // =========================================================================
    // 6. ENEMY WAR CONVOY & TOWERING HORIZON SMOKE TORNADO PLUME
    //    (Matches the iconic dark smoke column rising 380m ahead in screenshot!)
    // =========================================================================
    const convoyGroup = new THREE.Group();
    scene.add(convoyGroup);

    const smokePlumeGroup = new THREE.Group();
    scene.add(smokePlumeGroup);
    const smokePlumeParticles: SmokePlumeParticle[] = [];

    // Build 75 layered volumetric smoke sprites forming the towering funnel plume
    // seen rising from the convoy in the center-top of the reference image
    for (let i = 0; i < 75; i++) {
      const t = i / 75; // 0 = base at convoy truck, 1 = high billowing top
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        // Darker charcoal-brown at the lower stem, blending into dusty umber higher up
        color: new THREE.Color().setHSL(0.072, 0.46, 0.18 + t * 0.18),
        transparent: true,
        opacity: (1 - t * 0.65) * 0.48,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      smokePlumeGroup.add(sprite);

      smokePlumeParticles.push({
        sprite,
        heightOffset: t * 115, // 115m tall smoke column!
        swirlAngle: Math.random() * Math.PI * 2,
        swirlRadius: 1.2 + Math.pow(t, 1.45) * 16.5,
        riseSpeed: 14 + Math.random() * 6,
        baseScale: 5.5 + Math.pow(t, 1.25) * 38.0,
      });
    }

    let convoyEnemies: ConvoyEnemy[] = [];
    let convoyOrigin = new THREE.Vector3(0, 0, -145);
    let convoyHeading = 0; // 0 = driving North (-Z)

    const spawnConvoy = (playerPos: THREE.Vector3, playerHeading: number) => {
      // Clear existing convoy meshes
      for (const e of convoyEnemies) {
        convoyGroup.remove(e.root);
      }
      convoyEnemies = [];

      // Place convoy ahead of player along their heading so it's immediately visible on the horizon
      const forward = new THREE.Vector3(-Math.sin(playerHeading), 0, -Math.cos(playerHeading));
      convoyOrigin.copy(playerPos).addScaledVector(forward, 138);
      convoyHeading = playerHeading;

      // 1. Lead Boss War-Rig ("GOLIATH TANKER")
      const bossRig = createConvoyBossWarRig(metalTex);
      convoyGroup.add(bossRig.root);
      convoyEnemies.push({
        id: 'boss-goliath',
        name: 'WAR RIG GOLIATH',
        isBoss: true,
        root: bossRig.root,
        wheels: bossRig.wheels,
        smokestackPoint: bossRig.smokestackPoint,
        hp: 450,
        maxHp: 450,
        destroyed: false,
        offsetX: 0,
        offsetZ: 0,
        weavePhase: 0,
        hitFlashTimer: 0,
      });

      // 2. Four Escort Raider Buggies aligned in convoy formation behind/flanking the Boss
      // (Creates the vertical line of red radar blips ahead of the player arrow in the screenshot!)
      const escortConfigs = [
        { id: 'escort-1', name: 'RAZORBACK 01', offsetX: -5.5, offsetZ: 22 },
        { id: 'escort-2', name: 'BUZZARD CLAW', offsetX: 5.8, offsetZ: 42 },
        { id: 'escort-3', name: 'IRON DOG', offsetX: -4.2, offsetZ: 64 },
        { id: 'escort-4', name: 'SAND VIPER', offsetX: 3.6, offsetZ: 86 },
      ];

      escortConfigs.forEach((cfg, idx) => {
        const buggy = createConvoyEscortBuggy(metalTex, idx);
        convoyGroup.add(buggy.root);
        convoyEnemies.push({
          id: cfg.id,
          name: cfg.name,
          isBoss: false,
          root: buggy.root,
          wheels: buggy.wheels,
          hp: 100,
          maxHp: 100,
          destroyed: false,
          offsetX: cfg.offsetX,
          offsetZ: cfg.offsetZ,
          weavePhase: idx * 1.4,
          hitFlashTimer: 0,
        });
      });
    };

    // Initial convoy spawn directly ahead (-Z)
    spawnConvoy(new THREE.Vector3(0, 0, 0), 0);

    // =========================================================================
    // 7. BALLISTICS, THUNDERPOONS & FIERY DEBRIS EXPLOSIONS
    // =========================================================================
    const projectileGroup = new THREE.Group();
    scene.add(projectileGroup);
    const projectiles: Projectile[] = [];

    const explosionGroup = new THREE.Group();
    scene.add(explosionGroup);
    const explosionParticles: ExplosionParticle[] = [];

    const bulletGeo = new THREE.SphereGeometry(0.18, 6, 6);
    const bulletMat = new THREE.MeshBasicMaterial({ color: 0xffd269 });
    const rocketGeo = new THREE.ConeGeometry(0.28, 1.3, 8);
    rocketGeo.rotateX(Math.PI / 2);
    const rocketMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f });

    const debrisGeo = new THREE.BoxGeometry(0.45, 0.35, 0.55);
    const fireDebrisMat = new THREE.MeshBasicMaterial({ color: 0xff6e22 });
    const darkDebrisMat = new THREE.MeshStandardMaterial({ color: 0x241d18, roughness: 0.8 });

    const spawnExplosion = (pos: THREE.Vector3, isLarge: boolean) => {
      wastelandAudio.playExplosion(isLarge);
      const count = isLarge ? 36 : 18;
      for (let i = 0; i < count; i++) {
        const isFire = i % 2 === 0;
        const mesh = new THREE.Mesh(debrisGeo, isFire ? fireDebrisMat : darkDebrisMat);
        mesh.position.copy(pos);
        mesh.position.y += 1.0 + Math.random() * 1.5;
        const scale = (isLarge ? 1.4 : 0.9) * (0.5 + Math.random() * 1.2);
        mesh.scale.setScalar(scale);
        explosionGroup.add(mesh);

        const speed = (isLarge ? 18 : 12) * (0.4 + Math.random() * 0.9);
        const theta = Math.random() * Math.PI * 2;
        explosionParticles.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(theta) * speed,
            6 + Math.random() * 14,
            Math.sin(theta) * speed
          ),
          rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 10
          ),
          age: 0,
          maxAge: 0.75 + Math.random() * 0.65,
        });
      }
    };

    // =========================================================================
    // 8. INPUT & VEHICLE PHYSICS STATE
    // =========================================================================
    const keys: Record<string, boolean> = {};
    let isMouseDownLeft = false;

    const playerPos = new THREE.Vector3(0, 0, 0);
    const playerVel = new THREE.Vector3(0, 0, -43.8); // Start cruising at 98 MPH!
    let playerHeading = 0; // 0 radians = facing -Z (North)
    let steerAngle = 0;
    let currentMph = 98;
    let nitroCharge = 1.0; // Full 5 bars at start (matches 5 vertical bars in screenshot!)
    let hullIntegrity = 100;
    let repairCharges = 8; // Matches the "8" under the repair circle in screenshot!
    let thunderpoonAmmo = 11; // Matches the "11" ammo badge in screenshot!
    let vulcanAmmo = 18; // Matches the "18" ammo badge in screenshot!
    let vulcanReloadTimer = 0;
    let fireCooldown = 0;
    let convoyDestroyedCount = 0;
    let scrapCollected = 240;
    let combatMessage: string | null = null;
    let combatMessageTimer = 0;
    let cameraShake = 0;

    const setBanner = (msg: string, duration = 3.2) => {
      combatMessage = msg;
      combatMessageTimer = duration;
    };

    const fireVulcanShot = (aimTargetPos?: THREE.Vector3) => {
      if (vulcanAmmo <= 0) return;
      vulcanAmmo = Math.max(0, vulcanAmmo - 1);
      wastelandAudio.playVulcanShot();

      const muzzleWorld = new THREE.Vector3();
      playerRig.muzzlePoint.getWorldPosition(muzzleWorld);

      const dir = new THREE.Vector3(-Math.sin(playerHeading), 0.01, -Math.cos(playerHeading));
      if (aimTargetPos) {
        dir.subVectors(aimTargetPos, muzzleWorld).normalize();
      }
      // Slight spread
      dir.x += (Math.random() - 0.5) * 0.025;
      dir.y += (Math.random() - 0.5) * 0.015;
      dir.z += (Math.random() - 0.5) * 0.025;
      dir.normalize();

      const mesh = new THREE.Mesh(bulletGeo, bulletMat);
      mesh.position.copy(muzzleWorld);
      projectileGroup.add(mesh);

      projectiles.push({
        mesh,
        vel: dir.multiplyScalar(145).add(playerVel),
        isThunderpoon: false,
        age: 0,
      });
    };

    const fireThunderpoonRocket = (targetEnemy?: ConvoyEnemy) => {
      if (thunderpoonAmmo <= 0) {
        thunderpoonAmmo = 11; // Auto-restock from Chumbucket's munitions rack
      }
      thunderpoonAmmo = Math.max(0, thunderpoonAmmo - 1);
      wastelandAudio.playThunderpoonLaunch();
      cameraShake = Math.max(cameraShake, 0.25);

      const muzzleWorld = new THREE.Vector3();
      playerRig.muzzlePoint.getWorldPosition(muzzleWorld);

      const dir = new THREE.Vector3(-Math.sin(playerHeading), 0.04, -Math.cos(playerHeading));
      if (targetEnemy) {
        const targetPos = targetEnemy.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
        dir.subVectors(targetPos, muzzleWorld).normalize();
      }

      const mesh = new THREE.Mesh(rocketGeo, rocketMat);
      mesh.position.copy(muzzleWorld);
      mesh.lookAt(muzzleWorld.clone().add(dir));
      projectileGroup.add(mesh);

      projectiles.push({
        mesh,
        vel: dir.multiplyScalar(95).add(playerVel),
        isThunderpoon: true,
        age: 0,
        targetEnemyId: targetEnemy?.id,
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      keys[code] = true;
      wastelandAudio.init();

      if (code === 'KeyE') {
        const nearest = findNearestAliveEnemy();
        fireThunderpoonRocket(nearest);
      } else if (code === 'KeyR') {
        actionTriggerRef.current.triggerRepair = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const handleMouseDown = (e: MouseEvent) => {
      wastelandAudio.init();
      if (e.button === 0) {
        isMouseDownLeft = true;
      } else if (e.button === 2) {
        const nearest = findNearestAliveEnemy();
        fireThunderpoonRocket(nearest);
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        isMouseDownLeft = false;
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    const domElem = renderer.domElement;
    domElem.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    domElem.addEventListener('contextmenu', handleContextMenu);

    const findNearestAliveEnemy = (): ConvoyEnemy | undefined => {
      let best: ConvoyEnemy | undefined;
      let bestDist = Infinity;
      for (const e of convoyEnemies) {
        if (e.destroyed) continue;
        const d = e.root.position.distanceTo(playerPos);
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      }
      return best;
    };

    // =========================================================================
    // 9. MAIN 60FPS SIMULATION & RENDER LOOP
    // =========================================================================
    let clock = new THREE.Clock();
    let animFrameId = 0;
    let hudTickCounter = 0;
    let manualBoostTimer = 0;

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const curTuning = tuningRef.current;

      // Apply tuning to player side spikes
      for (const sg of playerRig.spikeGroups) {
        sg.scale.set(1, curTuning.spikeScale, 1);
      }

      // Apply atmosphere preset
      if (curTuning.timeOfDay === 'SCORCHED_NOON') {
        skyColor.setHex(0xd29258);
        fogColor.setHex(0xc98549);
        (scene.fog as THREE.FogExp2).density = 0.0042;
      } else if (curTuning.timeOfDay === 'SANDSTORM_HAZE') {
        skyColor.setHex(0xc47b3b);
        fogColor.setHex(0xba6f30);
        (scene.fog as THREE.FogExp2).density = 0.0068;
      } else {
        skyColor.setHex(0x9e4b28);
        fogColor.setHex(0x8c3d1e);
        (scene.fog as THREE.FogExp2).density = 0.0048;
      }
      scene.background = skyColor;
      (scene.fog as THREE.FogExp2).color.copy(fogColor);
      skyDomeMat.color.copy(skyColor);

      // Process UI button triggers
      if (actionTriggerRef.current.resetConvoy) {
        actionTriggerRef.current.resetConvoy = false;
        spawnConvoy(playerPos, playerHeading);
        setBanner('NEW WAR CONVOY TRACKED ON HORIZON', 2.5);
      }
      if (actionTriggerRef.current.triggerRepair) {
        actionTriggerRef.current.triggerRepair = false;
        if (repairCharges > 0 && hullIntegrity < 100) {
          repairCharges--;
          hullIntegrity = Math.min(100, hullIntegrity + 35);
          setBanner('CHUMBUCKET HARPOON REPAIR // +35% HULL', 2.0);
        }
      }
      if (actionTriggerRef.current.fireThunderpoon) {
        actionTriggerRef.current.fireThunderpoon = false;
        fireThunderpoonRocket(findNearestAliveEnemy());
      }
      if (actionTriggerRef.current.triggerBoost) {
        actionTriggerRef.current.triggerBoost = false;
        manualBoostTimer = 1.8;
      }
      if (manualBoostTimer > 0) manualBoostTimer -= dt;

      // -----------------------------------------------------------------------
      // A. VEHICLE DRIVING, DRIFTING & NITRO BOOST PHYSICS
      // -----------------------------------------------------------------------
      const throttleIn = keys['KeyW'] || keys['ArrowUp'] ? 1 : 0;
      const brakeIn = keys['KeyS'] || keys['ArrowDown'] ? 1 : 0;
      const steerLeft = keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0;
      const steerRight = keys['KeyD'] || keys['ArrowRight'] ? 1 : 0;
      const wantBoost =
        keys['ShiftLeft'] || keys['ShiftRight'] || keys['Space'] || manualBoostTimer > 0;

      const isBoosting = Boolean(wantBoost && nitroCharge > 0.05);
      if (isBoosting) {
        nitroCharge = Math.max(0, nitroCharge - dt * 0.26);
        cameraShake = Math.max(cameraShake, 0.07);
      } else {
        nitroCharge = Math.min(1.0, nitroCharge + dt * 0.14);
      }

      // Stage-dependent top speeds: Stage 1 cruises at 98 MPH just like the screenshot!
      const cruiseMph = curTuning.engineStage === 1 ? 98 : curTuning.engineStage === 2 ? 114 : 132;
      const maxBoostMph = cruiseMph + 34;

      let targetMph = cruiseMph;
      if (isBoosting) {
        targetMph = maxBoostMph;
      } else if (throttleIn > 0) {
        targetMph = cruiseMph + 12;
      } else if (brakeIn > 0) {
        targetMph = 32;
      }

      currentMph = THREE.MathUtils.lerp(currentMph, targetMph, dt * (isBoosting ? 3.5 : 2.2));
      const speedMetersPerSec = currentMph * 0.44704;

      // Steering with desert high-speed weight and body roll
      const steerInput = steerLeft - steerRight;
      steerAngle = THREE.MathUtils.lerp(steerAngle, steerInput * 0.42, dt * 7.5);
      playerHeading += steerAngle * dt * 1.95;

      const forwardVec = new THREE.Vector3(-Math.sin(playerHeading), 0, -Math.cos(playerHeading));
      // Lateral drift slip
      playerVel.lerp(forwardVec.clone().multiplyScalar(speedMetersPerSec), dt * 5.2);
      playerPos.addScaledVector(playerVel, dt);

      // Update player root transform + high-speed suspension vibration over salt flats
      playerRig.root.position.copy(playerPos);
      playerRig.root.rotation.y = playerHeading;

      const suspensionBounce =
        Math.sin(elapsed * 26) * 0.022 + Math.cos(elapsed * 41) * 0.014;
      playerRig.chassisGroup.position.y = suspensionBounce;
      // Body roll when turning & pitch up when Nitro boosting
      playerRig.chassisGroup.rotation.z = THREE.MathUtils.lerp(
        playerRig.chassisGroup.rotation.z,
        -steerAngle * 0.22,
        dt * 8
      );
      playerRig.chassisGroup.rotation.x = THREE.MathUtils.lerp(
        playerRig.chassisGroup.rotation.x,
        isBoosting ? 0.055 : throttleIn ? 0.02 : -brakeIn * 0.04,
        dt * 6
      );

      // Spin wheels & steer front wheels
      const wheelSpinDelta = -speedMetersPerSec * dt * 1.4;
      playerRig.wheels.flSpin.rotation.x += wheelSpinDelta;
      playerRig.wheels.frSpin.rotation.x += wheelSpinDelta;
      playerRig.wheels.rlSpin.rotation.x += wheelSpinDelta;
      playerRig.wheels.rrSpin.rotation.x += wheelSpinDelta;
      playerRig.wheels.fl.rotation.y = steerAngle * 0.75;
      playerRig.wheels.fr.rotation.y = steerAngle * 0.75;

      // Nitro exhaust flames visibility & flicker
      for (const flame of playerRig.nitroFlames) {
        flame.visible = isBoosting;
        if (isBoosting) {
          const s = 0.85 + Math.random() * 0.45;
          flame.scale.set(1, 1, s);
        }
      }

      // Keep tire tracks anchored behind player car
      trackGroup.position.copy(playerPos);
      trackGroup.rotation.y = playerHeading;

      // Scroll infinite desert floor & sun shadow camera with player
      groundMesh.position.x = playerPos.x;
      groundMesh.position.z = playerPos.z;
      // Repeat period is 1600 / 90 = 17.7777m per tile
      const tileWorldSize = 1600 / 90;
      sandTex.offset.x = (playerPos.x / tileWorldSize) % 1;
      sandTex.offset.y = (-playerPos.z / tileWorldSize) % 1;

      skyDome.position.copy(playerPos);
      sunLight.position.set(playerPos.x + 22, 48, playerPos.z - 36);
      sunLight.target.position.copy(playerPos);

      // Recycle desert rocks around player so the wasteland never ends
      for (const rock of desertProps) {
        const dz = rock.position.z - playerPos.z;
        const dx = rock.position.x - playerPos.x;
        if (dz > 120) {
          rock.position.z = playerPos.z - 220 - Math.random() * 80;
          rock.position.x = playerPos.x + (Math.random() - 0.5) * 320;
        } else if (dz < -320) {
          rock.position.z = playerPos.z + 80 + Math.random() * 40;
        }
        if (Math.abs(dx) > 220) {
          rock.position.x = playerPos.x - Math.sign(dx) * (150 + Math.random() * 60);
        }
      }

      // -----------------------------------------------------------------------
      // B. REAR-WHEEL ROOSTER-TAIL DUST PLUME UPDATE
      // -----------------------------------------------------------------------
      const rlWorld = new THREE.Vector3();
      const rrWorld = new THREE.Vector3();
      playerRig.wheels.rl.getWorldPosition(rlWorld);
      playerRig.wheels.rr.getWorldPosition(rrWorld);
      rlWorld.y = 0.2;
      rrWorld.y = 0.2;

      spawnWheelDust(rlWorld, playerVel, curTuning.dustIntensity, curTuning.dustIntensity);
      spawnWheelDust(rrWorld, playerVel, curTuning.dustIntensity, curTuning.dustIntensity);

      for (const p of wheelDustParticles) {
        if (!p.sprite.visible) continue;
        p.age += dt;
        if (p.age >= p.maxAge) {
          p.sprite.visible = false;
          continue;
        }
        const progress = p.age / p.maxAge;
        p.sprite.position.addScaledVector(p.vel, dt);
        const s = THREE.MathUtils.lerp(p.startScale, p.endScale, progress);
        p.sprite.scale.setScalar(s);
        p.sprite.material.opacity = p.baseOpacity * (1 - progress * progress);
      }

      // -----------------------------------------------------------------------
      // C. CONVOY AI MOVEMENT, TURRET AUTO-TRACKING & COMBAT
      // -----------------------------------------------------------------------
      // Move convoy forward at slightly slower speed so player can intercept or maintain chase
      const convoyForward = new THREE.Vector3(
        -Math.sin(convoyHeading),
        0,
        -Math.cos(convoyHeading)
      );
      const convoyRight = new THREE.Vector3(
        Math.cos(convoyHeading),
        0,
        -Math.sin(convoyHeading)
      );

      const distToConvoyRaw = convoyOrigin.distanceTo(playerPos);
      // Keep convoy at an exciting interceptable distance (if player falls way behind, slow convoy; if right on it, let player battle it)
      const convoySpeed = distToConvoyRaw > 175 ? 34.0 : 39.5;
      convoyOrigin.addScaledVector(convoyForward, convoySpeed * dt);

      let bossPos = convoyOrigin.clone();
      let escortsAlive = 0;

      for (const enemy of convoyEnemies) {
        if (enemy.destroyed) {
          enemy.root.visible = false;
          continue;
        }
        enemy.root.visible = true;
        if (!enemy.isBoss) escortsAlive++;

        const weave = enemy.isBoss
          ? Math.sin(elapsed * 0.5) * 2.5
          : Math.sin(elapsed * 1.6 + enemy.weavePhase) * 6.5;

        const targetWorldPos = convoyOrigin
          .clone()
          .addScaledVector(convoyForward, -enemy.offsetZ)
          .addScaledVector(convoyRight, enemy.offsetX + weave);

        enemy.root.position.copy(targetWorldPos);
        enemy.root.rotation.y =
          convoyHeading +
          (enemy.isBoss ? 0 : Math.cos(elapsed * 1.6 + enemy.weavePhase) * 0.12);

        for (const w of enemy.wheels) {
          w.rotation.x -= convoySpeed * dt * 1.2;
        }

        if (enemy.isBoss) {
          bossPos.copy(targetWorldPos);
        }

        // Check side-spike ramming collision with player!
        const distToPlayer = enemy.root.position.distanceTo(playerPos);
        const hitRadius = enemy.isBoss ? 4.8 : 3.1;
        if (distToPlayer < hitRadius) {
          wastelandAudio.playRamImpact(1.3);
          cameraShake = Math.max(cameraShake, 0.35);
          const ramDamage = (enemy.isBoss ? 35 : 65) * curTuning.spikeScale;
          enemy.hp -= ramDamage;
          hullIntegrity = Math.max(15, hullIntegrity - 4);

          // Push player slightly away and shower sparks
          const pushDir = playerPos.clone().sub(enemy.root.position).setY(0).normalize();
          playerPos.addScaledVector(pushDir, 2.6);
          spawnExplosion(
            playerPos.clone().lerp(enemy.root.position, 0.5),
            false
          );

          if (enemy.hp <= 0 && !enemy.destroyed) {
            enemy.destroyed = true;
            spawnExplosion(enemy.root.position, enemy.isBoss);
            scrapCollected += enemy.isBoss ? 500 : 120;
            setBanner(
              enemy.isBoss
                ? 'WAR RIG GOLIATH OBLITERATED // +500 SCRAP'
                : `${enemy.name} RAMMED BY PORCUPINE SPIKES // +120 SCRAP`
            );
          } else {
            setBanner(`SIDE-SPIKE RAM IMPACT // -${Math.round(ramDamage)} ARMOR`, 1.4);
          }
        }
      }

      // Check if entire convoy boss is destroyed -> respawn new convoy after short delay
      const bossEnemy = convoyEnemies.find((e) => e.isBoss);
      if (bossEnemy && bossEnemy.destroyed && combatMessageTimer <= 0.2) {
        convoyDestroyedCount++;
        spawnConvoy(playerPos, playerHeading);
        setBanner('NEW REINFORCED WAR CONVOY SPOTTED AHEAD', 3.0);
      }

      // Update Towering Horizon Smoke Plume anchored at the Lead War-Rig!
      smokePlumeGroup.position.copy(bossPos);
      for (let i = 0; i < smokePlumeParticles.length; i++) {
        const sp = smokePlumeParticles[i];
        sp.heightOffset += sp.riseSpeed * dt;
        if (sp.heightOffset > 118) {
          sp.heightOffset = 3.5;
        }
        const t = sp.heightOffset / 118; // 0 at base, 1 at top
        sp.swirlAngle += dt * (1.4 - t * 0.8);
        const radius = 1.0 + Math.pow(t, 1.45) * 16.5;

        // Slight wind drift backward along the convoy wake
        const windDriftZ = t * 18;
        sp.sprite.position.set(
          Math.cos(sp.swirlAngle) * radius,
          sp.heightOffset,
          Math.sin(sp.swirlAngle) * radius + windDriftZ
        );

        const scale = 4.8 + Math.pow(t, 1.25) * 38.0;
        sp.sprite.scale.setScalar(scale);
        sp.sprite.material.opacity = Math.sin(t * Math.PI) * 0.46;
      }

      // Roof Turret Auto-Aim & Firing
      const nearestEnemy = findNearestAliveEnemy();
      if (nearestEnemy) {
        const localTarget = playerRig.chassisGroup.worldToLocal(
          nearestEnemy.root.position.clone()
        );
        const aimYaw = Math.atan2(-localTarget.x, -localTarget.z);
        playerRig.turretGroup.rotation.y = THREE.MathUtils.lerp(
          playerRig.turretGroup.rotation.y,
          aimYaw,
          dt * 8
        );
      }

      // Reload Vulcan ammo automatically when not firing
      if (vulcanAmmo < 18) {
        vulcanReloadTimer += dt;
        if (vulcanReloadTimer > 0.45) {
          vulcanReloadTimer = 0;
          vulcanAmmo = Math.min(18, vulcanAmmo + 1);
        }
      }

      if (fireCooldown > 0) fireCooldown -= dt;
      if ((isMouseDownLeft || keys['KeyF']) && fireCooldown <= 0) {
        fireCooldown = 0.11;
        fireVulcanShot(
          nearestEnemy
            ? nearestEnemy.root.position.clone().add(new THREE.Vector3(0, 1.4, 0))
            : undefined
        );
      }

      // Update Projectiles & Hits
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const proj = projectiles[i];
        proj.age += dt;
        if (proj.age > 2.4) {
          projectileGroup.remove(proj.mesh);
          projectiles.splice(i, 1);
          continue;
        }

        // Homing assist for Thunderpoon rockets
        if (proj.isThunderpoon && proj.targetEnemyId) {
          const target = convoyEnemies.find(
            (e) => e.id === proj.targetEnemyId && !e.destroyed
          );
          if (target) {
            const desired = target.root.position
              .clone()
              .add(new THREE.Vector3(0, 1.5, 0))
              .sub(proj.mesh.position)
              .normalize()
              .multiplyScalar(115);
            proj.vel.lerp(desired, dt * 4.5);
          }
          // Spawn rocket smoke puff
          spawnWheelDust(proj.mesh.position, new THREE.Vector3(), 0.55, 0.75);
        }

        proj.mesh.position.addScaledVector(proj.vel, dt);

        // Hit detection against convoy vehicles
        let hit = false;
        for (const enemy of convoyEnemies) {
          if (enemy.destroyed) continue;
          const hitCenter = enemy.root.position
            .clone()
            .add(new THREE.Vector3(0, 1.5, 0));
          const hitRad = enemy.isBoss ? 4.6 : 2.8;
          if (proj.mesh.position.distanceTo(hitCenter) < hitRad) {
            hit = true;
            const dmg = proj.isThunderpoon ? 115 : 18;
            enemy.hp -= dmg;
            spawnExplosion(proj.mesh.position, proj.isThunderpoon);

            if (enemy.hp <= 0 && !enemy.destroyed) {
              enemy.destroyed = true;
              spawnExplosion(enemy.root.position, enemy.isBoss);
              scrapCollected += enemy.isBoss ? 500 : 120;
              setBanner(
                enemy.isBoss
                  ? 'WAR RIG GOLIATH DESTROYED // +500 SCRAP'
                  : `${enemy.name} DESTROYED // +120 SCRAP`
              );
            }
            break;
          }
        }

        if (hit) {
          projectileGroup.remove(proj.mesh);
          projectiles.splice(i, 1);
        }
      }

      // Update Explosion Debris Particles
      for (let i = explosionParticles.length - 1; i >= 0; i--) {
        const ep = explosionParticles[i];
        ep.age += dt;
        if (ep.age >= ep.maxAge) {
          explosionGroup.remove(ep.mesh);
          explosionParticles.splice(i, 1);
          continue;
        }
        ep.vel.y -= 24 * dt; // Gravity
        ep.mesh.position.addScaledVector(ep.vel, dt);
        if (ep.mesh.position.y < 0.2) {
          ep.mesh.position.y = 0.2;
          ep.vel.y *= -0.45;
        }
        ep.mesh.rotation.x += ep.rotVel.x * dt;
        ep.mesh.rotation.y += ep.rotVel.y * dt;
        ep.mesh.scale.multiplyScalar(0.97);
      }

      // -----------------------------------------------------------------------
      // D. THIRD-PERSON CHASE CAMERA (Matched to screenshot perspective!)
      // -----------------------------------------------------------------------
      const mode = cameraModeRef.current;
      let camDist = 6.35;
      let camHeight = 2.42;
      let lookAheadDist = 18.0;
      let lookHeight = 2.05;

      if (mode === 'LOW_INTERCEPT') {
        camDist = 5.1;
        camHeight = 1.65;
        lookAheadDist = 24.0;
        lookHeight = 1.6;
      } else if (mode === 'CINEMATIC') {
        camDist = 7.8;
        camHeight = 3.1;
        lookAheadDist = 16.0;
        lookHeight = 2.2;
      }

      // Widened FOV on Nitro boost
      const targetFov = isBoosting ? 58 : 50;
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 5);
      camera.updateProjectionMatrix();

      const camOffset = new THREE.Vector3(
        Math.sin(playerHeading) * camDist,
        camHeight,
        Math.cos(playerHeading) * camDist
      );

      if (cameraShake > 0) {
        camOffset.x += (Math.random() - 0.5) * cameraShake;
        camOffset.y += (Math.random() - 0.5) * cameraShake;
        cameraShake = Math.max(0, cameraShake - dt * 1.4);
      }

      camera.position.copy(playerPos).add(camOffset);

      const lookTarget = playerPos
        .clone()
        .addScaledVector(forwardVec, lookAheadDist)
        .add(new THREE.Vector3(0, lookHeight, 0));
      camera.lookAt(lookTarget);

      // Update Procedural V8 Engine Audio
      const rpmRatio = Math.min(1, Math.max(0.15, (currentMph % 38) / 38 + (isBoosting ? 0.3 : 0)));
      wastelandAudio.updateEngine(currentMph, rpmRatio, isBoosting);

      // Render Scene
      renderer.render(scene, camera);

      // -----------------------------------------------------------------------
      // E. UPDATE HUD TELEMETRY AT ~20HZ FOR SMOOTH REACT OVERLAY
      // -----------------------------------------------------------------------
      if (combatMessageTimer > 0) {
        combatMessageTimer -= dt;
        if (combatMessageTimer <= 0) combatMessage = null;
      }

      hudTickCounter++;
      if (hudTickCounter % 3 === 0) {
        // Compute radar blips in player's local frame
        const cosH = Math.cos(playerHeading);
        const sinH = Math.sin(playerHeading);
        const radarBlips: RadarBlip[] = convoyEnemies.map((e) => {
          const dx = e.root.position.x - playerPos.x;
          const dz = e.root.position.z - playerPos.z;
          // Rotate world delta into player local coordinates
          const localX = dx * cosH - dz * sinH;
          const localZ = dx * sinH + dz * cosH;
          return {
            id: e.id,
            relX: localX,
            relZ: localZ * 2.1, // scale for radar visibility
            isBoss: e.isBoss,
            hpRatio: Math.max(0, e.hp / e.maxHp),
            destroyed: e.destroyed,
          };
        });

        // Project Convoy Smoke Plume Waypoint to 2D Screen Percentage
        const waypointWorld = bossPos.clone().add(new THREE.Vector3(0, 32, 0));
        const projected = waypointWorld.clone().project(camera);
        const wpX = (projected.x * 0.5 + 0.5) * 100;
        const wpY = (-projected.y * 0.5 + 0.5) * 100;

        // Scale distance to match the 380m tactical scale in the screenshot
        const displayMeters = Math.max(
          15,
          Math.round(bossPos.distanceTo(playerPos) * 2.75)
        );

        // Project nearby enemy markers
        const enemyMarkers: EnemyScreenMarker[] = [];
        for (const e of convoyEnemies) {
          if (e.destroyed) continue;
          const d = e.root.position.distanceTo(playerPos);
          if (d < 125) {
            const p = e.root.position
              .clone()
              .add(new THREE.Vector3(0, 2.8, 0))
              .project(camera);
            if (p.z < 1) {
              enemyMarkers.push({
                id: e.id,
                name: e.name,
                isBoss: e.isBoss,
                x: (p.x * 0.5 + 0.5) * 100,
                y: (-p.y * 0.5 + 0.5) * 100,
                distanceMeters: Math.round(d * 2.75),
                hpRatio: Math.max(0, e.hp / e.maxHp),
                locked: nearestEnemy?.id === e.id,
              });
            }
          }
        }

        onUpdateHud({
          mph: Math.round(currentMph),
          rpmRatio,
          gear: Math.min(5, Math.max(1, Math.ceil(currentMph / 26))),
          nitroCharge,
          isBoosting,
          hullIntegrity: Math.round(hullIntegrity),
          repairCharges,
          thunderpoonAmmo,
          vulcanAmmo,
          convoyDistanceMeters: displayMeters,
          convoyBossHpRatio: bossEnemy
            ? Math.max(0, bossEnemy.hp / bossEnemy.maxHp)
            : 0,
          escortsAlive,
          escortsTotal: 4,
          convoyDestroyedCount,
          scrapCollected,
          headingDeg: (((-playerHeading * 180) / Math.PI) % 360 + 360) % 360,
          radarBlips,
          convoyWaypoint: {
            visible: projected.z < 1,
            x: wpX,
            y: wpY,
            distanceMeters: displayMeters,
            label: 'CONVOY INTERCEPT',
            hpRatio: bossEnemy ? Math.max(0, bossEnemy.hp / bossEnemy.maxHp) : 0,
          },
          enemyMarkers,
          combatMessage,
          cameraMode: mode,
        });
      }
    };

    animate();

    // Responsive Resize Handler
    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mouseup', handleMouseUp);
      domElem.removeEventListener('mousedown', handleMouseDown);
      domElem.removeEventListener('contextmenu', handleContextMenu);
      if (container && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [onUpdateHud, actionTriggerRef]);

  return (
    <div
      ref={mountRef}
      className="relative h-full w-full cursor-crosshair overflow-hidden bg-[#B87338]"
    />
  );
};
