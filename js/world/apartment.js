import * as THREE from "three";
import {
  canvasTexture,
  skyDome,
  makeFacadeMaterials,
  makeRng,
  glowSprite,
  addGlow,
  labelMesh,
  makeNoiseParticles,
  setShadows,
  box,
  cylinder,
} from "./helpers.js";
import { Character } from "./character.js";
import { tween, wait, easeOutCubic, easeInOutCubic, damp } from "../core/tween.js";

function floorTexture() {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#332a22";
    ctx.fillRect(0, 0, w, h);
    const plankH = 85;
    for (let y = 0; y < h; y += plankH) {
      const shade = 0.9 + Math.random() * 0.2;
      ctx.fillStyle = `rgba(${Math.round(56 * shade)}, ${Math.round(45 * shade)}, ${Math.round(36 * shade)}, 1)`;
      ctx.fillRect(0, y + 2, w, plankH - 3);
      ctx.strokeStyle = "rgba(15,11,8,0.32)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      for (let i = 0; i < 26; i++) {
        ctx.strokeStyle = `rgba(20,15,11,${0.04 + Math.random() * 0.06})`;
        ctx.lineWidth = 1;
        const yy = y + Math.random() * plankH;
        ctx.beginPath();
        ctx.moveTo(Math.random() * w, yy);
        ctx.bezierCurveTo(w * 0.3, yy + 2, w * 0.6, yy - 2, w, yy);
        ctx.stroke();
      }
      const seam = Math.random() * w;
      ctx.strokeStyle = "rgba(14,10,7,0.4)";
      ctx.beginPath();
      ctx.moveTo(seam, y);
      ctx.lineTo(seam, y + plankH);
      ctx.stroke();
    }
  }, { repeat: [2, 2] });
}

function wallTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#6d6a61";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = `rgba(${Math.random() < 0.5 ? 30 : 220}, ${Math.random() < 0.5 ? 30 : 215}, ${Math.random() < 0.5 ? 28 : 200}, ${Math.random() * 0.035})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4);
    }
  }, { repeat: [4, 2] });
}

