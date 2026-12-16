import * as THREE from "three";
import {
  skyDome,
  makeFacadeMaterials,
  makeRng,
  glowSprite,
  addGlow,
  setShadows,
  box,
  cylinder,
} from "./helpers.js";
import { Character } from "./character.js";
import { tween, wait, easeInOutCubic, easeOutCubic, clamp } from "../core/tween.js";

function tubeBetween(a, b, radius, material, segments = 8) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = new THREE.Vector3().subVectors(vb, va);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, segments), material);
  mesh.position.copy(va).add(vb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function makeCar({ police = false } = {}) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: police ? 0xbfc4c0 : 0x2d363a,
    metalness: police ? 0.75 : 0.6,
    roughness: police ? 0.28 : 0.38,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0c0f12, metalness: 0.6, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x21343c,
    metalness: 0.4,
    roughness: 0.1,
    transparent: true,
    opacity: 0.85,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.8 });
  const lightMat = new THREE.MeshBasicMaterial({ color: police ? 0xffffff : 0xdaf7ff, toneMapped: false });
  const tailMat = new THREE.MeshBasicMaterial({ color: police ? 0xff5544 : 0xff8b4a, toneMapped: false });

  const body = box(1.9, 0.5, 4.0, bodyMat, [0, 0.58, 0]);
  group.add(body);
  const hood = box(1.8, 0.18, 1.1, bodyMat, [0, 0.88, -1.3]);
  group.add(hood);
  const cabin = box(1.62, 0.58, 1.95, glassMat, [0, 1.05, 0.18]);
  group.add(cabin);
  const roof = box(1.5, 0.1, 1.7, bodyMat, [0, 1.38, 0.18]);
  group.add(roof);
  const skirt = box(1.92, 0.18, 3.2, trimMat, [0, 0.35, 0]);
  group.add(skirt);

  const wheelPositions = [
    [-0.95, 0.33, -1.28],
    [0.95, 0.33, -1.28],
    [-0.95, 0.33, 1.28],
    [0.95, 0.33, 1.28],
  ];
  wheelPositions.forEach(([x, y, z]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, y, z);
    group.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 8), new THREE.MeshStandardMaterial({ color: 0x6c797d, metalness: 0.8, roughness: 0.3 }));
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, y, z);
    group.add(hub);
  });

  for (const side of [-1, 1]) {
    const lamp = box(0.38, 0.12, 0.06, lightMat, [side * 0.55, 0.7, -2.02]);
    group.add(lamp);
    const tail = box(0.3, 0.1, 0.05, tailMat, [side * 0.6, 0.7, 2.02]);
    group.add(tail);
    const strip = box(0.03, 0.025, 2.8, new THREE.MeshBasicMaterial({ color: police ? 0xffffff : 0x67cce8, toneMapped: false, transparent: true, opacity: 0.4 }), [side * 0.97, 0.5, 0]);
    group.add(strip);
    const glow = glowSprite(police ? 0xffffff : 0x8fe7ff, 1.2, 0.35);
    glow.position.set(side * 0.55, 0.7, -2.08);
    group.add(glow);
  }

  let lightBar = null;
  let redLight = null;
  let blueLight = null;
  if (police) {
    lightBar = box(1.2, 0.12, 0.35, trimMat, [0, 1.52, 0.1]);
    group.add(lightBar);
    redLight = box(0.48, 0.12, 0.3, new THREE.MeshBasicMaterial({ color: 0xff4433, toneMapped: false }), [-0.3, 1.59, 0.1]);
    blueLight = box(0.48, 0.12, 0.3, new THREE.MeshBasicMaterial({ color: 0x3f8cff, toneMapped: false }), [0.3, 1.59, 0.1]);
    group.add(redLight, blueLight);
    const rg = glowSprite(0xff4433, 3.8, 0.55);
    rg.position.set(-0.3, 1.66, 0.1);
    group.add(rg);
    const bg = glowSprite(0x3f8cff, 3.8, 0.55);
    bg.position.set(0.3, 1.66, 0.1);
    group.add(bg);
    group.userData.redGlow = rg;
    group.userData.blueGlow = bg;
    group.userData.redLight = redLight;
    group.userData.blueLight = blueLight;
  }

  group.userData.lightMat = lightMat;
  group.userData.tailMat = tailMat;
  group.userData.wheels = group.children.filter((c) => c.geometry?.type === "CylinderGeometry" && c.geometry.parameters.height === 0.24);
  setShadows(group, true, true);
  return group;
}

