import * as THREE from "three";
import {
  skyDome,
  glowSprite,
  addGlow,
  makeNoiseParticles,
  box,
  cylinder,
} from "./helpers.js";
import { tween, easeOutCubic } from "../core/tween.js";

function makeTraveller(scale = 1) {
  const group = new THREE.Group();

  const skin = new THREE.MeshStandardMaterial({
    color: 0xc79a76,
    roughness: 0.72,
    flatShading: true,
    emissive: 0x1a0f08,
    emissiveIntensity: 0.12,
  });
  const coat = new THREE.MeshStandardMaterial({
    color: 0x5b4532,
    roughness: 0.94,
    flatShading: true,
    emissive: 0x221508,
    emissiveIntensity: 0.18,
  });
  const coatDark = new THREE.MeshStandardMaterial({
    color: 0x3c2d21,
    roughness: 0.96,
    flatShading: true,
  });
  const fur = new THREE.MeshStandardMaterial({
    color: 0x927852,
    roughness: 1,
    flatShading: true,
    emissive: 0x1c140c,
    emissiveIntensity: 0.12,
  });
  const trouser = new THREE.MeshStandardMaterial({ color: 0x2c2a26, roughness: 0.92, flatShading: true });
  const boot = new THREE.MeshStandardMaterial({ color: 0x241b15, roughness: 0.86, flatShading: true });
  const hair = new THREE.MeshStandardMaterial({ color: 0x392b22, roughness: 0.88, flatShading: true });

  const hips = new THREE.Group();
  hips.position.y = 0.9;
  group.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);

  const coatBody = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.38, 0.82, 10), coat);
  coatBody.position.y = 0.26;
  torso.add(coatBody);
  const coatShoulders = new THREE.Mesh(new THREE.SphereGeometry(0.31, 10, 8), coat);
  coatShoulders.position.y = 0.59;
  coatShoulders.scale.set(1.18, 0.58, 0.9);
  torso.add(coatShoulders);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.026, 5, 14), coatDark);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.03;
  torso.add(belt);

  // A deep fur collar and a narrow fur hem keep the silhouette readable as
  // a person in a heavy coat instead of a stack of white rings.
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.058, 7, 16), fur);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.69;
  torso.add(collar);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.045, 7, 18), fur);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = -0.15;
  torso.add(hem);

  // The open front of the coat reads from the front and at an angle.
  [-0.11, 0.11].forEach((x) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.62, 0.02), coatDark);
    lapel.position.set(x, 0.18, 0.285);
    lapel.rotation.z = x < 0 ? -0.08 : 0.08;
    torso.add(lapel);
  });
  [0.34, 0.16, -0.02].forEach((y) => {
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), coatDark);
    button.position.set(0.06, y, 0.33);
    torso.add(button);
  });

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.82;
  torso.add(headGroup);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.085, 0.14, 7), skin);
  neck.position.y = -0.02;
  headGroup.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 10), skin);
  head.position.y = 0.16;
  head.scale.set(0.92, 1.05, 0.96);
  headGroup.add(head);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.188, 12, 9, 0, Math.PI * 2, 0, 1.9), hair);
  hairCap.position.y = 0.17;
  hairCap.scale.set(1, 1.03, 1);
  headGroup.add(hairCap);
  const furHat = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.042, 6, 14), fur);
  furHat.rotation.x = Math.PI / 2;
  furHat.position.y = 0.25;
  headGroup.add(furHat);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.19, 6), hair);
  beard.position.set(0, 0.05, 0.115);
  beard.rotation.x = Math.PI / 2.7;
  headGroup.add(beard);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.08, 5), skin);
  nose.position.set(0, 0.155, 0.16);
  nose.rotation.x = Math.PI / 2;
  headGroup.add(nose);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b1510 });
  [-0.055, 0.055].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), eyeMat);
    eye.position.set(x, 0.195, 0.155);
    headGroup.add(eye);
  });

  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.39, 0.61, 0);
    pivot.rotation.z = side * 0.09;
    torso.add(pivot);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.4, 3, 6), coat);
    sleeve.position.y = -0.26;
    pivot.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.03, 5, 10), fur);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.46;
    pivot.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), skin);
    hand.position.y = -0.52;
    pivot.add(hand);
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.14, 0.9, 0);
    group.add(pivot);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.62, 3, 6), trouser);
    leg.position.y = -0.36;
    pivot.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.29), boot);
    foot.position.set(0, -0.825, 0.07);
    pivot.add(foot);
    return pivot;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // A soft blob shadow plants the figure on sand, rock, deck and cave floor.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 18),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  group.add(shadow);

  // Small lights travel with the figure so the coat, face and fur are
  // readable in the desert, the mountains, on the boat and in the cave.
  const key = new THREE.PointLight(0xffd6a4, 10, 9, 2);
  key.position.set(1.2, 2.4, 1.6);
  group.add(key);
  const rim = new THREE.PointLight(0x9edcf0, 7, 8, 2);
  rim.position.set(-1.3, 2.15, -1.1);
  group.add(rim);
  const faceFill = new THREE.PointLight(0xffe6c2, 4, 5, 2);
  faceFill.position.set(0.1, 1.95, 1.3);
  group.add(faceFill);

  group.scale.setScalar(scale);
  group.userData.armL = armL;
  group.userData.armR = armR;
  group.userData.legL = legL;
  group.userData.legR = legR;
  group.userData.head = headGroup;
  group.userData.walkPhase = 0;
  return group;
}