function screenTexture() {
  return canvasTexture(1024, 680, (ctx, w, h) => {
    ctx.fillStyle = "#071116";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(66, 137, 158, 0.12)";
    ctx.fillRect(0, 0, w, 58);
    ctx.font = "22px monospace";
    ctx.fillStyle = "rgba(151, 222, 241, 0.7)";
    ctx.fillText("ATROS ACCESS: ENABLED", 34, 38);
    ctx.font = "16px monospace";
    ctx.fillStyle = "rgba(180, 205, 210, 0.35)";
    ctx.fillText("09:00  /  SNIPPET DRAFT 01", 34, 104);
    ctx.strokeStyle = "rgba(130, 200, 220, 0.1)";
    for (let y = 150; y < h - 60; y += 32) {
      ctx.beginPath();
      ctx.moveTo(34, y);
      ctx.lineTo(w - 180 - Math.random() * 240, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(123,216,255,0.35)";
    ctx.strokeRect(w - 208, h - 120, 140, 44);
    ctx.fillStyle = "rgba(123,216,255,0.55)";
    ctx.font = "17px monospace";
    ctx.fillText("UPLOAD", w - 172, h - 92);
  });
}

export function createApartment(audio = null) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x080b0d, 0.009);
  scene.add(skyDome({
    top: "#08111a",
    horizon: "#44565e",
    bottom: "#05080a",
    radius: 220,
    horizonPower: 0.55,
  }));

  const ambient = new THREE.AmbientLight(0x858175, 3.6);
  scene.add(ambient);
  const hemi = new THREE.HemisphereLight(0xa9bcc6, 0x544b3e, 2.6);
  scene.add(hemi);

  const windowLight = new THREE.DirectionalLight(0xc4e2ee, 3.0);
  windowLight.position.set(2.4, 4.8, -8);
  windowLight.target.position.set(0.4, 0.9, 1.4);
  windowLight.castShadow = true;
  windowLight.shadow.mapSize.set(1024, 1024);
  windowLight.shadow.camera.left = -5.5;
  windowLight.shadow.camera.right = 5.5;
  windowLight.shadow.camera.top = 5.5;
  windowLight.shadow.camera.bottom = -5.5;
  windowLight.shadow.camera.near = 0.5;
  windowLight.shadow.camera.far = 30;
  windowLight.shadow.bias = -0.0004;
  scene.add(windowLight, windowLight.target);

  const ceilingLight = new THREE.PointLight(0xffd7b0, 64, 12, 2);
  ceilingLight.position.set(0, 3.0, 0.4);
  scene.add(ceilingLight);

  const monitorLight = new THREE.PointLight(0x6fc4df, 8.5, 5.2, 2);
  monitorLight.position.set(4.0, 1.32, -0.7);
  scene.add(monitorLight);

  const lampLight = new THREE.PointLight(0xffc58f, 6.5, 5, 2);
  lampLight.position.set(3.85, 1.35, -1.55);
  scene.add(lampLight);

  const room = new THREE.Group();
  scene.add(room);

  const matWall = new THREE.MeshStandardMaterial({
    color: 0xa09a8e,
    map: wallTexture(),
    roughness: 0.95,
    metalness: 0,
  });
  const matCeiling = new THREE.MeshStandardMaterial({ color: 0x4b4a44, roughness: 0.92 });
  const matFloor = new THREE.MeshStandardMaterial({
    color: 0x8b7662,
    map: floorTexture(),
    roughness: 0.66,
    metalness: 0.02,
  });
  const matBaseboard = new THREE.MeshStandardMaterial({ color: 0x24231f, roughness: 0.8 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x22252a, metalness: 0.55, roughness: 0.4 });
  const matBlack = new THREE.MeshStandardMaterial({ color: 0x121417, metalness: 0.4, roughness: 0.45 });
  const matWood = new THREE.MeshStandardMaterial({ color: 0x4a3b2e, roughness: 0.74 });
  const matLightWood = new THREE.MeshStandardMaterial({ color: 0x8a7a64, roughness: 0.8 });
  const matFabric = new THREE.MeshStandardMaterial({ color: 0x8a8e86, roughness: 0.98 });
  const matWhite = new THREE.MeshStandardMaterial({ color: 0xd9d4c7, roughness: 0.9 });
  const matGlass = new THREE.MeshBasicMaterial({
    color: 0x9bc8d7,
    transparent: true,
    opacity: 0.07,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const matWarmEmissive = new THREE.MeshBasicMaterial({ color: 0xffdfb8, toneMapped: false });
  const matCoolEmissive = new THREE.MeshBasicMaterial({ color: 0x9bdff3, toneMapped: false });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 7.5), matFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  room.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(9, 7.5), matCeiling);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 3.2;
  room.add(ceiling);

  // Back wall with a window cut-out
  const wallT = 0.16;
  // left of window
  room.add(box(5.0, 3.2, wallT, matWall, [-2.0, 1.6, -3.75]));
  // right of window
  room.add(box(1.0, 3.2, wallT, matWall, [4.0, 1.6, -3.75]));
  // below window
  room.add(box(3.0, 0.9, wallT, matWall, [2.0, 0.45, -3.75]));
  // above window
  room.add(box(3.0, 0.5, wallT, matWall, [2.0, 2.95, -3.75]));
  // side walls
  room.add(box(wallT, 3.2, 7.5, matWall, [-4.5, 1.6, 0]));
  room.add(box(wallT, 3.2, 7.5, matWall, [4.5, 1.6, 0]));
  // front wall
  room.add(box(9, 3.2, wallT, matWall, [0, 1.6, 3.75]));
  // baseboards
  [[-2.0, -3.66, 5.0], [4.0, -3.66, 1.0], [-4.41, 0, 7.5, true], [4.41, 0, 7.5, true], [0, 3.66, 9]].forEach((b) => {
    if (b[3]) {
      const m = box(0.05, 0.12, b[2], matBaseboard, [b[0], 0.06, b[1]]);
      room.add(m);
    } else {
      room.add(box(b[2], 0.12, 0.05, matBaseboard, [b[0], 0.06, b[1]]));
    }
  });

  // Window frame and glass
  room.add(box(3.2, 0.08, 0.2, matDark, [2.0, 2.72, -3.7]));
  room.add(box(3.2, 0.08, 0.2, matDark, [2.0, 0.86, -3.7]));
  room.add(box(0.08, 1.9, 0.2, matDark, [0.46, 1.79, -3.7]));
  room.add(box(0.08, 1.9, 0.2, matDark, [3.54, 1.79, -3.7]));
  room.add(box(0.06, 1.86, 0.14, matDark, [2.0, 1.79, -3.7]));
  room.add(box(3.0, 0.06, 0.14, matDark, [2.0, 1.8, -3.7]));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 1.85), matGlass);
  glass.position.set(2.0, 1.79, -3.79);
  room.add(glass);
  room.add(box(3.4, 0.1, 0.42, matLightWood, [2.0, 0.86, -3.52]));

  // Window view: city outside
  const outside = new THREE.Group();
  const facadeMats = makeFacadeMaterials();
  const rng = makeRng(303);
  const outsideFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ color: 0x05080a, roughness: 0.5, metalness: 0.4 })
  );
  outsideFloor.rotation.x = -Math.PI / 2;
  outsideFloor.position.set(0, -24, -50);
  outside.add(outsideFloor);
  for (let i = 0; i < 26; i++) {
    const x = -45 + rng() * 100;
    const z = -24 - rng() * 60;
    const w = 5 + rng() * 12;
    const d = 5 + rng() * 12;
    const h = 12 + rng() * 46;
    const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMats[i % facadeMats.length]);
    building.position.set(x, h / 2 - 24, z);
    outside.add(building);
  }
  addGlow(outside, [15, 7, -64], 0xffd4a3, 34, 0.16);
  const outsideDust = makeNoiseParticles(90, {
    size: 0.28,
    color: 0x8fbac8,
    opacity: 0.3,
    spread: [60, 20, 50],
    position: [8, 2, -40],
  });
  outside.add(outsideDust);
  scene.add(outside);

  // Ceiling light strips
  [
    [-2.1, 0.6, 1.85],
    [1.7, -0.35, 1.5],
  ].forEach(([x, z, len]) => {
    room.add(box(len, 0.035, 0.16, matWarmEmissive, [x, 3.14, z]));
    const glow = glowSprite(0xffd9ad, 2.2, 0.13);
    glow.position.set(x, 3.08, z);
    glow.scale.set(2.8, 1.2, 1);
    room.add(glow);
  });

  // Clock — redrawn whenever the story advances the time.
  const clockCanvas = document.createElement("canvas");
  clockCanvas.width = 512;
  clockCanvas.height = 220;
  const clockCtx = clockCanvas.getContext("2d");
  const drawClock = (text) => {
    const w = clockCanvas.width;
    const h = clockCanvas.height;
    clockCtx.fillStyle = "#0b0f12";
    clockCtx.fillRect(0, 0, w, h);
    clockCtx.strokeStyle = "rgba(123,216,255,0.3)";
    clockCtx.lineWidth = 2;
    clockCtx.strokeRect(3, 3, w - 6, h - 6);
    clockCtx.fillStyle = "#dceef1";
    clockCtx.font = "300 88px 'Space Grotesk', sans-serif";
    clockCtx.textAlign = "center";
    clockCtx.textBaseline = "middle";
    clockCtx.fillText(text, w / 2, h / 2 - 3);
    clockCtx.fillStyle = "rgba(123,216,255,0.42)";
    clockCtx.font = "18px monospace";
    clockCtx.fillText("ATROS STANDARD TIME", w / 2, h - 30);
  };
  drawClock("06:30");
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.colorSpace = THREE.SRGBColorSpace;
  clockTex.anisotropy = 4;
  const clock = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.36),
    new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false })
  );
  clock.position.set(-0.2, 2.34, -3.655);
  room.add(clock);

  // Wall sensor
  const sensor = new THREE.Mesh(
    new THREE.CircleGeometry(0.06, 24),
    new THREE.MeshBasicMaterial({ color: 0x0a0d10 })
  );
  sensor.position.set(3.95, 2.2, -3.655);
  room.add(sensor);
  const sensorDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.013, 12),
    new THREE.MeshBasicMaterial({ color: 0x7bd8ff, toneMapped: false })
  );
  sensorDot.position.set(3.95, 2.2, -3.648);
  room.add(sensorDot);

  // BED
  const bed = new THREE.Group();
  bed.position.set(-2.7, 0, -2.15);
  room.add(bed);
  bed.add(box(1.86, 0.32, 2.6, matDark, [0, 0.24, 0]));
  bed.add(box(1.9, 1.25, 0.12, matWood, [0, 0.85, -1.26]));
  bed.add(box(1.72, 0.24, 2.4, matWhite, [0, 0.51, 0.02]));
  const pillow = box(1.3, 0.16, 0.48, matWhite, [0, 0.69, -0.58]);
  pillow.rotation.x = -0.04;
  bed.add(pillow);
  const pillow2 = box(1.1, 0.12, 0.38, matFabric, [0.1, 0.77, -0.48]);
  bed.add(pillow2);
  const blanket = box(1.75, 0.07, 1.42, new THREE.MeshStandardMaterial({ color: 0x5d6666, roughness: 1 }), [0, 0.665, 0.38]);
  bed.add(blanket);
  const blanketFold = box(1.77, 0.04, 0.24, new THREE.MeshStandardMaterial({ color: 0x687171, roughness: 1 }), [0, 0.715, -0.28]);
  bed.add(blanketFold);
  // Bedside table
  const sideTable = new THREE.Group();
  sideTable.position.set(-1.0, 0, -2.25);
  room.add(sideTable);
  sideTable.add(box(0.52, 0.05, 0.52, matWood, [0, 0.55, 0]));
  sideTable.add(box(0.06, 0.55, 0.06, matDark, [0, 0.275, 0]));
  const glassCup = cylinder(0.055, 0.05, 0.14, new THREE.MeshStandardMaterial({
    color: 0xbfe4ef,
    transparent: true,
    opacity: 0.35,
    roughness: 0.05,
    metalness: 0.1,
  }), [0.1, 0.64, 0.08], 12);
  sideTable.add(glassCup);

  // DESK
  const desk = new THREE.Group();
  desk.position.set(4.05, 0, -0.8);
  room.add(desk);
  desk.add(box(0.78, 0.075, 1.8, matWood, [0, 0.82, 0]));
  desk.add(box(0.06, 0.8, 0.06, matDark, [-0.31, 0.4, -0.8]));
  desk.add(box(0.06, 0.8, 0.06, matDark, [-0.31, 0.4, 0.8]));
  desk.add(box(0.5, 0.06, 0.46, matDark, [-0.02, 0.66, -0.35]));
  const monitor = new THREE.Group();
  monitor.position.set(-0.02, 1.27, 0);
  desk.add(monitor);
  monitor.add(box(0.07, 0.68, 1.12, matBlack, [0, 0, 0]));
  monitor.add(box(0.02, 0.06, 0.28, matBlack, [0, -0.38, 0]));
  monitor.add(box(0.34, 0.02, 0.2, matDark, [0, -0.42, 0]));
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTexture(),
    toneMapped: false,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.58), screenMat);
  screen.rotation.y = -Math.PI / 2;
  screen.position.set(-0.045, 0.01, 0);
  monitor.add(screen);
  const monitorGlow = glowSprite(0x58b7d2, 2.2, 0.18);
  monitorGlow.position.set(-0.18, 1.3, -0.3);
  desk.add(monitorGlow);
  desk.add(box(0.3, 0.025, 0.68, matBlack, [-0.02, 0.865, 0]));
  desk.add(box(0.12, 0.02, 0.17, matBlack, [-0.02, 0.865, 0.45]));
  desk.add(cylinder(0.045, 0.04, 0.1, matWhite, [0.18, 0.91, -0.55], 12));
  desk.add(box(0.32, 0.015, 0.5, matWhite, [0.1, 0.862, 0.52]));
  const deskLamp = new THREE.Group();
  deskLamp.position.set(0.18, 0.86, 0.7);
  desk.add(deskLamp);
  deskLamp.add(cylinder(0.02, 0.02, 0.5, matBlack, [0, 0.25, 0], 8));
  const arm = box(0.42, 0.025, 0.025, matBlack, [-0.18, 0.5, 0]);
  deskLamp.add(arm);
  const shade = box(0.28, 0.08, 0.18, matBlack, [-0.36, 0.47, 0]);
  deskLamp.add(shade);
  addGlow(deskLamp, [-0.36, 0.45, 0], 0xffc58f, 0.7, 0.18);

  // CHAIR
  const chair = new THREE.Group();
  chair.position.set(3.05, 0, -0.8);
  room.add(chair);
  chair.add(box(0.5, 0.08, 0.5, matFabric, [0, 0.47, 0]));
  const chairBack = box(0.08, 0.62, 0.46, matFabric, [-0.22, 0.82, 0]);
  chairBack.rotation.z = -0.08;
  chair.add(chairBack);
  chair.add(cylinder(0.04, 0.04, 0.48, matDark, [0, 0.24, 0], 8));
  chair.add(cylinder(0.25, 0.28, 0.04, matDark, [0, 0.03, 0], 20));
  chair.add(box(0.34, 0.04, 0.06, matDark, [0, 0.14, 0]));

  // KITCHEN
  const kitchen = new THREE.Group();
  kitchen.position.set(0, 0, 0);
  room.add(kitchen);
  kitchen.add(box(3.0, 0.82, 0.54, matDark, [-2.75, 0.41, 3.44]));
  kitchen.add(box(3.18, 0.055, 0.64, matLightWood, [-2.75, 0.86, 3.42]));
  kitchen.add(box(3.0, 0.6, 0.42, matWall, [-2.75, 2.55, 3.62]));
  for (let i = 0; i < 3; i++) {
    kitchen.add(box(0.035, 0.7, 0.015, matDark, [-3.85 + i * 1.05, 1.48, 3.72]));
  }
  kitchen.add(box(0.54, 0.28, 0.02, new THREE.MeshBasicMaterial({ color: 0x1b313a, toneMapped: false }), [-3.68, 1.13, 3.3]));
  const coffee = new THREE.Group();
  coffee.position.set(-3.68, 1.16, 3.3);
  kitchen.add(coffee);
  coffee.add(box(0.34, 0.46, 0.26, matBlack, [0, 0, 0]));
  coffee.add(box(0.26, 0.2, 0.02, new THREE.MeshBasicMaterial({ color: 0x061014, toneMapped: false }), [0, 0.05, 0.135]));
  coffee.add(box(0.3, 0.04, 0.3, matDark, [0, -0.23, 0.13]));
  coffee.add(cylinder(0.11, 0.09, 0.09, matWhite, [0, -0.18, 0.13], 16));
  kitchen.add(box(0.42, 0.02, 0.5, new THREE.MeshStandardMaterial({ color: 0x8a8f8c, metalness: 0.7, roughness: 0.3 }), [-2.55, 0.895, 3.38]));
  kitchen.add(cylinder(0.02, 0.02, 0.28, matDark, [-2.55, 1.04, 3.52], 8));
  kitchen.add(box(0.12, 0.025, 0.026, matDark, [-2.55, 1.17, 3.48]));
  const plate = cylinder(0.21, 0.22, 0.02, matWhite, [-1.85, 0.91, 3.34], 24);
  kitchen.add(plate);
  const brick = box(0.22, 0.075, 0.15, new THREE.MeshStandardMaterial({ color: 0x6e6b60, roughness: 0.82 }), [-1.85, 0.96, 3.34]);
  brick.visible = false;
  kitchen.add(brick);
  const brickGlow = glowSprite(0xff9b45, 0.8, 0.25);
  brickGlow.position.set(-1.85, 1.0, 3.34);
  brickGlow.visible = false;
  kitchen.add(brickGlow);
  const waterGlass = cylinder(0.05, 0.045, 0.13, new THREE.MeshStandardMaterial({
    color: 0xbfe4ef, transparent: true, opacity: 0.4, roughness: 0.04, metalness: 0.1,
  }), [-1.35, 0.95, 3.36], 12);
  kitchen.add(waterGlass);

  // BOOKSHELF + blank books
  const shelf = new THREE.Group();
  shelf.position.set(-4.3, 0, 1.45);
  room.add(shelf);
  shelf.add(box(0.36, 2.3, 0.06, matWood, [0, 1.15, -1.0]));
  shelf.add(box(0.36, 2.3, 0.06, matWood, [0, 1.15, 1.0]));
  for (let i = 0; i < 5; i++) {
    shelf.add(box(0.36, 0.04, 2.0, matWood, [0, 0.2 + i * 0.48, 0]));
  }
  shelf.add(box(0.36, 0.04, 2.0, matWood, [0, 2.28, 0]));
  const bookColors = [0x8a8377, 0x6f7774, 0x9c9488, 0x5c6564, 0xb0a794, 0x77706a];
  for (let r = 0; r < 4; r++) {
    const y = 0.24 + r * 0.48;
    let z = -0.86;
    for (let b = 0; b < 7; b++) {
      const w = 0.05 + rng() * 0.06;
      const h = 0.22 + rng() * 0.13;
      const cover = new THREE.MeshStandardMaterial({
        color: bookColors[Math.floor(rng() * bookColors.length)],
        roughness: 0.9,
      });
      const spine = box(0.25, h, w, cover, [0.02, y + h / 2, z + w / 2]);
      shelf.add(spine);
      const pages = box(0.2, h * 0.86, w * 0.7, matWhite, [0.03, y + h / 2, z + w / 2]);
      shelf.add(pages);
      z += w + 0.015;
    }
  }
  // A book left open on a small pull-out shelf
  const readingShelf = box(0.5, 0.035, 0.62, matDark, [0.2, 1.12, 0.38]);
  shelf.add(readingShelf);
  const openBook = new THREE.Group();
  openBook.position.set(0.18, 1.145, 0.38);
  shelf.add(openBook);
  const pageMat = new THREE.MeshStandardMaterial({
    color: 0xf4f0e6,
    roughness: 0.9,
    emissive: 0x1a1814,
    emissiveIntensity: 0.18,
    side: THREE.DoubleSide,
  });
  const pageGeo = new THREE.PlaneGeometry(0.235, 0.34);
  const pageL = new THREE.Mesh(pageGeo, pageMat);
  pageL.rotation.set(-Math.PI / 2, 0.06, 0.13);
  pageL.position.set(-0.12, 0, 0);
  openBook.add(pageL);
  const pageR = new THREE.Mesh(pageGeo, pageMat);
  pageR.rotation.set(-Math.PI / 2, -0.06, -0.13);
  pageR.position.set(0.12, 0, 0);
  openBook.add(pageR);
  openBook.add(box(0.5, 0.015, 0.36, new THREE.MeshStandardMaterial({ color: 0x47413a, roughness: 0.8 }), [0, -0.01, 0]));
  const flipPivot = new THREE.Group();
  flipPivot.position.set(0, 0.004, 0);
  flipPivot.visible = false;
  openBook.add(flipPivot);
  const flipPageMat = new THREE.MeshStandardMaterial({
    color: 0xd9d0bb,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const flipPage = new THREE.Mesh(pageGeo, flipPageMat);
  flipPage.rotation.set(-Math.PI / 2, 0, 0);
  flipPage.position.set(0.117, 0, 0);
  flipPage.castShadow = true;
  flipPivot.add(flipPage);
  pageL.receiveShadow = true;
  pageR.receiveShadow = true;
  const bookSpot = new THREE.SpotLight(0xffe6c7, 18, 5, 0.5, 0.8, 1.4);
  bookSpot.position.set(-2.7, 2.7, 2.0);
  bookSpot.target.position.set(-4.1, 1.1, 1.45);
  scene.add(bookSpot, bookSpot.target);

  // DOOR
  room.add(box(1.02, 2.2, 0.08, matDark, [3.2, 1.1, 3.63]));
  room.add(box(0.06, 0.06, 0.1, matLightWood, [2.75, 1.02, 3.56]));
  room.add(box(0.18, 0.3, 0.04, matBlack, [3.8, 1.35, 3.57]));
  const doorDot = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), new THREE.MeshBasicMaterial({ color: 0x7bd8ff, toneMapped: false }));
  doorDot.position.set(3.8, 1.38, 3.54);
  room.add(doorDot);

  // Pack props
  const laptop = new THREE.Group();
  laptop.position.set(3.85, 0.88, -0.3);
  laptop.visible = false;
  const laptopBase = box(0.36, 0.025, 0.26, matDark, [0, 0, 0]);
  const laptopLid = box(0.36, 0.24, 0.018, matDark, [0, 0.12, -0.13]);
  laptopLid.rotation.x = -0.18;
  laptop.add(laptopBase, laptopLid);
  const laptopScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshBasicMaterial({ color: 0x16313a, toneMapped: false }));
  laptopScreen.rotation.x = -0.18;
  laptopScreen.position.set(0, 0.12, -0.12);
  laptop.add(laptopScreen);
  room.add(laptop);
  const notebookGroup = new THREE.Group();
  notebookGroup.position.set(3.8, 0.88, -1.32);
  notebookGroup.visible = false;
  notebookGroup.add(box(0.3, 0.035, 0.4, new THREE.MeshStandardMaterial({ color: 0x4d4840, roughness: 0.8 }), [0, 0, 0]));
  notebookGroup.add(box(0.28, 0.02, 0.38, matWhite, [0, 0.028, 0]));
  const pen = cylinder(0.008, 0.008, 0.2, matBlack, [0.2, 0.05, 0.02], 8);
  pen.rotation.z = Math.PI / 2;
  notebookGroup.add(pen);
  room.add(notebookGroup);

  // Implant prop
  const implant = new THREE.Group();
  const implantChip = box(0.12, 0.025, 0.09, new THREE.MeshStandardMaterial({ color: 0x1b2a30, metalness: 0.8, roughness: 0.25 }), [0, 0, 0]);
  implant.add(implantChip);
  const implantGlow = glowSprite(0x7bd8ff, 0.5, 0.65);
  implantGlow.position.y = 0.02;
  implant.add(implantGlow);
  implant.visible = false;
  scene.add(implant);

  // Character
  const character = new Character();
  character.root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  scene.add(character.root);

  // Ground dust
  const dust = makeNoiseParticles(90, {
    size: 0.018,
    color: 0xd8c7a6,
    opacity: 0.22,
    spread: [7, 2.4, 6],
    position: [0, 1.4, 0],
  });
  scene.add(dust);

  // Outside traffic glints
  const glints = [];
  const glintMat = new THREE.MeshBasicMaterial({ color: 0x9fe6ff, toneMapped: false });
  for (let i = 0; i < 8; i++) {
    const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.06), glintMat);
    glint.position.set(-18 + rng() * 40, 4 + rng() * 12, -25 - rng() * 34);
    scene.add(glint);
    glints.push({ mesh: glint, speed: 1 + rng() * 3, x0: glint.position.x, phase: rng() * 10 });
  }

  setShadows(room, true, true);
  room.traverse((child) => {
    if (child.isMesh) child.castShadow = false;
  });
  bed.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  desk.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  chair.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  character.root.traverse((c) => { if (c.isMesh) c.castShadow = true; });

  const shots = {
    wide: { pos: [3.6, 2.3, 3.25], target: [0, 1.15, -0.45], fov: 45 },
    sleep: { pos: [0.25, 1.75, 0.55], target: [-2.35, 1.02, -2.3], fov: 42 },
    awake: { pos: [-0.1, 1.65, 0.35], target: [-1.75, 1.08, -1.3], fov: 42 },
    kitchen: { pos: [0.6, 1.65, 1.1], target: [-2.55, 1.06, 3.15], fov: 44 },
    desk: { pos: [1.55, 1.7, 0.7], target: [4.02, 1.15, -0.8], fov: 44 },
    screen: { pos: [2.42, 1.36, -0.76], target: [4.03, 1.26, -0.8], fov: 40 },
    bookshelf: { pos: [-1.9, 1.72, 1.6], target: [-4.2, 1.25, 1.45], fov: 43 },
    book: { pos: [-2.55, 1.72, 2.35], target: [-3.92, 1.18, 1.8], fov: 36 },
    window: { pos: [2.3, 1.7, -1.25], target: [2.7, 1.35, -3.8], fov: 44 },
    remove: { pos: [0.35, 1.58, 1.9], target: [-1.8, 1.12, -1.35], fov: 39 },
    door: { pos: [1.55, 1.65, 1.2], target: [3.2, 1.1, 3.68], fov: 45 },
    pack: { pos: [2.35, 1.65, 0.4], target: [3.8, 1.02, -0.7], fov: 43 },
    closeFace: { pos: [-0.85, 1.68, 0.95], target: [-1.8, 1.55, -1.1], fov: 34 },
  };

  const glassHome = {
    parent: waterGlass.parent,
    position: waterGlass.position.clone(),
    quaternion: waterGlass.quaternion.clone(),
  };
  const brickHome = {
    parent: brick.parent,
    position: brick.position.clone(),
    quaternion: brick.quaternion.clone(),
  };

  function worldTargetForHand(object, hand) {
    character.root.updateMatrixWorld(true);
    const target = new THREE.Vector3();
    hand.getWorldPosition(target);
    return object.parent.worldToLocal(target);
  }

  async function moveObjectToHand(object, hand, duration = 260) {
    if (!object || !hand) return;
    const from = object.position.clone();
    const to = worldTargetForHand(object, hand);
    await tween({
      duration,
      ease: easeOutCubic,
      onUpdate: (t) => {
        object.position.lerpVectors(from, to, t);
      },
    });
    hand.attach(object);
    object.position.set(0, -0.055, 0.025);
    object.rotation.set(0.08, 0, 0.12);
  }

  function returnObjectHome(object, home, { visible = false } = {}) {
    if (!object) return;
    home.parent.attach(object);
    object.position.copy(home.position);
    object.quaternion.copy(home.quaternion);
    object.visible = visible;
  }

  const env = {
    scene,
    character,
    shots,
    defaultPos: new THREE.Vector3(...shots.wide.pos),
    defaultTarget: new THREE.Vector3(...shots.wide.target),
    drift: 0.018,
    brick,
    brickGlow,
    blanket,
    laptop,
    notebook: notebookGroup,
    openBook,
    flipPivot,
    monitorGlow,
    implant,
    ceilingLight,
    monitorLight,
    bookSpot,
    setClock(text) {
      drawClock(text);
      clockTex.needsUpdate = true;
    },
    resetMorning() {
      drawClock("06:30");
      clockTex.needsUpdate = true;
      character.showBag(false);
      character.setRiding(false);
      character.lieDown(-2.7, -1.0, 0.75);
      character.root.rotation.z = 0;
      returnObjectHome(brick, brickHome, { visible: false });
      brickGlow.visible = false;
      brick.scale.setScalar(1);
      returnObjectHome(waterGlass, glassHome, { visible: true });
      laptop.visible = false;
      notebookGroup.visible = false;
      implant.visible = false;
      blanket.visible = true;
      blanket.position.set(0, 0.665, 0.38);
      blanket.rotation.set(0, 0, 0);
      ceilingLight.intensity = 48;
      monitorLight.intensity = 7;
      bookSpot.intensity = 22;
      openBook.visible = true;
      glass.visible = true;
      flipPivot.visible = false;
      env.character.setPose("sleep", "closed");
    },
    async wakeUp() {
      audio?.sfx("sheets");
      audio?.sfx("breath", { duration: 5.4, intensity: 0.046 });
      await tween({
        duration: 460,
        ease: easeInOutCubic,
        onUpdate: (t) => {
          character.root.rotation.z = Math.sin(t * Math.PI * 2.5) * 0.035 * (1 - t);
        },
      });
      character.root.rotation.z = 0;
      character.setPose("sit", "tired");
      audio?.sfx("sheets", { duration: 0.8 });

      const fromX = character.root.position.x;
      const fromZ = character.root.position.z;
      const fromRot = character.root.rotation.x;
      const fromY = character.root.position.y;
      // Rise from the mattress without snapping upright: the body pivots
      // through a seated pose while the hips settle onto the edge of the bed.
      await tween({
        duration: 480,
        ease: easeInOutCubic,
        onUpdate: (t) => {
          character.root.rotation.x = fromRot * (1 - t * 0.55);
          character.root.position.x = fromX + (-2.25 - fromX) * t;
          character.root.position.z = fromZ + (-1.18 - fromZ) * t;
          character.root.position.y = fromY + (0.12 - fromY) * t;
          blanket.position.z = 0.38 + Math.sin(t * Math.PI) * 0.08;
          blanket.rotation.z = Math.sin(t * Math.PI) * 0.015;
        },
      });
      character.baseY = 0.12;
      audio?.sfx("gasp");
      await wait(180);
      await tween({
        duration: 920,
        ease: easeInOutCubic,
        onUpdate: (t) => {
          character.root.rotation.x = fromRot * 0.45 * (1 - t);
          character.root.position.x = -2.25 + (-1.62 + 2.25) * t;
          character.root.position.z = -1.18 + (-1.1 + 1.18) * t;
          character.root.position.y = 0.12 + (0 - 0.12) * t;
        },
      });
      character.baseY = 0;
      character.setPose("stand", "tired");
      audio?.sfx("sheets", { duration: 0.7 });
      await tween({
        duration: 520,
        ease: easeOutCubic,
        onUpdate: (t) => {
          character.root.position.x = -1.62 + (0.07 * t);
          character.root.position.z = -1.1 - (0.05 * t);
        },
      });
      character.wakeAt(-1.55, -1.15, 0.27);
      character.setPose("tired", "tired");
      audio?.sfx("footstep");
    },
    async drinkWater() {
      returnObjectHome(waterGlass, glassHome, { visible: true });
      character.playGesture("reachCup", 840);
      await wait(360);
      audio?.sfx("glass");
      await moveObjectToHand(waterGlass, character.handR, 250);
      audio?.sfx("drink");
      await character.playGesture("sip", 1450);
      await wait(80);
      returnObjectHome(waterGlass, glassHome, { visible: false });
      audio?.sfx("glass");
    },
    async shakeHead() {
      await character.playGesture("shake", 1100);
    },
    async eatBrick() {
      returnObjectHome(brick, brickHome, { visible: true });
      brick.scale.setScalar(1);
      character.playGesture("reachPlate", 900);
      await wait(380);
      audio?.sfx("pickup");
      await moveObjectToHand(brick, character.handR, 270);
      audio?.sfx("eat");
      const gesture = character.playGesture("eat", 1750);
      for (let i = 0; i < 4; i++) {
        await wait(190);
        await tween({
          duration: 150,
          ease: easeOutCubic,
          onUpdate: (t) => {
            brick.scale.setScalar(Math.max(0.03, 1 - (i + t) * 0.24));
          },
        });
      }
      brick.visible = false;
      await gesture;
      returnObjectHome(brick, brickHome, { visible: false });
      brick.scale.setScalar(1);
    },
    async flipBookPages(count = 4) {
      for (let i = 0; i < count; i++) {
        audio?.sfx("page");
        flipPivot.visible = true;
        flipPivot.rotation.z = 0;
        await tween({
          duration: 430,
          ease: easeOutCubic,
          onUpdate: (t) => {
            flipPivot.rotation.z = Math.PI * t;
          },
        });
        flipPivot.visible = false;
        await wait(130);
      }
    },
    async zapBrick() {
      brick.visible = true;
      brickGlow.visible = true;
      brick.scale.setScalar(0.01);
      await tween({
        duration: 420,
        ease: easeOutCubic,
        onUpdate: (t) => {
          const s = 0.01 + t * 0.99;
          brick.scale.setScalar(s);
          brickGlow.material.opacity = 0.25 * (1 - t) + 0.05;
        },
      });
      brickGlow.visible = false;
    },
    async showPackOptions() {
      laptop.visible = true;
      notebookGroup.visible = true;
      laptop.scale.setScalar(0.01);
      notebookGroup.scale.setScalar(0.01);
      await tween({
        duration: 380,
        ease: easeOutCubic,
        onUpdate: (t) => {
          laptop.scale.setScalar(0.01 + t * 0.99);
          notebookGroup.scale.setScalar(0.01 + t * 0.99);
        },
      });
    },
    hidePackOptions() {
      laptop.visible = false;
      notebookGroup.visible = false;
    },
    async removeImplant() {
      character.setPose("strain");
      implant.visible = true;
      implant.position.set(-1.6, 1.75, -1.1);
      implant.scale.setScalar(1);
      await tween({
        duration: 900,
        ease: easeOutCubic,
        onUpdate: (t) => {
          implant.position.set(
            -1.6 + t * 4.0,
            1.75 + Math.sin(t * Math.PI) * 0.9,
            -1.1 - t * 2.4
          );
          implant.rotation.x += 0.2;
          implant.rotation.z += 0.3;
        },
      });
      implant.visible = false;
      character.setPose("stand");
      ceilingLight.intensity = 7;
      monitorLight.intensity = 1.6;
      bookSpot.intensity = 8;
    },
    async sitAtDesk() {
      character.setPosition(3.05, -0.82, Math.PI / 2);
      character.setPose("type");
    },
    async standAtDesk() {
      character.setPosition(2.9, -0.55, Math.PI / 2);
      character.setPose("stand");
    },
    update(dt, time) {
      character.update(dt, time);
      dust.rotation.y = time * 0.006;
      monitorGlow.material.opacity = 0.14 + Math.sin(time * 2.4) * 0.03;
      glints.forEach((g, i) => {
        g.mesh.position.x = g.x0 + Math.sin(time * 0.08 * g.speed + g.phase) * 8;
        g.mesh.position.y = 4 + (i % 4) * 3 + Math.sin(time * 0.4 + i) * 0.3;
      });
      sensorDot.material.opacity = 0.5 + Math.sin(time * 2.2) * 0.3;
      if (brick.visible) {
        brick.rotation.y = Math.sin(time * 0.8) * 0.02;
      }
    },
    resize() {},
  };

  env.resetMorning();
  return env;
}