function makeBike() {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x394246, metalness: 0.6, roughness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x090a0b, roughness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x7d8b8f, metalness: 0.85, roughness: 0.25 });
  const wheels = [];
  [-0.62, 0.62].forEach((z) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 28), tireMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(0, 0.4, z);
    group.add(wheel);
    wheels.push(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.01, 6, 24), metal);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(0, 0.4, z);
    group.add(rim);
    for (let i = 0; i < 4; i++) {
      const spoke = tubeBetween([0, 0.4, z], [Math.cos(i * Math.PI / 2) * 0.28, 0.4 + Math.sin(i * Math.PI / 2) * 0.28, z], 0.005, metal, 4);
      group.add(spoke);
    }
  });
  group.add(tubeBetween([0, 0.4, -0.62], [0, 0.78, -0.08], 0.025, frameMat));
  group.add(tubeBetween([0, 0.78, -0.08], [0, 0.42, 0.1], 0.025, frameMat));
  group.add(tubeBetween([0, 0.42, 0.1], [0, 0.4, 0.62], 0.025, frameMat));
  group.add(tubeBetween([0, 0.78, -0.08], [0, 0.4, 0.62], 0.025, frameMat));
  group.add(tubeBetween([0, 0.4, -0.62], [0, 0.95, -0.58], 0.02, frameMat));
  group.add(tubeBetween([0, 0.95, -0.58], [0, 0.78, -0.08], 0.02, frameMat));
  group.add(box(0.28, 0.04, 0.42, new THREE.MeshStandardMaterial({ color: 0x161b1d, roughness: 0.8 }), [0, 0.8, 0.28]));
  group.add(tubeBetween([-0.22, 0.98, -0.58], [0.22, 0.98, -0.58], 0.012, metal, 6));
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshBasicMaterial({ color: 0xdff5ff, toneMapped: false }));
  headlight.position.set(0, 0.82, -0.7);
  group.add(headlight);
  const glow = glowSprite(0x9bdff3, 0.5, 0.4);
  glow.position.set(0, 0.5, -0.7);
  group.add(glow);
  group.userData.wheels = wheels;
  setShadows(group, true, true);
  return group;
}