function animateTraveller(traveller, time, amount = 1) {
  const limbs = traveller.userData;
  if (!limbs.legL) return;
  const swing = Math.sin(time * 5.2) * 0.42 * amount;
  limbs.legL.rotation.x = swing;
  limbs.legR.rotation.x = -swing;
  limbs.armL.rotation.x = -swing * 0.7;
  if (limbs.holdTorch) {
    limbs.armR.rotation.x = -1.08 + Math.sin(time * 1.4) * 0.03;
    limbs.armR.rotation.z = 0.16;
  } else {
    limbs.armR.rotation.x = swing * 0.7;
  }
  limbs.head.rotation.y = Math.sin(time * 0.7) * 0.06;
  if (limbs.holdTorch) limbs.head.rotation.y *= 0.25;
}

// The desert dunes are sculpted above y=0, so the traveller has to stand on
// the sand rather than inside it. This follows the gentle downhill slope of
// the walking path closely enough that his boots stay planted.
function desertGroundAt(z) {
  return 1.73 + Math.min(0, z - 2) * 0.047;
}


function makeBoat(color = 0x2a2722) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.08 });
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.55, 3.2, 5, 1, false), mat);
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(1, 0.42, 1);
  group.add(hull);
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 0.06, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x554638, roughness: 0.86 })
  );
  deck.position.y = 0.24;
  group.add(deck);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 5), mat);
  mast.position.y = 1.6;
  group.add(mast);
  const sailGeo = new THREE.BufferGeometry();
  sailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([
    0, 2.9, 0,
    0, 1.0, 0,
    1.5, 1.0, 0,
  ]), 3));
  sailGeo.computeVertexNormals();
  const sail = new THREE.Mesh(
    sailGeo,
    new THREE.MeshStandardMaterial({
      color: 0xcfc4ae,
      roughness: 0.85,
      side: THREE.DoubleSide,
      emissive: 0x2a231a,
      emissiveIntensity: 0.4,
    })
  );
  group.add(sail);
  return group;
}

