import * as THREE from 'three';

export function createDesertSandTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Base scorched ochre sand
  ctx.fillStyle = '#C47F42';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle wind-swept lateral sand ripples & salt flat streaks
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const w = 40 + Math.random() * 180;
    const h = 2 + Math.random() * 6;
    const warm = Math.random() > 0.45;
    ctx.fillStyle = warm
      ? `rgba(222, 162, 102, ${0.06 + Math.random() * 0.08})`
      : `rgba(148, 84, 34, ${0.06 + Math.random() * 0.09})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, (Math.random() - 0.5) * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine desert grit & small stones for strong speed sensation
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const size = 1 + Math.random() * 2.5;
    const tone = Math.random();
    if (tone > 0.6) {
      ctx.fillStyle = 'rgba(238, 185, 128, 0.18)';
    } else if (tone > 0.25) {
      ctx.fillStyle = 'rgba(135, 74, 28, 0.20)';
    } else {
      ctx.fillStyle = 'rgba(92, 48, 16, 0.24)';
    }
    ctx.fillRect(x, y, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(90, 90);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSmokePuffTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);

  // Multi-lobed organic cloud puff so smoke/dust looks volumetric rather than circular
  const lobes = [
    { x: 128, y: 128, r: 108, a: 0.65 },
    { x: 102, y: 114, r: 76, a: 0.45 },
    { x: 154, y: 118, r: 74, a: 0.45 },
    { x: 118, y: 148, r: 78, a: 0.42 },
    { x: 144, y: 142, r: 72, a: 0.4 },
  ];

  for (const lobe of lobes) {
    const grad = ctx.createRadialGradient(lobe.x, lobe.y, 4, lobe.x, lobe.y, lobe.r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${lobe.a})`);
    grad.addColorStop(0.45, `rgba(245, 235, 225, ${lobe.a * 0.65})`);
    grad.addColorStop(0.78, `rgba(225, 210, 195, ${lobe.a * 0.22})`);
    grad.addColorStop(1, 'rgba(200, 180, 160, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lobe.x, lobe.y, lobe.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createRustedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Dark weathered gunmetal base
  ctx.fillStyle = '#2A2420';
  ctx.fillRect(0, 0, 512, 512);

  // Rust & sand patina patches
  for (let i = 0; i < 450; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 8 + Math.random() * 42;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    const isRust = Math.random() > 0.4;
    g.addColorStop(0, isRust ? 'rgba(118, 62, 32, 0.26)' : 'rgba(72, 64, 58, 0.24)');
    g.addColorStop(1, 'rgba(42, 36, 32, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brushed metal scratches
  ctx.strokeStyle = 'rgba(165, 148, 132, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 300; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 12);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates the signature high-contrast spiked vehicle shadow silhouette seen directly
 * beneath and slightly behind the player's car in the reference screenshot.
 */
export function createSpikedShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);

  // Soft outer ambient shadow base
  const softGrad = ctx.createRadialGradient(242, 265, 30, 242, 265, 195);
  softGrad.addColorStop(0, 'rgba(38, 19, 7, 0.78)');
  softGrad.addColorStop(0.6, 'rgba(48, 24, 9, 0.45)');
  softGrad.addColorStop(1, 'rgba(68, 36, 14, 0)');
  ctx.fillStyle = softGrad;
  ctx.beginPath();
  ctx.ellipse(242, 265, 165, 195, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp dark-ochre core chassis shadow + jagged perimeter spikes (matching screenshot!)
  ctx.fillStyle = 'rgba(34, 17, 6, 0.82)';
  ctx.beginPath();
  ctx.ellipse(246, 258, 92, 132, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Radial jagged spike shadow teeth around the left, rear-left, and rear perimeter
  const centerX = 246;
  const centerY = 266;
  const numSpikes = 34;
  ctx.fillStyle = 'rgba(36, 18, 7, 0.78)';

  for (let i = 0; i < numSpikes; i++) {
    // Cover left side, rear-left, rear, and right side
    const angle = (i / numSpikes) * Math.PI * 2;
    // Emphasize side and rear spikes just like the screenshot shadow
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    // Skip direct front-center nose
    if (sinA < -0.78 && Math.abs(cosA) < 0.55) continue;

    const innerRx = 82;
    const innerRy = 122;
    const spikeLen = 42 + (i % 3) * 14 + (cosA < 0 ? 14 : 0);

    const baseAngle1 = angle - 0.068;
    const baseAngle2 = angle + 0.068;

    const x1 = centerX + Math.cos(baseAngle1) * innerRx;
    const y1 = centerY + Math.sin(baseAngle1) * innerRy;
    const x2 = centerX + Math.cos(baseAngle2) * innerRx;
    const y2 = centerY + Math.sin(baseAngle2) * innerRy;

    const tipX = centerX + Math.cos(angle) * (innerRx + spikeLen);
    const tipY = centerY + Math.sin(angle) * (innerRy + spikeLen * 0.92);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}
