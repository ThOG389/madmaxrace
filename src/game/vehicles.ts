import * as THREE from 'three';

export interface PlayerVehicleRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  turretGroup: THREE.Group;
  muzzlePoint: THREE.Object3D;
  wheels: {
    fl: THREE.Group;
    fr: THREE.Group;
    rl: THREE.Group;
    rr: THREE.Group;
    flSpin: THREE.Object3D;
    frSpin: THREE.Object3D;
    rlSpin: THREE.Object3D;
    rrSpin: THREE.Object3D;
  };
  spikeGroups: THREE.Group[];
  nitroFlames: THREE.Mesh[];
  groundShadowMesh: THREE.Mesh;
}

export function createPlayerInterceptor(
  metalTex: THREE.Texture,
  spikedShadowTex: THREE.Texture
): PlayerVehicleRig {
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  // Materials tuned for the scorched desert lighting in the screenshot
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x1e1915,
    map: metalTex,
    roughness: 0.72,
    metalness: 0.65,
  });

  const sunBleachedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x7a6c5d,
    map: metalTex,
    roughness: 0.42,
    metalness: 0.78,
  });

  const rustedBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x4f3522,
    map: metalTex,
    roughness: 0.65,
    metalness: 0.55,
  });

  const exhaustGlowMat = new THREE.MeshBasicMaterial({
    color: 0xd96b27,
  });

  const windowDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0b0908,
    roughness: 0.2,
    metalness: 0.9,
  });

  // 1. Main Lower Frame & Undercarriage Tub
  const frameGeo = new THREE.BoxGeometry(1.75, 0.42, 4.3);
  const frameMesh = new THREE.Mesh(frameGeo, darkIronMat);
  frameMesh.position.set(0, 0.68, 0);
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  chassisGroup.add(frameMesh);

  // Rear differential & axle bar (visible between the huge rear tires)
  const rearAxleGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.85, 12);
  rearAxleGeo.rotateZ(Math.PI / 2);
  const rearAxle = new THREE.Mesh(rearAxleGeo, darkIronMat);
  rearAxle.position.set(0, 0.62, 1.38);
  chassisGroup.add(rearAxle);

  const diffGeo = new THREE.SphereGeometry(0.24, 12, 12);
  const diffMesh = new THREE.Mesh(diffGeo, rustedBronzeMat);
  diffMesh.position.set(0, 0.62, 1.38);
  chassisGroup.add(diffMesh);

  // Visible Rear Suspension Coil Springs & Struts
  for (const side of [-1, 1]) {
    const strutGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.65, 8);
    const strut = new THREE.Mesh(strutGeo, rustedBronzeMat);
    strut.position.set(side * 0.88, 0.85, 1.35);
    strut.rotation.z = side * 0.18;
    chassisGroup.add(strut);
  }

  // 2. Chopped Coupe Cab (matches the rounded metallic cab roof & narrow rear window slit in photo)
  const cabLowerGeo = new THREE.BoxGeometry(1.72, 0.58, 2.05);
  const cabLower = new THREE.Mesh(cabLowerGeo, darkIronMat);
  cabLower.position.set(0, 1.12, -0.05);
  cabLower.castShadow = true;
  chassisGroup.add(cabLower);

  // Sun-highlighted curved roof cap
  const cabRoofGeo = new THREE.BoxGeometry(1.52, 0.44, 1.68);
  const cabRoof = new THREE.Mesh(cabRoofGeo, sunBleachedSteelMat);
  cabRoof.position.set(0, 1.54, 0.05);
  cabRoof.castShadow = true;
  chassisGroup.add(cabRoof);

  // Rounded roof side bevels
  for (const side of [-1, 1]) {
    const bevelGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.66, 12);
    bevelGeo.rotateX(Math.PI / 2);
    const bevel = new THREE.Mesh(bevelGeo, sunBleachedSteelMat);
    bevel.position.set(side * 0.68, 1.54, 0.05);
    bevel.castShadow = true;
    chassisGroup.add(bevel);
  }

  // Armored narrow rear window slit
  const rearWindowGeo = new THREE.BoxGeometry(0.96, 0.18, 0.08);
  const rearWindow = new THREE.Mesh(rearWindowGeo, windowDarkMat);
  rearWindow.position.set(0, 1.52, 0.88);
  chassisGroup.add(rearWindow);

  // 3. Curved Rear Quarter Panels / Fenders framing the open rear engine/tank bay
  for (const side of [-1, 1]) {
    const pillarGeo = new THREE.BoxGeometry(0.22, 0.82, 1.15);
    const pillar = new THREE.Mesh(pillarGeo, sunBleachedSteelMat);
    pillar.position.set(side * 0.78, 1.12, 1.32);
    pillar.rotation.x = -0.28;
    pillar.castShadow = true;
    chassisGroup.add(pillar);
  }

  // 4. Rear Recessed Bay: Twin Upper Fuel Drums + Twin Lower Mega-Exhaust Cannons (the 2x2 cluster in screenshot!)
  for (const side of [-1, 1]) {
    // Upper Nitro / Guzzoline Drum
    const upperTankGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.72, 16);
    upperTankGeo.rotateX(Math.PI / 2);
    const upperTank = new THREE.Mesh(upperTankGeo, rustedBronzeMat);
    upperTank.position.set(side * 0.28, 1.28, 1.32);
    upperTank.castShadow = true;
    chassisGroup.add(upperTank);

    // Tank endcap rim
    const capGeo = new THREE.TorusGeometry(0.21, 0.035, 8, 16);
    const cap = new THREE.Mesh(capGeo, sunBleachedSteelMat);
    cap.position.set(side * 0.28, 1.28, 1.68);
    chassisGroup.add(cap);

    // Lower Large-Bore Jet / Exhaust Cannon
    const exhaustOuterGeo = new THREE.CylinderGeometry(0.26, 0.28, 0.78, 16);
    exhaustOuterGeo.rotateX(Math.PI / 2);
    const exhaustOuter = new THREE.Mesh(exhaustOuterGeo, darkIronMat);
    exhaustOuter.position.set(side * 0.31, 0.88, 1.44);
    exhaustOuter.castShadow = true;
    chassisGroup.add(exhaustOuter);

    const exhaustLipGeo = new THREE.TorusGeometry(0.24, 0.04, 10, 18);
    const exhaustLip = new THREE.Mesh(exhaustLipGeo, rustedBronzeMat);
    exhaustLip.position.set(side * 0.31, 0.88, 1.82);
    chassisGroup.add(exhaustLip);

    const exhaustCoreGeo = new THREE.CircleGeometry(0.19, 14);
    const exhaustCore = new THREE.Mesh(exhaustCoreGeo, exhaustGlowMat);
    exhaustCore.position.set(side * 0.31, 0.88, 1.83);
    chassisGroup.add(exhaustCore);
  }

  // 5. Front Engine Hood & Supercharger Intake Stack
  const hoodGeo = new THREE.BoxGeometry(1.38, 0.56, 1.55);
  const hood = new THREE.Mesh(hoodGeo, darkIronMat);
  hood.position.set(0, 1.02, -1.65);
  hood.castShadow = true;
  chassisGroup.add(hood);

  const blowerGeo = new THREE.BoxGeometry(0.55, 0.42, 0.65);
  const blower = new THREE.Mesh(blowerGeo, sunBleachedSteelMat);
  blower.position.set(0, 1.42, -1.45);
  blower.castShadow = true;
  chassisGroup.add(blower);

  // Front armored ramming plow
  const plowGeo = new THREE.ConeGeometry(0.95, 0.65, 4);
  plowGeo.rotateX(-Math.PI / 2);
  plowGeo.rotateZ(Math.PI / 4);
  const plow = new THREE.Mesh(plowGeo, darkIronMat);
  plow.position.set(0, 0.78, -2.5);
  plow.scale.set(1.2, 0.55, 0.8);
  chassisGroup.add(plow);

  // 6. Menacing Side-Mounted Iron Spikes (Fanned Porcupine Racks on Left & Right flanks, just like screenshot!)
  const spikeGroups: THREE.Group[] = [];
  const spikeGeo = new THREE.ConeGeometry(0.068, 0.92, 6);
  spikeGeo.translate(0, 0.46, 0); // pivot at base

  for (const side of [-1, 1]) {
    const sideSpikeGroup = new THREE.Group();
    sideSpikeGroup.position.set(side * 0.82, 1.05, 0.05);

    // 2 staggered rows of 11 spikes fanning outward and slightly upward/backward
    for (let row = 0; row < 2; row++) {
      const count = row === 0 ? 11 : 9;
      for (let i = 0; i < count; i++) {
        const t = (i / (count - 1)) - 0.5; // -0.5 to 0.5 along car length
        const spike = new THREE.Mesh(spikeGeo, darkIronMat);
        const zPos = t * 2.15 + (row === 1 ? 0.08 : 0);
        const yPos = row === 0 ? 0.02 : 0.22;
        spike.position.set(0, yPos, zPos);

        // Angle outward from car body, fanning slightly backward and upward like the screenshot
        const pitchUp = (row === 0 ? 0.28 : 0.52) + Math.abs(t) * 0.12;
        const sweepBack = 0.22 + t * 0.35;
        spike.rotation.z = -side * (Math.PI / 2 - pitchUp);
        spike.rotation.y = -side * sweepBack;

        const lenScale = 0.85 + (1 - Math.abs(t * 1.3)) * 0.38;
        spike.scale.set(1, lenScale, 1);
        spike.castShadow = true;
        sideSpikeGroup.add(spike);
      }
    }

    chassisGroup.add(sideSpikeGroup);
    spikeGroups.push(sideSpikeGroup);
  }

  // 7. Roof-Mounted Gunner Silhouette & Heavy Twin-Vulcan / Harpoon Turret
  const turretGroup = new THREE.Group();
  turretGroup.position.set(0, 1.78, 0.06);
  chassisGroup.add(turretGroup);

  const turretRingGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.14, 12);
  const turretRing = new THREE.Mesh(turretRingGeo, darkIronMat);
  turretGroup.add(turretRing);

  // Gunner torso & helmeted head silhouette (matches the dark turret figure atop the cab in the screenshot)
  const gunnerTorsoGeo = new THREE.BoxGeometry(0.34, 0.38, 0.26);
  const gunnerTorso = new THREE.Mesh(gunnerTorsoGeo, darkIronMat);
  gunnerTorso.position.set(0, 0.24, 0.12);
  gunnerTorso.castShadow = true;
  turretGroup.add(gunnerTorso);

  const gunnerHeadGeo = new THREE.SphereGeometry(0.13, 10, 10);
  const gunnerHead = new THREE.Mesh(gunnerHeadGeo, darkIronMat);
  gunnerHead.position.set(0, 0.5, 0.12);
  turretGroup.add(gunnerHead);

  // Twin heavy barrel assembly
  for (const bSide of [-1, 1]) {
    const barrelGeo = new THREE.CylinderGeometry(0.042, 0.048, 1.15, 8);
    barrelGeo.rotateX(Math.PI / 2);
    const barrel = new THREE.Mesh(barrelGeo, darkIronMat);
    barrel.position.set(bSide * 0.11, 0.28, -0.45);
    barrel.castShadow = true;
    turretGroup.add(barrel);
  }

  const shieldGeo = new THREE.BoxGeometry(0.46, 0.26, 0.06);
  const shield = new THREE.Mesh(shieldGeo, rustedBronzeMat);
  shield.position.set(0, 0.3, -0.15);
  turretGroup.add(shield);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.28, -1.05);
  turretGroup.add(muzzlePoint);

  // 8. Nitro Boost Flame Cones (extend from the rear exhaust cannons when boosting)
  const nitroFlames: THREE.Mesh[] = [];
  const flameGeo = new THREE.ConeGeometry(0.22, 1.65, 10);
  flameGeo.rotateX(Math.PI / 2);
  flameGeo.translate(0, 0, 0.82);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xff8c24,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (const side of [-1, 1]) {
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(side * 0.31, 0.88, 1.85);
    flame.visible = false;
    chassisGroup.add(flame);
    nitroFlames.push(flame);
  }

  // 9. Four Oversized Off-Road Treaded Wheels (Massive wide rear tires + steerable front tires)
  const buildWheel = (radius: number, width: number, isRear: boolean) => {
    const steerGroup = new THREE.Group();
    const spinGroup = new THREE.Group();
    steerGroup.add(spinGroup);

    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x1c1714,
      roughness: 0.9,
      metalness: 0.15,
    });

    const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMesh = new THREE.Mesh(tireGeo, tireMat);
    tireMesh.castShadow = true;
    tireMesh.receiveShadow = true;
    spinGroup.add(tireMesh);

    // Rounded tire sidewall shoulders so the rear silhouette looks meaty and authentic
    for (const s of [-1, 1]) {
      const shoulderGeo = new THREE.TorusGeometry(radius * 0.82, width * 0.22, 10, 24);
      shoulderGeo.rotateY(Math.PI / 2);
      const shoulder = new THREE.Mesh(shoulderGeo, tireMat);
      shoulder.position.x = s * (width * 0.36);
      spinGroup.add(shoulder);
    }

    // Off-road lug treads around perimeter
    const lugCount = isRear ? 14 : 12;
    const lugGeo = new THREE.BoxGeometry(width * 0.92, 0.065, 0.14);
    for (let i = 0; i < lugCount; i++) {
      const angle = (i / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, tireMat);
      lug.position.set(0, Math.cos(angle) * radius, Math.sin(angle) * radius);
      lug.rotation.x = -angle;
      spinGroup.add(lug);
    }

    // Deep-dish steel beadlock rim
    const rimGeo = new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width * 1.03, 12);
    rimGeo.rotateZ(Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeo, rustedBronzeMat);
    spinGroup.add(rimMesh);

    return { steerGroup, spinGroup };
  };

  const fl = buildWheel(0.64, 0.48, false);
  const fr = buildWheel(0.64, 0.48, false);
  const rl = buildWheel(0.82, 0.72, true);
  const rr = buildWheel(0.82, 0.72, true);

  fl.steerGroup.position.set(-1.32, 0.64, -1.55);
  fr.steerGroup.position.set(1.32, 0.64, -1.55);
  rl.steerGroup.position.set(-1.42, 0.82, 1.38);
  rr.steerGroup.position.set(1.42, 0.82, 1.38);

  root.add(fl.steerGroup, fr.steerGroup, rl.steerGroup, rr.steerGroup);

  // 10. Ground-Projected Spiked Silhouette Shadow Mesh (matches the sharp jagged shadow in the screenshot!)
  const shadowGeo = new THREE.PlaneGeometry(5.2, 6.2);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: spikedShadowTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const groundShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  // Offset slightly behind and to the left-rear just like the high-noon/afternoon sun in the reference image
  groundShadowMesh.position.set(-0.34, 0.03, 0.72);
  root.add(groundShadowMesh);

  return {
    root,
    chassisGroup,
    turretGroup,
    muzzlePoint,
    wheels: {
      fl: fl.steerGroup,
      fr: fr.steerGroup,
      rl: rl.steerGroup,
      rr: rr.steerGroup,
      flSpin: fl.spinGroup,
      frSpin: fr.spinGroup,
      rlSpin: rl.spinGroup,
      rrSpin: rr.spinGroup,
    },
    spikeGroups,
    nitroFlames,
    groundShadowMesh,
  };
}

