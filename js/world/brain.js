import * as THREE from "three";
import {
  makeRng,
  skyDome,
  labelMesh,
  glowSprite,
  addGlow,
  makeNoiseParticles,
  cylinder,
} from "./helpers.js";

export function createBrain() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05080b, 0.015);
  scene.add(skyDome({
    top: "#040609",
    horizon: "#101b22",
    bottom: "#030507",
    radius: 90,
    horizonPower: 0.4,
  }));

  scene.add(new THREE.AmbientLight(0x465b63, 0.95));
  const key = new THREE.SpotLight(0xa8e2ff, 62, 32, 0.62, 0.75, 1.4);
  key.position.set(2, 9, 6);
  key.target.position.set(0, 2.4, 0);
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xffc9a0, 0.58);
  fill.position.set(-6, 5, 5);
  scene.add(fill);
  const rim = new THREE.PointLight(0xff9b45, 22, 20, 2);
  rim.position.set(-5, 3.6, -3.2);
  scene.add(rim);
  const under = new THREE.PointLight(0x2d8aa8, 7, 15, 2);
  under.position.set(0, 0.4, 0);
  scene.add(under);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(28, 72),
    new THREE.MeshStandardMaterial({
      color: 0x070b0e,
      metalness: 0.82,
      roughness: 0.2,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.8;
  scene.add(floor);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(7.6, 0.018, 8, 128),
    new THREE.MeshBasicMaterial({ color: 0x67b8d2, transparent: true, opacity: 0.25, toneMapped: false })
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = -0.78;
  scene.add(innerRing);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(11.5, 0.012, 8, 128),
    new THREE.MeshBasicMaterial({ color: 0x67b8d2, transparent: true, opacity: 0.11, toneMapped: false })
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = -0.78;
  scene.add(outerRing);

  const pedestal = new THREE.Group();
  const base = cylinder(3.8, 4.2, 0.42, new THREE.MeshStandardMaterial({
    color: 0x11181d,
    metalness: 0.75,
    roughness: 0.28,
  }), [0, -0.55, 0], 48);
  pedestal.add(base);
  const rimLight = new THREE.Mesh(
    new THREE.TorusGeometry(3.8, 0.025, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x7bd8ff, transparent: true, opacity: 0.5, toneMapped: false })
  );
  rimLight.rotation.x = Math.PI / 2;
  rimLight.position.y = -0.33;
  pedestal.add(rimLight);
  scene.add(pedestal);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.35, 5.4, 48, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x9fd9e8,
      transparent: true,
      opacity: 0.045,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glass.position.y = 2.4;
  scene.add(glass);

  for (const y of [0.05, 5.25]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.35, 0.02, 8, 80),
      new THREE.MeshBasicMaterial({ color: 0x7bd8ff, transparent: true, opacity: 0.22, toneMapped: false })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    scene.add(ring);
  }

  // ---------------------------------------------------------------------------
  // Brain
  // ---------------------------------------------------------------------------
  const brain = new THREE.Group();
  brain.position.set(0, 2.7, 0);
  brain.rotation.set(0.08, -0.16, 0);
  scene.add(brain);

  // A fine bump pattern supplies the small gyri; the geometry below supplies
  // the big folding. Together they read as brain tissue at a distance.
  const foldCanvas = document.createElement("canvas");
  foldCanvas.width = 768;
  foldCanvas.height = 384;
  {
    const ctx = foldCanvas.getContext("2d");
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 768, 384);
    const frng = makeRng(4242);
    for (let i = 0; i < 190; i++) {
      const x = frng() * 768;
      const y = frng() * 384;
      const len = 36 + frng() * 150;
      const bend = (frng() - 0.5) * 74;
      ctx.strokeStyle = `rgba(24,24,24,${0.14 + frng() * 0.24})`;
      ctx.lineWidth = 2 + frng() * 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + len * 0.35, y + bend,
        x + len * 0.65, y - bend,
        x + len, y + (frng() - 0.5) * 26
      );
      ctx.stroke();
      ctx.strokeStyle = `rgba(224,224,224,${0.09 + frng() * 0.15})`;
      ctx.lineWidth = 1 + frng() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y + 3);
      ctx.bezierCurveTo(
        x + len * 0.35, y + bend + 3,
        x + len * 0.65, y - bend + 3,
        x + len, y + (frng() - 0.5) * 26 + 3
      );
      ctx.stroke();
    }
  }
  const foldBump = new THREE.CanvasTexture(foldCanvas);
  foldBump.wrapS = THREE.RepeatWrapping;
  foldBump.wrapT = THREE.RepeatWrapping;
  foldBump.repeat.set(3.0, 1.5);
  foldBump.anisotropy = 4;

  const tissueMat = new THREE.MeshStandardMaterial({
    color: 0xa86c66,
    roughness: 0.84,
    metalness: 0.01,
    bumpMap: foldBump,
    bumpScale: 0.36,
    vertexColors: true,
  });
  const temporalMat = new THREE.MeshStandardMaterial({
    color: 0xa56964,
    roughness: 0.86,
    metalness: 0.01,
    bumpMap: foldBump,
    bumpScale: 0.24,
    vertexColors: true,
  });
  const deepMat = new THREE.MeshStandardMaterial({
    color: 0x6b3b40,
    roughness: 0.9,
    metalness: 0.01,
  });
  const cerebMat = new THREE.MeshStandardMaterial({
    color: 0xa36d6d,
    roughness: 0.86,
    metalness: 0.01,
    bumpMap: foldBump,
    bumpScale: 0.1,
  });
  const BASE = { x: 1.56, y: 1.16, z: 1.82 };
  const unit = new THREE.Vector3();

  function foldOffset(n) {
    const theta = Math.atan2(n.z, n.x);
    const phi = Math.acos(THREE.MathUtils.clamp(n.y, -1, 1));
    const warp = Math.sin(theta * 3.1 + phi * 2.4) * 0.22;
    const fold =
      Math.sin(theta * 8.0 + phi * 3.6 + warp) * 0.3 +
      Math.sin(theta * 16.0 - phi * 8.1 + 1.7) * 0.38 +
      Math.sin(theta * 27.0 + phi * 13.3 + 0.4) * 0.28 +
      Math.sin(theta * 41.0 - phi * 19.2 + 2.2) * 0.16;
    return fold * (0.55 + 0.45 * Math.abs(n.y));
  }
  // 1.12 is the approximate peak of foldOffset, used to normalise shading.

  function surfacePoint(n, radius = 1) {
    unit.copy(n).normalize();
    const taper = 1 - 0.1 * Math.pow(Math.abs(unit.z), 3);
    let x = unit.x * BASE.x * taper;
    let y = unit.y * BASE.y;
    let z = unit.z * BASE.z;
    if (y < 0) y *= 0.82;
    const scale = radius * (1 + foldOffset(unit) * 0.078);
    return new THREE.Vector3(x * scale, y * scale, z * scale);
  }

  // One continuous cerebrum, wider at the sides and tapered front-to-back.
  const brainGeo = new THREE.SphereGeometry(1, 96, 64);
  const bp = brainGeo.attributes.position;
  const foldColors = new Float32Array(bp.count * 3);
  for (let i = 0; i < bp.count; i++) {
    unit.set(bp.getX(i), bp.getY(i), bp.getZ(i));
    const p = surfacePoint(unit, 1);
    bp.setXYZ(i, p.x, p.y, p.z);
    // Darken the valleys so the folds survive even in soft light.
    const fold = foldOffset(unit) / 1.12;
    const shade = 0.66 + fold * 0.4;
    foldColors[i * 3] = shade * 0.97;
    foldColors[i * 3 + 1] = shade * 0.89;
    foldColors[i * 3 + 2] = shade * 0.89;
  }
  brainGeo.setAttribute("color", new THREE.BufferAttribute(foldColors, 3));
  brainGeo.computeVertexNormals();
  brain.add(new THREE.Mesh(brainGeo, tissueMat));

  // Temporal lobes give the silhouette its characteristic split at the sides.
  for (const side of [-1, 1]) {
    const lobeGeo = new THREE.SphereGeometry(1, 48, 34);
    const lp = lobeGeo.attributes.position;
    const lc = new Float32Array(lp.count * 3);
    const ln = new THREE.Vector3();
    for (let i = 0; i < lp.count; i++) {
      ln.set(lp.getX(i), lp.getY(i), lp.getZ(i)).normalize();
      const wrinkle =
        Math.sin(ln.x * 9 + ln.z * 6 + ln.y * 4) * 0.045 +
        Math.sin(ln.x * 17 - ln.z * 11 + 1.3) * 0.028;
      const k = 1 + wrinkle;
      lp.setXYZ(i, ln.x * k, ln.y * k, ln.z * k);
      const shade = 0.76 + wrinkle * 3.4;
      lc[i * 3] = shade * 0.98;
      lc[i * 3 + 1] = shade * 0.9;
      lc[i * 3 + 2] = shade * 0.9;
    }
    lobeGeo.setAttribute("color", new THREE.BufferAttribute(lc, 3));
    lobeGeo.computeVertexNormals();
    const lobe = new THREE.Mesh(lobeGeo, temporalMat);
    lobe.scale.set(0.54, 0.46, 1.02);
    lobe.position.set(side * 1.02, -0.44, 0.18);
    lobe.rotation.set(0.04, side * 0.06, side * 0.07);
    brain.add(lobe);
  }

  // Cerebellum: a smaller, tightly folded pair of lobes beneath the back.
  for (const side of [-1, 1]) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 22), cerebMat);
    lobe.scale.set(0.52, 0.38, 0.42);
    lobe.position.set(side * 0.44, -1.05, -0.92);
    brain.add(lobe);
    for (let j = 0; j < 6; j++) {
      const y = -1.18 + j * 0.083;
      const pts = [
        new THREE.Vector3(side * 0.17, y, -0.69),
        new THREE.Vector3(side * 0.38, y + 0.02, -0.66),
        new THREE.Vector3(side * 0.59, y + 0.01, -0.69),
        new THREE.Vector3(side * 0.78, y - 0.01, -0.77),
      ];
      const groove = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.019, 4, false),
        deepMat
      );
      brain.add(groove);
    }
  }

  // Brain stem and pons: short, tapered and tucked behind the cerebellum so
  // the silhouette reads as a brain rather than a mushroom on a stalk.
  const pons = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), cerebMat);
  pons.position.set(0, -1.16, -0.58);
  pons.scale.set(1.05, 0.9, 0.82);
  brain.add(pons);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.21, 0.82, 12), cerebMat);
  stem.position.set(0, -1.58, -0.72);
  stem.rotation.x = 0.25;
  brain.add(stem);
  const medulla = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), cerebMat);
  medulla.position.set(0, -1.95, -0.84);
  medulla.scale.set(0.9, 1.15, 0.86);
  brain.add(medulla);

  // Deep midline fissure across the top and down the front.
  const topMidline = [];
  for (let i = 0; i <= 20; i++) {
    const z = 1.55 - (i / 20) * 2.95;
    const n = new THREE.Vector3(0, 1.02, z / BASE.z);
    topMidline.push(surfacePoint(n, 0.995));
  }
  brain.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topMidline), 42, 0.03, 6, false),
    deepMat
  ));

  const frontMidline = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const n = new THREE.Vector3(0, 0.78 - t * 0.86, 1.18 - t * 0.2);
    frontMidline.push(surfacePoint(n, 0.995));
  }
  brain.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(frontMidline), 24, 0.036, 6, false),
    deepMat
  ));

  // Sylvian fissures separate the temporal lobes from the cerebrum.
  for (const side of [-1, 1]) {
    const pts = [
      new THREE.Vector3(side * 0.58, -0.02, 1.3),
      new THREE.Vector3(side * 1.1, -0.14, 0.92),
      new THREE.Vector3(side * 1.48, -0.24, 0.22),
      new THREE.Vector3(side * 1.3, -0.44, -0.4),
    ];
    brain.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.026, 5, false),
      deepMat
    ));
  }

  // ATROS chip seated on the upper-right hemisphere.
  const chipGroup = new THREE.Group();
  chipGroup.position.set(0.78, 0.96, 0.34);
  chipGroup.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0.42, 0.9, 0.14).normalize()
  );
  const chip = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.06, 0.46),
    new THREE.MeshStandardMaterial({
      color: 0x0b1114,
      metalness: 0.45,
      roughness: 0.58,
      emissive: 0x0d2027,
      emissiveIntensity: 0.5,
    })
  );
  chipGroup.add(chip);
  const chipLabel = labelMesh("ATROS", {
    worldWidth: 0.52,
    width: 512,
    height: 150,
    font: "500 62px 'Space Grotesk', sans-serif",
    background: "rgba(3,8,11,1)",
    color: "#a9ecff",
  });
  chipLabel.rotation.x = -Math.PI / 2;
  chipLabel.position.y = 0.056;
  chipGroup.add(chipLabel);
  const chipGlow = glowSprite(0x7bd8ff, 0.95, 0.18);
  chipGlow.position.y = 0.2;
  chipGroup.add(chipGlow);
  brain.add(chipGroup);

  // A single thin cable runs from the chip down the back of the brain.
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x0d1418, roughness: 0.55, metalness: 0.35 });
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.98, 0.94, 0.3),
    new THREE.Vector3(1.32, 0.78, -0.18),
    new THREE.Vector3(1.16, 0.1, -0.72),
    new THREE.Vector3(0.62, -0.9, -0.82),
    new THREE.Vector3(0.24, -1.7, -0.5),
  ]);
  brain.add(new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 28, 0.016, 5, false),
    cableMat
  ));

  // Holographic rings
  const holoRings = [];
  const holoMats = [
    new THREE.MeshBasicMaterial({ color: 0x7bd8ff, transparent: true, opacity: 0.22, toneMapped: false }),
    new THREE.MeshBasicMaterial({ color: 0x7bd8ff, transparent: true, opacity: 0.13, toneMapped: false }),
    new THREE.MeshBasicMaterial({ color: 0xff9b45, transparent: true, opacity: 0.09, toneMapped: false }),
  ];
  [
    { r: 5.1, y: 1.2, arc: Math.PI * 1.6, tilt: 0.12 },
    { r: 5.9, y: 2.7, arc: Math.PI * 1.2, tilt: -0.25 },
    { r: 6.8, y: 4.1, arc: Math.PI * 0.7, tilt: 0.3 },
  ].forEach((r, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r.r, 0.012, 6, 120, r.arc), holoMats[i]);
    ring.rotation.set(Math.PI / 2 + r.tilt, 0, i * 0.9);
    ring.position.y = r.y;
    scene.add(ring);
    holoRings.push(ring);
  });

  const statusLabels = [
    { text: "COMPLIANT", pos: [-2.75, 4.35, 1.7], width: 1.15, color: "#7bd8ff" },
    { text: "97.4%", pos: [2.65, 3.7, 1.6], width: 0.9, color: "#ff9b45" },
  ];
  statusLabels.forEach((s) => {
    const mesh = labelMesh(s.text, {
      worldWidth: s.width,
      width: 512,
      height: 150,
      color: s.color,
      border: "rgba(255,255,255,0.2)",
      background: "rgba(4,8,11,0.55)",
      font: "400 54px monospace",
    });
    mesh.position.set(...s.pos);
    mesh.lookAt(0, 2.6, 10);
    scene.add(mesh);
  });

  const particles = makeNoiseParticles(260, {
    size: 0.045,
    color: 0x9bd9ea,
    opacity: 0.42,
    spread: [18, 10, 18],
    position: [0, 2.6, 0],
  });
  scene.add(particles);

  addGlow(scene, [0, 2.4, 0], 0x4b9dbd, 12, 0.12);

  const env = {
    scene,
    defaultPos: new THREE.Vector3(3.6, 4.9, 8.2),
    defaultTarget: new THREE.Vector3(0, 2.75, 0),
    drift: 0.035,
    widePos: [3.6, 4.9, 8.2],
    wideTarget: [0, 2.75, 0],
    closePos: [3.1, 4.25, 6.2],
    closeTarget: [0, 2.84, 0],
    chipPos: [2.5, 5.05, 4.35],
    chipTarget: [0.78, 3.8, 0.38],
    update(dt, time) {
      brain.position.y = 2.7 + Math.sin(time * 0.55) * 0.04;
      brain.rotation.y = -0.16 + Math.sin(time * 0.12) * 0.07;
      brain.rotation.z = Math.sin(time * 0.21) * 0.008;
      holoRings.forEach((ring, i) => {
        ring.rotation.z += dt * (0.035 + i * 0.012) * (i % 2 === 0 ? 1 : -1);
      });
      particles.rotation.y = time * 0.008;
      chipGlow.material.opacity = 0.4 + Math.sin(time * 2.1) * 0.1;
      rimLight.intensity = 20 + Math.sin(time * 0.8) * 5;
    },
    resize() {},
  };
  return env;
}
