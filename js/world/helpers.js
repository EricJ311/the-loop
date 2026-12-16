import * as THREE from "three";

export function makeRng(seed = 1) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTexture(width, height, draw, { srgb = true, repeat = null } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

let glowTexture = null;
export function getGlowTexture() {
  if (glowTexture) return glowTexture;
  glowTexture = canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.22, "rgba(255,255,255,0.68)");
    g.addColorStop(0.55, "rgba(255,255,255,0.16)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  return glowTexture;
}

export function glowSprite(color = 0x8fe7ff, scale = 4, opacity = 0.55) {
  const mat = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

export function addGlow(parent, position, color, scale, opacity = 0.5) {
  const sprite = glowSprite(color, scale, opacity);
  if (Array.isArray(position)) sprite.position.set(...position);
  else sprite.position.copy(position);
  parent.add(sprite);
  return sprite;
}

export function skyDome({
  top = "#070b11",
  horizon = "#25313a",
  bottom = "#06090c",
  radius = 420,
  horizonPower = 0.7,
} = {}) {
  const geo = new THREE.SphereGeometry(radius, 36, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(top) },
      horizonColor: { value: new THREE.Color(horizon) },
      bottomColor: { value: new THREE.Color(bottom) },
      horizonPower: { value: horizonPower },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vWorld = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      uniform float horizonPower;
      varying vec3 vWorld;
      void main() {
        float h = normalize(vWorld).y;
        vec3 col;
        if (h > 0.0) {
          col = mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), horizonPower));
        } else {
          col = mix(horizonColor, bottomColor, clamp(-h * 3.0, 0.0, 1.0));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

export function textTexture(lines, {
  width = 1024,
  height = 512,
  background = "rgba(8,13,17,0.9)",
  border = "rgba(255,255,255,0.1)",
  accent = "#7bd8ff",
  color = "#e8f2f4",
  font = "600 86px 'Space Grotesk', sans-serif",
  subFont = "400 34px 'Space Grotesk', sans-serif",
  align = "left",
  padding = 74,
} = {}) {
  return canvasTexture(width, height, (ctx, w, h) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);

    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding + 92, padding);
    ctx.stroke();
    ctx.globalAlpha = 1;

    let y = padding + 92;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    const x = align === "center" ? w / 2 : padding;
    lines.forEach((line) => {
      if (line.sub) {
        ctx.font = subFont;
        ctx.fillStyle = line.color || "rgba(207,221,225,0.56)";
      } else {
        ctx.font = line.font || font;
        ctx.fillStyle = line.color || color;
      }
      ctx.fillText(line.text ?? line, x, y);
      y += line.gap || (line.sub ? 58 : 110);
    });
  });
}

export function billboardMesh({
  title,
  sub = "",
  accent = "#7bd8ff",
  width = 1024,
  height = 520,
  worldWidth = 16,
  bg = "rgba(7,12,16,0.94)",
  align = "left",
} = {}) {
  const lines = [{ text: title, font: "600 92px 'Space Grotesk', sans-serif" }];
  if (sub) lines.push({ text: sub, sub: true, gap: 70 });
  const tex = textTexture(lines, {
    width,
    height,
    background: bg,
    accent,
    align,
  });
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldWidth, (worldWidth * height) / width), mat);
  return mesh;
}

export function labelMesh(text, {
  color = "#8fe8ff",
  background = "rgba(4,8,12,0.85)",
  border = "rgba(143,232,255,0.5)",
  width = 512,
  height = 160,
  worldWidth = 2.2,
  font = "500 58px 'Space Grotesk', sans-serif",
} = {}) {
  const tex = canvasTexture(width, height, (ctx, w, h) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2 + 2);
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(worldWidth, (worldWidth * height) / width),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide })
  );
  return mesh;
}

export function windowFacadeTextures(seed = 1, repeat = [2, 4]) {
  const rng = makeRng(seed);
  const w = 256;
  const h = 512;
  const cell = { w: 22, h: 26, gapX: 11, gapY: 15 };
  const map = canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = "#0a1015";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#070b0f";
    for (let x = 0; x < w; x += cell.w + cell.gapX) {
      for (let y = 0; y < h; y += cell.h + cell.gapY) {
        ctx.fillRect(x, y, cell.w, cell.h);
      }
    }
    ctx.fillStyle = "rgba(120,150,160,0.06)";
    for (let x = 0; x < w; x += cell.w + cell.gapX) {
      ctx.fillRect(x, 0, 1, h);
    }
  }, { repeat });

  const emissive = canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += cell.w + cell.gapX) {
      for (let y = 0; y < h; y += cell.h + cell.gapY) {
        if (rng() < 0.37) {
          const warm = rng() < 0.22;
          ctx.fillStyle = warm ? `rgba(255,196,138,${0.22 + rng() * 0.5})` : `rgba(126,207,232,${0.16 + rng() * 0.55})`;
          ctx.fillRect(x + 2, y + 3, cell.w - 4, cell.h - 6);
        }
      }
    }
  }, { repeat });

  return { map, emissive };
}

export function makeFacadeMaterials() {
  const variants = [
    { seed: 11, repeat: [1.4, 2.4] },
    { seed: 22, repeat: [1.8, 3.6] },
    { seed: 33, repeat: [2.2, 5.2] },
    { seed: 44, repeat: [1.2, 4.4] },
  ];
  return variants.map(({ seed, repeat }) => {
    const { map, emissive } = windowFacadeTextures(seed, repeat);
    return new THREE.MeshStandardMaterial({
      color: 0x202b33,
      map,
      emissiveMap: emissive,
      emissive: 0xb4e2ef,
      emissiveIntensity: 1.35,
      metalness: 0.55,
      roughness: 0.42,
    });
  });
}

export function makeNoiseParticles(count, { size = 0.045, color = 0x9ac4d2, opacity = 0.5, spread = [10, 5, 10], position = [0, 2.5, 0] } = {}) {
  const rng = makeRng(881);
  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = (rng() - 0.5) * spread[0] + position[0];
    arr[i * 3 + 1] = (rng() - 0.5) * spread[1] + position[1];
    arr[i * 3 + 2] = (rng() - 0.5) * spread[2] + position[2];
  }
  geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
    map: getGlowTexture(),
  });
  return new THREE.Points(geo, mat);
}

export function setShadows(object, cast = true, receive = true) {
  object.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return object;
}

export function box(w, h, d, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  return mesh;
}

export function cylinder(rTop, rBottom, h, material, position = [0, 0, 0], segments = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), material);
  mesh.position.set(...position);
  return mesh;
}