export function createConvoyBossWarRig(metalTex: THREE.Texture): {
  root: THREE.Group;
  smokestackPoint: THREE.Object3D;
  wheels: THREE.Object3D[];
} {
  const root = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x261f1a,
    map: metalTex,
    roughness: 0.7,
    metalness: 0.65,
  });

  const rustMat = new THREE.MeshStandardMaterial({
    color: 0x5c3820,
    map: metalTex,
    roughness: 0.65,
    metalness: 0.5,
  });

  // Massive tractor cab
  const cabGeo = new THREE.BoxGeometry(3.4, 2.6, 5.2);
  const cab = new THREE.Mesh(cabGeo, armorMat);
  cab.position.set(0, 2.0, -4.2);
  cab.castShadow = true;
  root.add(cab);

  // Giant cylindrical Guzzoline Tanker Trailer
  const tankGeo = new THREE.CylinderGeometry(1.75, 1.75, 10.5, 18);
  tankGeo.rotateX(Math.PI / 2);
  const tank = new THREE.Mesh(tankGeo, rustMat);
  tank.position.set(0, 2.55, 2.6);
  tank.castShadow = true;
  root.add(tank);

  // Armored ribs along tanker
  for (let z = -1.8; z <= 6.8; z += 2.1) {
    const ribGeo = new THREE.TorusGeometry(1.8, 0.14, 8, 18);
    const rib = new THREE.Mesh(ribGeo, armorMat);
    rib.position.set(0, 2.55, z);
    root.add(rib);
  }

  // Twin Towering Smokestacks (Source of the giant distant black/brown smoke tornado plume!)
  for (const s of [-1, 1]) {
    const stackGeo = new THREE.CylinderGeometry(0.22, 0.26, 3.8, 10);
    const stack = new THREE.Mesh(stackGeo, armorMat);
    stack.position.set(s * 1.55, 3.6, -2.4);
    stack.castShadow = true;
    root.add(stack);
  }

  const smokestackPoint = new THREE.Object3D();
  smokestackPoint.position.set(0, 5.4, -2.2);
  root.add(smokestackPoint);

  // 8 Giant War-Rig Wheels
  const wheels: THREE.Object3D[] = [];
  const wheelGeo = new THREE.CylinderGeometry(1.05, 1.05, 0.85, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.9 });

  const zPositions = [-5.4, -2.2, 2.4, 5.8];
  for (const z of zPositions) {
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(s * 1.95, 1.05, z);
      w.castShadow = true;
      root.add(w);
      wheels.push(w);
    }
  }

  return { root, smokestackPoint, wheels };
}