export function createFinale(world) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x15201f, 0.0052);
  scene.add(skyDome({
    top: "#0a1826",
    horizon: "#cf9a70",
    bottom: "#050809",
    radius: 620,
    horizonPower: 0.34,
  }));

  scene.add(new THREE.AmbientLight(0x4b5a5e, 0.95));
  const hemi = new THREE.HemisphereLight(0x5b7b89, 0x2b241c, 0.8);
  scene.add(hemi);
  const dawn = new THREE.DirectionalLight(0xe0b58c, 0.95);
  dawn.position.set(-30, 26, -40);
  scene.add(dawn);
  const cityLight = new THREE.DirectionalLight(0x83b4c8, 0.7);
  cityLight.position.set(30, 30, 20);
  scene.add(cityLight);

  const rng = makeRng(606);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(760, 760),
    new THREE.MeshStandardMaterial({ color: 0x090c0d, roughness: 0.9, metalness: 0.1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  scene.add(ground);

  // ---------------- STREET ----------------
  const street = new THREE.Group();
  scene.add(street);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 170),
    new THREE.MeshStandardMaterial({ color: 0x0e1112, roughness: 0.38, metalness: 0.35 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, -55);
  street.add(road);

  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x252725, roughness: 0.85 });
  street.add(box(5, 0.12, 170, sidewalkMat, [-11.5, 0.0, -55]));
  street.add(box(5, 0.12, 170, sidewalkMat, [11.5, 0.0, -55]));
  street.add(box(0.24, 0.13, 170, new THREE.MeshStandardMaterial({ color: 0x454741, roughness: 0.8 }), [-9, 0.01, -55]));
  street.add(box(0.24, 0.13, 170, new THREE.MeshStandardMaterial({ color: 0x454741, roughness: 0.8 }), [9, 0.01, -55]));

  const laneMat = new THREE.MeshBasicMaterial({ color: 0xa8c6c6, transparent: true, opacity: 0.28, toneMapped: false });
  for (let z = -132; z < 28; z += 10) {
    street.add(box(0.16, 0.01, 4.8, laneMat, [0, 0.03, z]));
  }

  const facadeMats = makeFacadeMaterials();
  for (let i = 0; i < 30; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (24 + rng() * 24);
    const z = -120 + rng() * 150;
    const w = 10 + rng() * 14;
    const d = 10 + rng() * 16;
    const h = 16 + rng() * 52;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMats[i % facadeMats.length]);
    b.position.set(x, h / 2, z);
    street.add(b);
  }

  for (let i = 0; i < 7; i++) {
    const z = 12 - i * 24;
    [-10.8, 10.8].forEach((x) => {
      const pole = cylinder(0.05, 0.07, 4.6, new THREE.MeshStandardMaterial({ color: 0x252b2e, metalness: 0.7, roughness: 0.35 }), [x, 2.3, z], 8);
      street.add(pole);
      const arm = box(1.4, 0.07, 0.07, new THREE.MeshStandardMaterial({ color: 0x252b2e, metalness: 0.7, roughness: 0.35 }), [x - Math.sign(x) * 0.65, 4.55, z]);
      street.add(arm);
      const lamp = box(0.28, 0.04, 0.14, new THREE.MeshBasicMaterial({ color: 0xccebf0, toneMapped: false }), [x - Math.sign(x) * 1.25, 4.52, z]);
      street.add(lamp);
      const glow = glowSprite(0xa9e2ef, 2.4, 0.18);
      glow.position.set(x - Math.sign(x) * 1.25, 4.45, z);
      street.add(glow);
    });
  }

  const entrance = new THREE.Group();
  entrance.position.set(-14.5, 0, 9);
  street.add(entrance);
  entrance.add(box(9, 7, 8, new THREE.MeshStandardMaterial({ color: 0x141a1d, roughness: 0.85 }), [0, 3.5, -4]));
  entrance.add(box(8, 6, 0.4, new THREE.MeshStandardMaterial({ color: 0x191f22, roughness: 0.7 }), [0, 3, 0]));
  entrance.add(box(1.3, 2.4, 0.14, new THREE.MeshStandardMaterial({ color: 0x0a0d0f, metalness: 0.5, roughness: 0.3 }), [0, 1.2, 0.23]));
  entrance.add(box(0.02, 2.4, 0.02, new THREE.MeshBasicMaterial({ color: 0x7bd8ff, toneMapped: false }), [-0.65, 1.2, 0.31]));
  entrance.add(box(0.02, 2.4, 0.02, new THREE.MeshBasicMaterial({ color: 0x7bd8ff, toneMapped: false }), [0.65, 1.2, 0.31]));
  addGlow(entrance, [0, 2.1, 0.5], 0x7bd8ff, 1.6, 0.18);
  addGlow(entrance, [0, 3.1, 0.5], 0xffd2a0, 1.1, 0.28);

  const character = new Character();
  character.root.position.set(0, 0, 5.8);
  character.root.rotation.y = Math.PI;
  character.showBag(true);
  character.root.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  street.add(character.root);

  const car = makeCar();
  car.position.set(4.5, 0, 1.6);
  car.rotation.y = 0;
  street.add(car);

  const bike = makeBike();
  bike.position.set(-3.8, 0, 1.8);
  bike.rotation.y = 0;
  street.add(bike);
  const bikeGlow = glowSprite(0x7bd8ff, 0.9, 0.24);
  bikeGlow.position.set(-3.8, 0.5, 1.8);
  street.add(bikeGlow);
  // A small key light rides with the bike so Colette's model never falls
  // into silhouette when the camera swings around during the chase.
  const bikeKey = new THREE.PointLight(0xd6eef8, 22, 11, 2);
  bikeKey.position.set(0.4, 2.4, 2.0);
  bike.add(bikeKey);
  const bikeWarm = new THREE.PointLight(0xffd3a3, 12, 8, 2);
  bikeWarm.position.set(-1.1, 1.8, -1.6);
  bike.add(bikeWarm);

  const police = makeCar({ police: true });
  police.position.set(0, 0, 26);
  police.rotation.y = 0;
  police.visible = false;
  const policeRed = new THREE.PointLight(0xff4433, 0, 30, 2);
  policeRed.position.set(-0.35, 1.8, 0.1);
  police.add(policeRed);
  const policeBlue = new THREE.PointLight(0x3f8cff, 0, 30, 2);
  policeBlue.position.set(0.35, 1.8, 0.1);
  police.add(policeBlue);
  police.userData.redPoint = policeRed;
  police.userData.bluePoint = policeBlue;
  street.add(police);

  // ---------------- HORIZON ----------------
  const horizon = new THREE.Group();
  horizon.position.x = 300;
  scene.add(horizon);

  const horizonRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 430),
    new THREE.MeshStandardMaterial({ color: 0x0d1011, roughness: 0.42, metalness: 0.25 })
  );
  horizonRoad.rotation.x = -Math.PI / 2;
  horizonRoad.position.set(0, 0.01, -100);
  horizon.add(horizonRoad);

  const horizonGround = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 500),
    new THREE.MeshStandardMaterial({ color: 0x141713, roughness: 1 })
  );
  horizonGround.rotation.x = -Math.PI / 2;
  horizonGround.position.set(0, -0.1, -80);
  horizon.add(horizonGround);

  for (let z = -300; z < 80; z += 12) {
    horizon.add(box(0.2, 0.01, 5, laneMat, [0, 0.03, z]));
    horizon.add(box(0.2, 0.01, 5, laneMat, [10, 0.03, z]));
    horizon.add(box(0.2, 0.01, 5, laneMat, [-10, 0.03, z]));
  }

  // Hills and sparse trees ahead
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x171d18, roughness: 1, flatShading: true });
  for (let i = 0; i < 12; i++) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), hillMat);
    hill.scale.set(24 + rng() * 20, 5 + rng() * 6, 16 + rng() * 20);
    hill.position.set(-90 + i * 16, -3, -190 - (i % 3) * 30);
    horizon.add(hill);
  }
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x111611, roughness: 1, flatShading: true });
  for (let i = 0; i < 30; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tree = new THREE.Group();
    const trunk = cylinder(0.08, 0.14, 2.6, treeMat, [0, 1.3, 0], 5);
    tree.add(trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.3 + rng(), 4 + rng() * 2, 5), treeMat);
    crown.position.y = 3.8;
    tree.add(crown);
    tree.position.set(side * (16 + rng() * 45), 0, -30 - rng() * 180);
    horizon.add(tree);
  }

  const horizonSun = glowSprite(0xfff4dc, 58, 0.9);
  horizonSun.position.set(38, 17, -128);
  horizonSun.material.fog = false;
  horizonSun.material.depthTest = false;
  horizonSun.renderOrder = 999;
  horizon.add(horizonSun);
  const horizonHalo = glowSprite(0xffd2a0, 170, 0.3);
  horizonHalo.position.copy(horizonSun.position);
  horizonHalo.material.fog = false;
  horizonHalo.material.depthTest = false;
  horizonHalo.renderOrder = 999;
  horizon.add(horizonHalo);
  const horizonLight = new THREE.DirectionalLight(0xffc795, 1.6);
  horizonLight.position.set(60, 30, -150);
  horizon.add(horizonLight);

  const horizonCar = makeCar();
  horizonCar.position.set(0, 0, 34);
  horizonCar.rotation.y = 0;
  horizon.add(horizonCar);
  const horizonCarGlow = glowSprite(0x9be7ff, 3.4, 0.18);
  horizonCarGlow.position.set(0, 0.8, 32.1);
  horizon.add(horizonCarGlow);

  // City behind the departure point
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const b = new THREE.Mesh(new THREE.BoxGeometry(10 + rng() * 10, 18 + rng() * 40, 10 + rng() * 12), facadeMats[i % facadeMats.length]);
    b.position.set(side * (24 + rng() * 40), b.geometry.parameters.height / 2, 30 + rng() * 30);
    horizon.add(b);
  }

  const shots = {
    street: { pos: [6.4, 2.3, 10.2], target: [-0.8, 1.05, 0.6], fov: 46 },
    vehicles: { pos: [-7.2, 2.8, 8.0], target: [1.6, 0.9, 0.8], fov: 54 },
    bike: { pos: [5.6, 2.1, 7.4], target: [-3.2, 1.0, 1.5], fov: 44 },
    horizon: { pos: [306, 2.6, 50], target: [300, 1.0, 10], fov: 46 },
    horizonChase: { pos: [307, 2.8, 40], target: [300, 1.2, 5], fov: 47 },
  };

  let chaseActive = false;
  let chaseCamera = false;
  let chaseTime = 0;

  const env = {
    scene,
    character,
    car,
    bike,
    police,
    horizonCar,
    shots,
    defaultPos: new THREE.Vector3(...shots.street.pos),
    defaultTarget: new THREE.Vector3(...shots.street.target),
    drift: 0.03,
    resetStreet() {
      if (character.root.parent !== street) street.add(character.root);
      character.root.visible = true;
      character.setRiding(false);
      character.showBag(true);
      character.setPosition(0, 5.8, Math.PI);
      character.setPose("stand");
      car.visible = true;
      bike.visible = true;
      police.visible = false;
      chaseActive = false;
      chaseCamera = false;
      horizonCar.visible = true;
      car.position.set(4.5, 0, 1.6);
      bike.position.set(-3.8, 0, 1.8);
      bike.rotation.z = 0;
      bike.rotation.x = 0;
      police.position.set(0, 0, 26);
      police.rotation.y = 0;
      police.userData.redPoint.intensity = 0;
      police.userData.bluePoint.intensity = 0;
    },
    hideStandingCharacter() {
      character.root.visible = false;
    },
    async enterCar() {
      character.setPose("stand");
      await character.walkTo(3.2, 1.8, { speed: 1.2 });
      character.root.visible = false;
      car.visible = false;
      bike.visible = false;
    },
    async enterBike() {
      await character.walkTo(-2.9, 2.1, { speed: 1.2 });
      character.showBag(true);
      character.setPose("ride", "determined");
      character.setRiding(true);
      bike.add(character.root);
      character.root.position.set(0, 0.2, 0.12);
      character.root.rotation.set(0, Math.PI, 0);
      character.baseY = 0.2;
      character.root.visible = true;
      bike.visible = true;
    },
    async startBikeChase() {
      chaseActive = true;
      chaseCamera = true;
      chaseTime = 0;
      police.visible = true;
      bike.position.set(-3.4, 0, 0);
      bike.rotation.z = 0.1;
      police.position.set(-1.6, 0, 45);
      police.rotation.y = 0;
      world.basePos.set(2.8, 2.8, 10);
      world.baseTarget.set(-3.2, 1.0, -8);
      await tween({
        duration: 5400,
        ease: easeInOutCubic,
        onUpdate: (t) => {
          bike.position.z = 0 - t * 25;
          bike.position.x = -3.4 + Math.sin(t * 18) * 0.09;
          bike.rotation.z = 0.08 + Math.sin(t * 22) * 0.035;
          police.position.z = 45 - t * 79;
          police.position.x = -1.6 - t * 1.9;
        },
      });
      chaseActive = false;
      // The bike has been stopped by the police: kill the pedal cycle so her
      // legs do not keep turning while the roadblock holds her.
      character.setRiding(false);
      character.setExpression("scared");
      const fromRot = police.rotation.y;
      await tween({
        duration: 620,
        ease: easeOutCubic,
        onUpdate: (t) => {
          police.rotation.y = fromRot + t * (Math.PI / 2 - fromRot);
          police.position.z = -34 - t * 1.4;
        },
      });
      await wait(950);
    },
    async startCarDrive() {
      horizonCar.position.z = 34;
      horizonCar.visible = true;
      await tween({
        duration: 5200,
        ease: easeInOutCubic,
        onUpdate: (t) => {
          horizonCar.position.z = 34 - t * 138;
          horizonCarGlow.position.z = horizonCar.position.z - 1.9;
        },
      });
    },
    update(dt, time) {
      character.update(dt, time);
      if (chaseCamera) {
        // Three-quarter side chase: keep the bike readable while the police
        // car pulls up and passes instead of filling the whole frame.
        world.basePos.set(bike.position.x + 7.2, 3.4, bike.position.z + 5.2);
        world.baseTarget.set(bike.position.x - 0.9, 1.0, bike.position.z - 3.6);
      }
      if (chaseActive) {
        chaseTime += dt;
        bike.rotation.z = Math.sin(chaseTime * 7) * 0.05;
        const wheels = bike.userData.wheels || [];
        wheels.forEach((w) => { w.rotation.x += dt * 11; });
      }
      if (police.visible) {
        const redOn = Math.floor(time * 5) % 2 === 0;
        // Both lamps stay coloured; their glow pulses out of phase so the
        // red/blue alternation is unmistakable even at a distance.
        police.userData.redLight.material.color.set(0xff4433);
        police.userData.blueLight.material.color.set(0x3f8cff);
        police.userData.redGlow.material.opacity = redOn ? 0.82 : 0.2;
        police.userData.blueGlow.material.opacity = redOn ? 0.2 : 0.82;
        police.userData.redPoint.intensity = redOn ? 28 : 7;
        police.userData.bluePoint.intensity = redOn ? 7 : 28;
      }
      const streetGlow = bikeGlow.material;
      streetGlow.opacity = 0.24 + Math.sin(time * 2) * 0.04;
      horizonSun.material.opacity = 0.85 + Math.sin(time * 0.4) * 0.05;
      horizonHalo.material.opacity = 0.28 + Math.sin(time * 0.4) * 0.03;
    },
    resize() {},
  };

  env.resetStreet();
  return env;
}
