import * as THREE from "three";
import {
  makeRng,
  skyDome,
  makeFacadeMaterials,
  billboardMesh,
  glowSprite,
  box,
  cylinder,
  makeNoiseParticles,
} from "./helpers.js";

export function createCity() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x081017, 0.0046);
  scene.add(skyDome({
    top: "#05080d",
    horizon: "#1c2a33",
    bottom: "#040608",
    radius: 520,
    horizonPower: 0.48,
  }));

  scene.add(new THREE.AmbientLight(0x3c5261, 1.3));
  const hemi = new THREE.HemisphereLight(0x527586, 0x080c0e, 1.2);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xaed2e2, 1.6);
  moon.position.set(50, 130, 80);
  scene.add(moon);
  const fill = new THREE.DirectionalLight(0x4a7e96, 0.7);
  fill.position.set(-70, 40, -120);
  scene.add(fill);

  const rng = makeRng(407);
  const facades = makeFacadeMaterials();

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(760, 760),
    new THREE.MeshStandardMaterial({ color: 0x05090c, roughness: 0.28, metalness: 0.78 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);

  const boulevard = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 700),
    new THREE.MeshStandardMaterial({ color: 0x070c11, roughness: 0.12, metalness: 0.9 })
  );
  boulevard.rotation.x = -Math.PI / 2;
  boulevard.position.set(0, 0.01, -60);
  scene.add(boulevard);

  const laneMat = new THREE.MeshBasicMaterial({
    color: 0x8bd4e8,
    transparent: true,
    opacity: 0.28,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let z = -360; z < 260; z += 18) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 7), laneMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.025, z);
    scene.add(dash);
  }
  const edgeMat = new THREE.MeshBasicMaterial({
    color: 0x6dc2da,
    transparent: true,
    opacity: 0.16,
    toneMapped: false,
    depthWrite: false,
  });
  [-21.5, 21.5].forEach((x) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 700), edgeMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, 0.03, -60);
    scene.add(strip);
  });

  const city = new THREE.Group();
  scene.add(city);

  const buildingBounds = { minX: 27, maxX: 250, minZ: -290, maxZ: 170 };

  const addBuilding = (x, z, w, d, h, materialIndex) => {
    const mat = facades[materialIndex % facades.length];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, h / 2, z);
    city.add(mesh);

    if (rng() < 0.32) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.25, 0.3, d + 0.25),
        new THREE.MeshBasicMaterial({
          color: 0x74c8df,
          transparent: true,
          opacity: 0.22 + rng() * 0.2,
          toneMapped: false,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      trim.position.set(x, h - 0.3, z);
      city.add(trim);
    }

    if (h > 80 && rng() < 0.55) {
      const spire = cylinder(0.12, 0.32, 8 + rng() * 12, new THREE.MeshStandardMaterial({
        color: 0x1f2c34,
        metalness: 0.7,
        roughness: 0.35,
      }), [x, h + 5, z], 6);
      city.add(spire);
      const light = glowSprite(0xffbb77, 1.2, 0.5);
      light.position.set(x, h + 8, z);
      city.add(light);
    }

    if (rng() < 0.18) {
      const setback = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, h * 0.22, d * 0.55), mat);
      setback.position.set(x, h + h * 0.11, z);
      city.add(setback);
    }
  };

  // Distant skyline
  for (let i = 0; i < 130; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (buildingBounds.minX + rng() * (buildingBounds.maxX - buildingBounds.minX));
    const z = buildingBounds.minZ + rng() * (buildingBounds.maxZ - buildingBounds.minZ);
    const w = 7 + rng() * 18;
    const d = 7 + rng() * 18;
    let h = 18 + rng() * 80;
    if (rng() < 0.22) h += 50 + rng() * 60;
    addBuilding(x, z, w, d, h, Math.floor(rng() * facades.length));
  }

  // A frame of nearer, taller towers along the flight corridor
  [
    [-48, -30, 22, 26, 132],
    [54, -82, 20, 22, 148],
    [-62, 42, 18, 24, 94],
    [46, 88, 24, 20, 116],
    [-38, -150, 26, 24, 170],
    [72, -175, 22, 30, 126],
  ].forEach(([x, z, w, d, h], i) => addBuilding(x, z, w, d, h, i));

  // Street-level glow washes
  const washMat = new THREE.MeshBasicMaterial({
    color: 0x4f9cb4,
    transparent: true,
    opacity: 0.045,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let z = -280; z < 200; z += 24) {
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(70, 12), washMat);
    wash.rotation.x = -Math.PI / 2;
    wash.position.set(0, 0.04, z);
    scene.add(wash);
  }

  // Billboards
  const signs = [
    { text: "THE LOOP", sub: "WATCH. SWIPE. REPEAT.", accent: "#7bd8ff", x: -19.4, y: 36, z: -28, rot: Math.PI / 2, w: 19 },
    { text: "FEEL MORE.", sub: "THINK LESS.", accent: "#ff9b45", x: 19.4, y: 52, z: -78, rot: -Math.PI / 2, w: 18 },
    { text: "90 SECONDS", sub: "IS ALL IT TAKES", accent: "#7bd8ff", x: -19.4, y: 30, z: 38, rot: Math.PI / 2, w: 17 },
    { text: "OPTIMIZE", sub: "EVERY HOUR", accent: "#e8dfc6", x: 19.4, y: 26, z: 56, rot: -Math.PI / 2, w: 16 },
    { text: "THE LOOP", sub: "KNOWS BEST", accent: "#7bd8ff", x: 0, y: 58, z: -268, rot: 0, w: 38 },
    { text: "NO UNFINISHED", sub: "STORIES", accent: "#ff9b45", x: -19.4, y: 64, z: -152, rot: Math.PI / 2, w: 20 },
  ];
  const signMeshes = [];
  signs.forEach((s) => {
    const mesh = billboardMesh({
      title: s.text,
      sub: s.sub,
      accent: s.accent,
      worldWidth: s.w,
      bg: "rgba(5,9,12,0.94)",
    });
    mesh.position.set(s.x, s.y, s.z);
    mesh.rotation.y = s.rot;
    scene.add(mesh);
    signMeshes.push(mesh);
    const glow = glowSprite(s.accent === "#ff9b45" ? 0xff9b45 : 0x7bd8ff, s.w * 0.9, 0.1);
    glow.position.set(s.x, s.y, s.z + (s.rot === Math.PI / 2 ? 0.4 : s.rot === -Math.PI / 2 ? -0.4 : 0.4));
    scene.add(glow);
  });

  // The Loop monolith: the vanishing point of the boulevard
  const landmark = new THREE.Mesh(
    new THREE.BoxGeometry(52, 164, 30),
    facades[2]
  );
  landmark.position.set(0, 82, -356);
  city.add(landmark);

  const bandMat = new THREE.MeshBasicMaterial({
    color: 0x8fe7ff,
    transparent: true,
    opacity: 0.5,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  [36, 92, 128].forEach((y) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(53, 0.26, 31), bandMat);
    band.position.set(0, y, -356);
    city.add(band);
  });

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x9be7ff,
    transparent: true,
    opacity: 0.52,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(31, 0.34, 8, 96), ringMat);
  ring.position.set(0, 66, -340);
  city.add(ring);
  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(41, 0.16, 6, 96),
    ringMat.clone()
  );
  ringOuter.material.opacity = 0.16;
  ringOuter.position.set(0, 66, -340);
  city.add(ringOuter);
  const ringHalo = glowSprite(0x7bd8ff, 94, 0.09);
  ringHalo.position.set(0, 66, -338);
  scene.add(ringHalo);

  // A few accent lights to tint the fog
  const cyanLight = new THREE.PointLight(0x4aa9c6, 24, 140, 2);
  cyanLight.position.set(-20, 34, -30);
  scene.add(cyanLight);
  const warmLight = new THREE.PointLight(0xff9b45, 9, 90, 2);
  warmLight.position.set(22, 40, 55);
  scene.add(warmLight);
  const loopLight = new THREE.PointLight(0x7bd8ff, 50, 260, 2);
  loopLight.position.set(0, 62, -320);
  scene.add(loopLight);

  // Traffic
  const traffic = [];
  const bodyMats = [
    new THREE.MeshStandardMaterial({ color: 0x2a343a, metalness: 0.8, roughness: 0.25 }),
    new THREE.MeshStandardMaterial({ color: 0x151b20, metalness: 0.8, roughness: 0.25 }),
  ];
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xdff8ff, toneMapped: false });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff8b4a, toneMapped: false });
  for (let i = 0; i < 22; i++) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.8), bodyMats[i % 2]);
    group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.62), lightMat);
    head.position.set(1.08, 0.02, 0);
    group.add(head);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.58), tailMat);
    tail.position.set(-1.1, 0.02, 0);
    group.add(tail);
    const halo = glowSprite(0x9ae6ff, 2.8, 0.2);
    halo.position.set(1.2, 0, 0);
    group.add(halo);
    const lane = rng() < 0.5 ? -1 : 1;
    group.position.set(lane * (5 + rng() * 22), 14 + rng() * 62, -260 + rng() * 420);
    group.rotation.y = lane > 0 ? 0 : Math.PI;
    scene.add(group);
    traffic.push({ group, speed: (lane > 0 ? 1 : -1) * (8 + rng() * 28), z: group.position.z });
  }

  const dust = makeNoiseParticles(320, {
    size: 0.36,
    color: 0x89b6c5,
    opacity: 0.22,
    spread: [240, 130, 420],
    position: [0, 50, -60],
  });
  scene.add(dust);

  const defaultPos = new THREE.Vector3(30, 24, 74);
  const defaultTarget = new THREE.Vector3(-15, 36, -46);

  const env = {
    scene,
    defaultPos,
    defaultTarget,
    drift: 0.09,
    titlePos: [4, 17, 58],
    titleTarget: [-4, 32, -70],
    update(dt, time) {
      traffic.forEach((v) => {
        v.group.position.z += v.speed * dt;
        if (v.group.position.z > 190) v.group.position.z = -300;
        if (v.group.position.z < -300) v.group.position.z = 190;
        v.group.position.y += Math.sin(time * 0.7 + v.group.position.z) * dt * 0.02;
      });
      signMeshes.forEach((sign, i) => {
        sign.material.opacity = 0.92 + Math.sin(time * 0.6 + i * 1.4) * 0.06;
      });
      dust.rotation.y = time * 0.004;
    },
    resize() {},
  };

  return env;
}