export function createConvoyEscortBuggy(metalTex: THREE.Texture, variant: number): {
  root: THREE.Group;
  wheels: THREE.Object3D[];
} {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: variant % 2 === 0 ? 0x38281c : 0x2b231e,
    map: metalTex,
    roughness: 0.68,
    metalness: 0.6,
  });

  const bodyGeo = new THREE.BoxGeometry(1.75, 0.78, 3.8);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.set(0, 0.95, 0);
  body.castShadow = true;
  root.add(body);

  const cageGeo = new THREE.BoxGeometry(1.4, 0.55, 1.7);
  const cage = new THREE.Mesh(cageGeo, bodyMat);
  cage.position.set(0, 1.48, 0.15);
  cage.castShadow = true;
  root.add(cage);

  // Raider spikes on roof & sides
  const spikeGeo = new THREE.ConeGeometry(0.07, 0.75, 5);
  for (let i = -3; i <= 3; i++) {
    const sp = new THREE.Mesh(spikeGeo, bodyMat);
    sp.position.set(0, 1.95, i * 0.42);
    sp.rotation.x = -0.25;
    root.add(sp);
  }

  // Red signal flare pole on the rear of escort vehicles
  const poleGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6);
  const pole = new THREE.Mesh(poleGeo, bodyMat);
  pole.position.set(0.65, 2.0, 1.5);
  root.add(pole);

  const flareMat = new THREE.MeshBasicMaterial({ color: 0xff4518 });
  const flareGeo = new THREE.SphereGeometry(0.14, 8, 8);
  const flare = new THREE.Mesh(flareGeo, flareMat);
  flare.position.set(0.65, 3.1, 1.5);
  root.add(flare);

  const wheels: THREE.Object3D[] = [];
  const wGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.52, 14);
  wGeo.rotateZ(Math.PI / 2);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x181411, roughness: 0.9 });

  for (const z of [-1.35, 1.35]) {
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(wGeo, wMat);
      w.position.set(s * 1.18, 0.68, z);
      w.castShadow = true;
      root.add(w);
      wheels.push(w);
    }
  }

  return { root, wheels };
}