export function createImagination() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1b2325, 0.0062);
  scene.add(skyDome({
    top: "#0b1824",
    horizon: "#a39678",
    bottom: "#081012",
    radius: 620,
    horizonPower: 0.66,
  }));

  scene.add(new THREE.AmbientLight(0x8d8878, 1.8));
  scene.add(new THREE.HemisphereLight(0xafc6cb, 0x604d34, 1.45));
  const storyFill = new THREE.DirectionalLight(0xffe5c4, 1.9);
  storyFill.position.set(28, 46, 24);
  scene.add(storyFill);
  const storyRim = new THREE.DirectionalLight(0x8fd2e6, 1.05);
  storyRim.position.set(-34, 22, -40);
  scene.add(storyRim);

  // ---------------- DESERT ----------------
  const desert = new THREE.Group();
  desert.position.x = 0;
  scene.add(desert);

  const sandGeo = new THREE.PlaneGeometry(160, 160, 44, 44);
  sandGeo.rotateX(-Math.PI / 2);
  const pos = sandGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y =
      Math.sin(x * 0.055) * 2.4 +
      Math.cos(z * 0.07) * 2.0 +
      Math.sin((x + z) * 0.028) * 1.4;
    pos.setY(i, y);
  }
  sandGeo.computeVertexNormals();
  const sandMat = new THREE.MeshStandardMaterial({
    color: 0xc09763,
    roughness: 0.98,
    metalness: 0,
    flatShading: true,
  });
  const sand = new THREE.Mesh(sandGeo, sandMat);
  sand.position.y = -0.3;
  desert.add(sand);

  const duneMat = new THREE.MeshStandardMaterial({ color: 0x7d5c3a, roughness: 1, flatShading: true });
  for (let i = 0; i < 7; i++) {
    const dune = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), duneMat);
    dune.scale.set(18 + i * 5, 4 + (i % 3) * 2, 8 + (i % 4) * 3);
    dune.position.set(-55 + i * 19, -1.5, -30 - (i % 3) * 12);
    desert.add(dune);
  }

  const desertTraveller = makeTraveller(1.15);
  desertTraveller.position.set(0, desertGroundAt(6.5), 6.5);
  desert.add(desertTraveller);
  const desertRim = new THREE.PointLight(0xffd9a6, 42, 15, 2);
  desertRim.position.set(1.6, 3.2, 4.4);
  desert.add(desertRim);
  const desertKey = new THREE.PointLight(0xffe0b8, 38, 18, 2);
  desertKey.position.set(2.4, 3.8, 8.5);
  desert.add(desertKey);
  const desertBacklight = new THREE.PointLight(0x86cfe0, 18, 11, 2);
  desertBacklight.position.set(-2.2, 2.4, -1.2);
  desert.add(desertBacklight);

  const sun = glowSprite(0xffcf96, 34, 0.32);
  sun.position.set(34, 18, -64);
  desert.add(sun);
  addGlow(desert, [34, 18, -64], 0xffd3a3, 12, 0.26);
  const desertLight = new THREE.PointLight(0xffbb77, 82, 140, 2);
  desertLight.position.set(20, 30, -20);
  desert.add(desertLight);
  const wind = makeNoiseParticles(90, {
    size: 0.06,
    color: 0xffe5c2,
    opacity: 0.25,
    spread: [70, 12, 60],
    position: [0, 3, -10],
  });
  desert.add(wind);

  // ---------------- MOUNTAINS ----------------
  const mountain = new THREE.Group();
  mountain.position.x = 170;
  scene.add(mountain);

  const rockGround = new THREE.Mesh(
    new THREE.PlaneGeometry(170, 170),
    new THREE.MeshStandardMaterial({ color: 0x353b3d, roughness: 0.98, flatShading: true })
  );
  rockGround.rotation.x = -Math.PI / 2;
  rockGround.position.y = -1;
  mountain.add(rockGround);

  const peakMat = new THREE.MeshStandardMaterial({ color: 0x3c464c, roughness: 0.95, flatShading: true });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xdbe5e7, roughness: 0.8, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const h = 22 + (i % 4) * 11;
    const r = 12 + (i % 3) * 5;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), peakMat);
    peak.position.set(-58 + i * 15, h / 2 - 1, -30 - (i % 3) * 16);
    mountain.add(peak);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.35, h * 0.26, 5), snowMat);
    cap.position.set(peak.position.x, h * 0.87 - 1, peak.position.z);
    mountain.add(cap);
  }
  const mountainTraveller = makeTraveller(1.1);
  mountainTraveller.position.set(-2, -1.0, 8);
  mountain.add(mountainTraveller);
  const mountainLight = new THREE.PointLight(0x86b8d2, 76, 150, 2);
  mountainLight.position.set(0, 40, -30);
  mountain.add(mountainLight);
  const moon = glowSprite(0xb9d7e6, 16, 0.36);
  moon.position.set(20, 30, -70);
  mountain.add(moon);
  const snow = makeNoiseParticles(120, {
    size: 0.045,
    color: 0xeaf4f6,
    opacity: 0.35,
    spread: [80, 30, 60],
    position: [0, 12, -20],
  });
  mountain.add(snow);

  // ---------------- OCEAN ----------------
  const ocean = new THREE.Group();
  ocean.position.x = 340;
  scene.add(ocean);

  const waterGeo = new THREE.PlaneGeometry(200, 200, 54, 54);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x173b48,
    roughness: 0.22,
    metalness: 0.55,
    flatShading: true,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -0.5;
  ocean.add(water);
  const baseWater = Float32Array.from(waterGeo.attributes.position.array);

  const boat = makeBoat(0x3a352c);
  boat.position.set(0, 0.1, -8);
  boat.scale.setScalar(1.2);
  ocean.add(boat);
  const oceanTraveller = makeTraveller(0.7);
  oceanTraveller.position.set(0, 0.27, 0.2);
  oceanTraveller.rotation.y = Math.PI;
  boat.add(oceanTraveller);
  const boatFill = new THREE.PointLight(0xffe2b4, 46, 18, 2);
  boatFill.position.set(0, 4.6, 2.2);
  ocean.add(boatFill);
  const boatKey = new THREE.PointLight(0xffd7a8, 40, 20, 2);
  boatKey.position.set(2.4, 3.4, 11);
  ocean.add(boatKey);
  const boatRim = new THREE.PointLight(0x8fd7e8, 28, 14, 2);
  boatRim.position.set(-2.8, 3.2, -5.5);
  ocean.add(boatRim);
  const oceanLight = new THREE.PointLight(0x6fb8cf, 86, 140, 2);
  oceanLight.position.set(0, 20, -30);
  ocean.add(oceanLight);
  const horizonGlow = glowSprite(0xffc98e, 30, 0.22);
  horizonGlow.position.set(0, 8, -90);
  ocean.add(horizonGlow);
  const seaGlints = makeNoiseParticles(130, {
    size: 0.09,
    color: 0xbfeaf2,
    opacity: 0.28,
    spread: [80, 1.5, 80],
    position: [0, 0.1, -10],
  });
  ocean.add(seaGlints);

  // ---------------- CAVE ----------------
  const cave = new THREE.Group();
  cave.position.x = 520;
  scene.add(cave);

  const caveGround = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshStandardMaterial({ color: 0x101315, roughness: 0.94, flatShading: true })
  );
  caveGround.rotation.x = -Math.PI / 2;
  caveGround.position.y = -0.1;
  cave.add(caveGround);

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x1b1e20, roughness: 0.94, flatShading: true });
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const x = Math.cos(angle) * (10 + (i % 3));
    const z = Math.sin(angle) * (10 + (i % 5));
    // Leave the foreground open so the question mark, traveller and symbols
    // are never hidden behind a rock.
    if (z > 4.5) continue;
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + (i % 4), 0), rockMat);
    rock.position.set(x, 1 + (i % 4) * 1.4, z);
    rock.scale.set(1.4 + (i % 3) * 0.6, 2.0 + (i % 4) * 0.9, 1.2 + (i % 2));
    cave.add(rock);
  }
  const caveCeiling = new THREE.Mesh(new THREE.SphereGeometry(23, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({
    color: 0x050607,
    side: THREE.BackSide,
  }));
  caveCeiling.position.y = 14;
  cave.add(caveCeiling);

  const lightBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 2.4, 13, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xc9efff,
      transparent: true,
      opacity: 0.016,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );
  lightBeam.position.set(0, 9.7, -1.6);
  cave.add(lightBeam);

  const pedestal = cylinder(1.4, 1.7, 0.5, new THREE.MeshStandardMaterial({
    color: 0x13181c,
    metalness: 0.55,
    roughness: 0.4,
  }), [0, 0.25, 0], 32);
  cave.add(pedestal);
  const pedestalRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.018, 6, 64),
    new THREE.MeshBasicMaterial({ color: 0x7bd8ff, transparent: true, opacity: 0.35, toneMapped: false })
  );
  pedestalRing.rotation.x = Math.PI / 2;
  pedestalRing.position.y = 0.52;
  cave.add(pedestalRing);

  const question = new THREE.Group();
  question.position.set(0, 3.35, 0);
  cave.add(question);
  const qMat = new THREE.MeshBasicMaterial({ color: 0xa9efff, toneMapped: false });
  // A hand-drawn question mark, oriented to read correctly from the camera.
  const qCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, -0.18, 0),
    new THREE.Vector3(-0.63, 0.32, 0),
    new THREE.Vector3(-0.36, 0.76, 0),
    new THREE.Vector3(0.15, 0.83, 0),
    new THREE.Vector3(0.58, 0.58, 0),
    new THREE.Vector3(0.49, 0.16, 0),
    new THREE.Vector3(0.12, -0.2, 0),
    new THREE.Vector3(0.0, -0.52, 0),
  ]);
  const qHook = new THREE.Mesh(new THREE.TubeGeometry(qCurve, 42, 0.115, 10, false), qMat);
  question.add(qHook);
  const qDot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), qMat);
  qDot.position.set(0.0, -0.92, 0);
  question.add(qDot);
  const qGlow = glowSprite(0x7bd8ff, 5.9, 0.3);
  qGlow.position.y = 0.05;
  question.add(qGlow);

  const caveLight = new THREE.PointLight(0x95e2ff, 96, 38, 2);
  caveLight.position.set(0, 4.4, 4.2);
  cave.add(caveLight);
  const caveFill = new THREE.PointLight(0xffd6a3, 42, 26, 2);
  caveFill.position.set(-5, 2.8, 6);
  cave.add(caveFill);
  const caveDust = makeNoiseParticles(110, {
    size: 0.03,
    color: 0xcfeff8,
    opacity: 0.3,
    spread: [14, 12, 14],
    position: [0, 4, 0],
  });
  cave.add(caveDust);

  const caveTraveller = makeTraveller(1.16);
  caveTraveller.position.set(-1.0, -0.1, 2.2);
  caveTraveller.rotation.y = Math.PI;
  caveTraveller.rotation.z = -0.03;
  caveTraveller.userData.holdTorch = true;
  cave.add(caveTraveller);

  const torch = new THREE.Group();
  torch.position.set(0.02, -0.55, 0.08);
  caveTraveller.userData.armR.add(torch);
  const torchHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.045, 0.72, 7),
    new THREE.MeshStandardMaterial({ color: 0x3a2516, roughness: 0.9 })
  );
  torchHandle.position.y = 0.2;
  torch.add(torchHandle);
  const torchCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe9b8, toneMapped: false })
  );
  torchCore.position.y = 0.58;
  torch.add(torchCore);
  const torchFlame = glowSprite(0xffa94d, 1.5, 0.75);
  torchFlame.position.y = 0.64;
  torch.add(torchFlame);
  const torchLight = new THREE.PointLight(0xffac62, 34, 10, 2);
  torchLight.position.set(0, 0.7, 0.18);
  torch.add(torchLight);
  const travellerRim = new THREE.PointLight(0x9fe8ff, 22, 10, 2);
  travellerRim.position.set(-2.6, 2.2, 4.9);
  cave.add(travellerRim);
  const torchBacklight = new THREE.PointLight(0xffb070, 30, 9, 2);
  torchBacklight.position.set(-0.45, 2.5, 6.35);
  cave.add(torchBacklight);

  // Clear symbols for the ending choice.
  const icons = {};

  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.52);
  heartShape.bezierCurveTo(-0.14, -0.35, -0.62, -0.02, -0.58, 0.3);
  heartShape.bezierCurveTo(-0.54, 0.64, -0.16, 0.7, 0, 0.49);
  heartShape.bezierCurveTo(0.16, 0.7, 0.54, 0.64, 0.58, 0.3);
  heartShape.bezierCurveTo(0.62, -0.02, 0.14, -0.35, 0, -0.52);
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 20,
  });
  heartGeo.center();
  const love = new THREE.Group();
  const heart = new THREE.Mesh(
    heartGeo,
    new THREE.MeshBasicMaterial({ color: 0xff7185, toneMapped: false })
  );
  heart.scale.setScalar(1.25);
  love.add(heart);
  love.position.set(0, 2.9, 1.0);
  icons.love = love;
  cave.add(love);
  addGlow(love, [0, 0, 0], 0xff5f78, 3.8, 0.26);

  const wealth = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffc34f,
    emissive: 0x6b4400,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.25,
  });
  for (let i = 0; i < 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.23, 0.34), goldMat);
    bar.position.set((i - 1) * 0.08, (i - 1) * 0.27, 0);
    bar.rotation.y = i % 2 ? 0.12 : -0.08;
    wealth.add(bar);
  }
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.045, 24), goldMat);
  coin.rotation.x = Math.PI / 2;
  coin.position.set(0.4, -0.25, 0.2);
  wealth.add(coin);
  wealth.position.set(0, 2.75, 1.15);
  icons.wealth = wealth;
  cave.add(wealth);
  addGlow(wealth, [0, 0.1, 0], 0xffc766, 3.4, 0.24);

  const revenge = new THREE.Group();
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.08, 0);
  bladeShape.lineTo(-0.08, 0.84);
  bladeShape.lineTo(0.08, 1.12);
  bladeShape.lineTo(0.2, 0.84);
  bladeShape.lineTo(0.15, 0);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  const blade = new THREE.Mesh(
    bladeGeo,
    new THREE.MeshStandardMaterial({
      color: 0xd6e6e9,
      emissive: 0x233d46,
      emissiveIntensity: 0.5,
      metalness: 0.9,
      roughness: 0.18,
    })
  );
  blade.position.set(-0.055, 0.18, -0.035);
  revenge.add(blade);
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.07, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xb9cad0, toneMapped: false })
  );
  guard.position.y = 0.17;
  revenge.add(guard);
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.075, 0.48, 8),
    new THREE.MeshBasicMaterial({ color: 0x34231f })
  );
  handle.position.y = -0.1;
  revenge.add(handle);
  revenge.position.set(0, 2.75, 1.0);
  revenge.rotation.z = -0.18;
  icons.revenge = revenge;
  cave.add(revenge);
  addGlow(revenge, [0, 0.5, 0], 0x9ee8ff, 2.9, 0.2);

  Object.values(icons).forEach((icon) => {
    icon.visible = false;
    icon.scale.setScalar(0.01);
  });

  const stages = {
    desert: { pos: [0, 3.6, 17], target: [0, 2.4, -16], fov: 46 },
    mountain: { pos: [172, 4.5, 19], target: [169, 3.2, -28], fov: 52 },
    ocean: { pos: [340, 2.9, -0.5], target: [340, 1.4, -12], fov: 44 },
    cave: { pos: [520, 3.3, 10.8], target: [520, 2.9, 0], fov: 44 },
  };

  const env = {
    scene,
    stages,
    defaultPos: new THREE.Vector3(...stages.desert.pos),
    defaultTarget: new THREE.Vector3(...stages.desert.target),
    drift: 0.02,
    iconGroup: icons,
    question,
    storyTime: 0,
    resetStory() {
      this.storyTime = 0;
      Object.values(icons).forEach((icon) => {
        icon.visible = false;
        icon.scale.setScalar(0.01);
        icon.rotation.set(0, 0, icon === icons.revenge ? -0.18 : 0);
      });
      question.visible = true;
      desertTraveller.position.set(0, desertGroundAt(6.5), 6.5);
      mountainTraveller.position.set(-2, -1.0, 8);
      boat.position.set(0, 0.1, -8);
      oceanTraveller.position.set(0, 0.27, 0.2);
    },
    async showIcon(kind) {
      Object.entries(icons).forEach(([key, icon]) => {
        icon.visible = key === kind;
        icon.scale.setScalar(0.01);
      });
      question.visible = false;
      const icon = icons[kind];
      if (!icon) return;
      icon.visible = true;
      await tween({
        duration: 650,
        ease: easeOutCubic,
        onUpdate: (t) => icon.scale.setScalar(0.01 + t * 0.99),
      });
    },
    hideIcons({ showQuestion = true } = {}) {
      Object.values(icons).forEach((icon) => {
        icon.visible = false;
        icon.scale.setScalar(0.01);
      });
      question.visible = showQuestion;
    },
    update(dt, time) {
      this.storyTime += dt;
      const story = this.storyTime;
      const posAttr = water.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const x = baseWater[i * 3];
        const z = baseWater[i * 3 + 2];
        posAttr.setY(i, Math.sin(x * 0.18 + time * 0.8) * 0.22 + Math.cos(z * 0.22 + time * 0.6) * 0.18);
      }
      posAttr.needsUpdate = true;
      water.geometry.computeVertexNormals();

      // The traveller actually crosses the desert and walks toward the peaks,
      // while the boat sails away through the swell instead of bobbing in place.
      const desertZ = 6.5 - ((story * 0.62) % 6.2);
      desertTraveller.position.z = desertZ;
      desertTraveller.position.x = Math.sin(story * 0.35) * 0.55;
      animateTraveller(desertTraveller, story * 1.25, 1);

      mountainTraveller.position.z = 8 - ((story * 0.5) % 8.2);
      mountainTraveller.position.x = -2 + Math.sin(story * 0.26) * 0.5;
      animateTraveller(mountainTraveller, story * 1.15 + 1.4, 1);

      boat.position.z = -8 - ((story * 0.4) % 7.5);
      boat.position.x = Math.sin(story * 0.22) * 1.2;
      boat.position.y = 0.08 + Math.sin(time * 0.7) * 0.16;
      boat.rotation.z = Math.sin(time * 0.55) * 0.025;
      boat.rotation.x = Math.sin(time * 0.44 + 1.2) * 0.012;
      animateTraveller(oceanTraveller, story * 0.6, 0.16);

      desertTraveller.position.y = desertGroundAt(desertZ) + Math.sin(time * 1.1) * 0.02;
      mountainTraveller.position.y = -1.0 + Math.sin(time * 1.0 + 2) * 0.02;
      caveTraveller.position.y = -0.1 + Math.sin(time * 0.9) * 0.012;
      animateTraveller(caveTraveller, story * 0.7 + 0.8, 0.22);

      question.rotation.y = Math.sin(time * 0.3) * 0.18;
      qGlow.material.opacity = 0.26 + Math.sin(time * 1.7) * 0.08;
      pedestalRing.rotation.z = time * 0.2;
      wind.rotation.y = time * 0.01;
      snow.position.y = 12 + Math.sin(time * 0.2) * 0.6;
      seaGlints.position.y = 0.1 + Math.sin(time * 0.5) * 0.04;
      torchFlame.material.opacity = 0.66 + Math.sin(time * 9.5) * 0.12;
      torchLight.intensity = 30 + Math.sin(time * 7.2) * 5;
      if (icons.love.visible) icons.love.rotation.y = Math.sin(time * 0.7) * 0.2;
      if (icons.wealth.visible) icons.wealth.rotation.y = time * 0.4;
      if (icons.revenge.visible) icons.revenge.rotation.y = Math.sin(time * 0.8) * 0.3;
    },
    resize() {},
  };
  return env;
}
