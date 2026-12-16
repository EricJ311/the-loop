import * as THREE from "three";
import { tween, easeInOutCubic, damp } from "../core/tween.js";

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setClearColor(0x05070a, 1);

    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 900);
    this.camera.position.set(0, 4, 8);

    this.basePos = new THREE.Vector3(0, 4, 8);
    this.baseTarget = new THREE.Vector3(0, 1, 0);
    this.camera.position.copy(this.basePos);
    this.camera.lookAt(this.baseTarget);

    this.factories = new Map();
    this.envs = new Map();
    this.active = null;
    this.activeName = "";
    this.time = 0;
    this.drift = 0.025;
    this.driftSpeed = 0.18;
    this._cameraTween = null;
    this._fovTween = null;

    this._onResize = this._onResize.bind(this);
    window.addEventListener("resize", this._onResize);
    this._onResize();
  }

  register(name, factory) {
    this.factories.set(name, factory);
  }

  _onResize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.active?.resize?.(w, h);
  }

  resize() {
    this._onResize();
  }

  ensure(name) {
    if (this.envs.has(name)) return this.envs.get(name);
    const factory = this.factories.get(name);
    if (!factory) throw new Error(`Unknown environment: ${name}`);
    const env = factory(this);
    this.envs.set(name, env);
    return env;
  }

  async setEnvironment(name, { pos = null, target = null, fov = null, fade = null } = {}) {
    this._cameraTween?.cancel();
    this._fovTween?.cancel();
    const env = this.ensure(name);
    this.active = env;
    this.activeName = name;
    if (fov !== null) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    if (pos) this.basePos.set(...pos);
    else if (env.defaultPos) this.basePos.copy(env.defaultPos);
    if (target) this.baseTarget.set(...target);
    else if (env.defaultTarget) this.baseTarget.copy(env.defaultTarget);
    this.camera.position.copy(this.basePos);
    this.camera.lookAt(this.baseTarget);
    this.drift = env.drift ?? 0.025;
  }

  flyTo({ pos, target, fov = null, duration = 1200, ease = easeInOutCubic } = {}) {
    this._cameraTween?.cancel();
    this._fovTween?.cancel();
    const fromPos = this.basePos.clone();
    const fromTarget = this.baseTarget.clone();
    const toPos = pos ? new THREE.Vector3(...pos) : this.basePos.clone();
    const toTarget = target ? new THREE.Vector3(...target) : this.baseTarget.clone();
    const fromFov = this.camera.fov;
    const toFov = fov ?? fromFov;
    if (duration <= 0) {
      this.basePos.copy(toPos);
      this.baseTarget.copy(toTarget);
      this.camera.fov = toFov;
      this.camera.updateProjectionMatrix();
      return Promise.resolve();
    }
    this._cameraTween = tween({
      duration,
      ease,
      onUpdate: (t) => {
        this.basePos.lerpVectors(fromPos, toPos, t);
        this.baseTarget.lerpVectors(fromTarget, toTarget, t);
      },
    });
    if (fov !== null) {
      this._fovTween = tween({
        duration,
        ease,
        onUpdate: (t) => {
          this.camera.fov = fromFov + (toFov - fromFov) * t;
          this.camera.updateProjectionMatrix();
        },
      });
    }
    return this._cameraTween;
  }

  snapTo({ pos, target, fov = null } = {}) {
    this._cameraTween?.cancel();
    this._fovTween?.cancel();
    if (pos) this.basePos.set(...pos);
    if (target) this.baseTarget.set(...target);
    if (fov !== null) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.copy(this.basePos);
    this.camera.lookAt(this.baseTarget);
  }

  start() {
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.time += dt;
      if (!this.active) {
        this.renderer.render(new THREE.Scene(), this.camera);
        requestAnimationFrame(loop);
        return;
      }
      this.active.update?.(dt, this.time);

      const drift = this.drift;
      const t = this.time;
      const px = Math.sin(t * this.driftSpeed) * drift;
      const py = Math.sin(t * this.driftSpeed * 0.73 + 1.2) * drift * 0.65;
      const pz = Math.cos(t * this.driftSpeed * 0.57 + 0.4) * drift * 0.8;
      this.camera.position.set(this.basePos.x + px, this.basePos.y + py, this.basePos.z + pz);
      this.camera.lookAt(this.baseTarget);
      this.renderer.render(this.active.scene, this.camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
