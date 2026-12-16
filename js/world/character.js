import * as THREE from "three";
import { tween, easeInOutCubic, damp, clamp } from "../core/tween.js";

const POSES = {
  stand: {
    armLX: 0.02, armRX: 0.02, armLZ: -0.08, armRZ: 0.08,
    legLX: 0, legRX: 0, torsoX: 0, torsoZ: 0, headX: 0, headY: 0, offsetY: 0,
  },
  tired: {
    armLX: 0.08, armRX: 0.08, armLZ: -0.13, armRZ: 0.13,
    legLX: 0, legRX: 0, torsoX: 0.11, torsoZ: 0, headX: 0.2, headY: 0, offsetY: -0.025,
  },
  scared: {
    armLX: -0.28, armRX: -0.28, armLZ: -0.42, armRZ: 0.42,
    legLX: 0, legRX: 0, torsoX: 0.09, torsoZ: 0, headX: 0.05, headY: 0, offsetY: -0.035,
  },
  resolve: {
    armLX: -0.06, armRX: -0.06, armLZ: -0.12, armRZ: 0.12,
    legLX: 0, legRX: 0, torsoX: -0.035, torsoZ: 0, headX: -0.05, headY: 0, offsetY: 0,
  },
  sit: {
    armLX: -0.55, armRX: -0.55, armLZ: -0.18, armRZ: 0.18,
    legLX: -1.32, legRX: -1.32, torsoX: 0.04, torsoZ: 0, headX: 0.03, headY: 0, offsetY: -0.33,
  },
  type: {
    armLX: -1.04, armRX: -1.04, armLZ: -0.06, armRZ: 0.06,
    legLX: -1.32, legRX: -1.32, torsoX: 0.11, torsoZ: 0, headX: 0.12, headY: 0.05, offsetY: -0.33,
  },
  reach: {
    armLX: -1.2, armRX: -0.2, armLZ: -0.15, armRZ: 0.12,
    legLX: 0, legRX: 0, torsoX: 0.02, torsoZ: 0, headX: 0.05, headY: 0, offsetY: 0,
  },
  strain: {
    armLX: -0.4, armRX: -0.4, armLZ: -1.25, armRZ: 1.25,
    legLX: 0.05, legRX: 0.05, torsoX: -0.08, torsoZ: 0.08, headX: -0.1, headY: -0.2, offsetY: 0,
  },
  ride: {
    armLX: -1.28, armRX: -1.28, armLZ: -0.18, armRZ: 0.18,
    legLX: -1.22, legRX: -1.02, torsoX: 0.24, torsoZ: 0, headX: -0.14, headY: 0, offsetY: -0.3,
  },
  sleep: {
    armLX: 0.16, armRX: 0.16, armLZ: -0.1, armRZ: 0.1,
    legLX: 0, legRX: 0, torsoX: 0, torsoZ: 0, headX: 0.05, headY: 0, offsetY: 0,
  },
};

const EXPRESSIONS = {
  neutral: { browTilt: 0, browLift: 0, mouthW: 1, mouthH: 1, mouthDrop: 0, eye: 1 },
  tired: { browTilt: 0.1, browLift: 0.004, mouthW: 0.95, mouthH: 0.72, mouthDrop: -0.003, eye: 0.72 },
  worried: { browTilt: 0.2, browLift: 0.005, mouthW: 0.98, mouthH: 0.78, mouthDrop: -0.004, eye: 1 },
  scared: { browTilt: 0.28, browLift: 0.008, mouthW: 0.8, mouthH: 0.5, mouthDrop: -0.007, eye: 1.12 },
  pained: { browTilt: -0.32, browLift: -0.002, mouthW: 1.12, mouthH: 0.42, mouthDrop: -0.005, eye: 0.5 },
  determined: { browTilt: -0.24, browLift: -0.002, mouthW: 0.86, mouthH: 0.82, mouthDrop: 0, eye: 0.9 },
  sad: { browTilt: 0.13, browLift: 0.002, mouthW: 0.9, mouthH: 0.68, mouthDrop: -0.004, eye: 0.85 },
  closed: { browTilt: 0.04, browLift: 0.002, mouthW: 0.95, mouthH: 0.7, mouthDrop: -0.002, eye: 0.06 },
};

export class Character {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = "Colette";

    const skin = new THREE.MeshStandardMaterial({ color: 0xc39d86, roughness: 0.68, flatShading: true });
    const top = new THREE.MeshStandardMaterial({ color: 0xcfcdc4, roughness: 0.86, flatShading: true });
    const trouser = new THREE.MeshStandardMaterial({ color: 0x33383c, roughness: 0.82, flatShading: true });
    const hair = new THREE.MeshStandardMaterial({ color: 0x2a211d, roughness: 0.72, flatShading: true });
    const shoe = new THREE.MeshStandardMaterial({ color: 0x181a1c, roughness: 0.58, flatShading: true });

    this.pelvis = new THREE.Group();
    this.pelvis.position.y = 0.9;
    this.root.add(this.pelvis);

    const hips = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.22), trouser);
    this.pelvis.add(hips);

    this.torso = new THREE.Group();
    this.pelvis.add(this.torso);
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 4, 8), top);
    chest.position.y = 0.26;
    chest.scale.set(1, 1, 0.72);
    this.torso.add(chest);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), top);
    shoulder.position.y = 0.45;
    shoulder.scale.set(1.15, 0.55, 0.75);
    this.torso.add(shoulder);

    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 0.66;
    this.torso.add(this.headGroup);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.12, 8), skin);
    neck.position.y = -0.01;
    this.headGroup.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), skin);
    head.position.y = 0.14;
    head.scale.set(0.92, 1.04, 0.96);
    this.headGroup.add(head);
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.168, 16, 10, 0, Math.PI * 2, 0, 1.9),
      hair
    );
    hairCap.position.y = 0.15;
    hairCap.scale.set(0.98, 1.03, 1.0);
    this.headGroup.add(hairCap);
    const bobBack = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), hair);
    bobBack.position.set(0, 0.12, -0.06);
    bobBack.scale.set(0.9, 1.0, 0.78);
    this.headGroup.add(bobBack);
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.052, 0.08), hair);
    fringe.position.set(0, 0.236, 0.106);
    fringe.rotation.x = -0.16;
    this.headGroup.add(fringe);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x171310 });
    this.eyes = [-0.048, 0.048].map((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 8, 6), eyeMat);
      eye.position.set(x, 0.145, 0.148);
      this.headGroup.add(eye);
      return eye;
    });
    const browMat = new THREE.MeshBasicMaterial({ color: 0x2a211d });
    const browGeo = new THREE.BoxGeometry(0.052, 0.008, 0.006);
    this.browL = new THREE.Mesh(browGeo, browMat);
    this.browL.position.set(-0.048, 0.188, 0.153);
    this.headGroup.add(this.browL);
    this.browR = new THREE.Mesh(browGeo, browMat);
    this.browR.position.set(0.048, 0.188, 0.153);
    this.headGroup.add(this.browR);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 4), skin);
    nose.position.set(0, 0.118, 0.151);
    nose.rotation.x = Math.PI / 2;
    this.headGroup.add(nose);
    this.mouth = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.006, 0.004),
      new THREE.MeshBasicMaterial({ color: 0x80524b })
    );
    this.mouth.position.set(0, 0.094, 0.148);
    this.headGroup.add(this.mouth);

    const makeArm = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.205, 0.44, 0);
      this.torso.add(pivot);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.36, 3, 6), top);
      upper.position.y = -0.25;
      pivot.add(upper);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), skin);
      hand.position.y = -0.53;
      pivot.add(hand);
      if (side < 0) this.handL = hand;
      else this.handR = hand;
      return pivot;
    };
    this.armL = makeArm(-1);
    this.armR = makeArm(1);

    const makeLeg = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.105, 0.88, 0);
      this.root.add(pivot);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.58, 3, 6), trouser);
      leg.position.y = -0.4;
      pivot.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), shoe);
      foot.position.set(0, -0.8, 0.06);
      pivot.add(foot);
      return pivot;
    };
    this.legL = makeLeg(-1);
    this.legR = makeLeg(1);

    this.bag = new THREE.Group();
    const bagMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.34, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x3a3c38, roughness: 0.8 })
    );
    bagMesh.position.set(0, 0.1, 0);
    this.bag.add(bagMesh);
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.012, 4, 12, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x252722, roughness: 0.7 })
    );
    strap.rotation.x = Math.PI / 2;
    strap.position.y = 0.32;
    this.bag.add(strap);
    this.bag.position.set(0, 0.15, -0.2);
    this.torso.add(this.bag);
    this.bag.visible = false;

    this.current = { ...POSES.stand };
    this.target = { ...POSES.stand };
    this.baseY = 0;
    this.walking = false;
    this.walkPhase = 0;
    this.walkAmount = 0;
    this.riding = false;
    this.ridePhase = 0;
    this.root.position.set(0, 0, 0);
    this.idlePhase = Math.random() * 10;
    this.poseName = "stand";
    this.idleAmount = 1;
    this.expressionName = "neutral";
    this.expression = { ...EXPRESSIONS.neutral };
    this.expressionTarget = { ...EXPRESSIONS.neutral };
    this.gesture = null;
    this._gestureResolve = null;
    this.nextBlink = 2.5 + Math.random() * 2.5;
    this.blinkT = 0;
  }

  setPose(name, expression = null) {
    const pose = POSES[name] || POSES.stand;
    this.poseName = POSES[name] ? name : "stand";
    Object.assign(this.target, pose);
    this.walking = false;
    if (expression) this.setExpression(expression);
  }

  setExpression(name) {
    const expression = EXPRESSIONS[name] || EXPRESSIONS.neutral;
    this.expressionName = EXPRESSIONS[name] ? name : "neutral";
    Object.assign(this.expressionTarget, expression);
  }

  playGesture(name, duration = 1100) {
    if (this.gesture) {
      this._gestureResolve?.();
      this._gestureResolve = null;
    }
    this.gesture = { name, elapsed: 0, duration: Math.max(0.1, duration / 1000) };
    return new Promise((resolve) => {
      this._gestureResolve = resolve;
    });
  }

  setPosition(x, z, rotY = 0) {
    this.root.position.x = x;
    this.root.position.z = z;
    this.root.rotation.y = rotY;
  }

  setRotationY(rotY) {
    this.root.rotation.y = rotY;
  }

  lieDown(x, z, y = 0.88) {
    this.walking = false;
    this.root.rotation.x = -Math.PI / 2;
    this.root.rotation.y = 0;
    this.root.rotation.z = 0;
    this.root.position.set(x, y, z);
    this.baseY = y;
    this.setPose("sleep", "closed");
    this.bag.visible = false;
    Object.assign(this.current, this.target);
    Object.assign(this.expression, this.expressionTarget);
  }

  wakeAt(x, z, rotY = 0) {
    this.root.rotation.x = 0;
    this.root.rotation.z = 0;
    this.root.rotation.y = rotY;
    this.root.position.set(x, 0, z);
    this.baseY = 0;
    this.setPose("stand", "tired");
    Object.assign(this.current, this.target);
    Object.assign(this.expression, this.expressionTarget);
    this.pelvis.position.y = 0.9;
  }

  async walkTo(x, z, { speed = 1.15, rotY = null } = {}) {
    const dx = x - this.root.position.x;
    const dz = z - this.root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.01) return;
    const targetY = rotY ?? Math.atan2(dx, dz);
    this.root.rotation.y = targetY;
    this.walking = true;
    this.setPose("stand");
    this.walking = true;
    const fromX = this.root.position.x;
    const fromZ = this.root.position.z;
    const duration = clamp((dist / speed) * 1000, 320, 2600);
    await tween({
      duration,
      ease: easeInOutCubic,
      onUpdate: (t) => {
        this.root.position.x = fromX + (x - fromX) * t;
        this.root.position.z = fromZ + (z - fromZ) * t;
        this.walkPhase += 0.12;
        this.walkAmount = Math.min(1, this.walkAmount + 0.05);
      },
    });
    this.walking = false;
    this.setPose("stand");
    this.root.position.x = x;
    this.root.position.z = z;
  }

  showBag(show = true) {
    this.bag.visible = show;
  }

  setRiding(riding = true) {
    this.riding = Boolean(riding);
    this.walkPhase = 0;
    if (!riding) this.ridePhase = 0;
  }

  update(dt, time) {
    const dampSpeed = 9;
    const keys = Object.keys(POSES.stand);
    keys.forEach((key) => {
      this.current[key] = damp(this.current[key], this.target[key], dampSpeed, dt);
    });

    Object.keys(EXPRESSIONS.neutral).forEach((key) => {
      this.expression[key] = damp(this.expression[key], this.expressionTarget[key], 5.5, dt);
    });

    const idleTarget =
      this.walking ? 0
        : this.poseName === "stand" || this.poseName === "resolve" ? 1
          : this.poseName === "strain" || this.poseName === "sleep" ? 0.16
            : 0.55;
    this.idleAmount = damp(this.idleAmount, idleTarget, 3.2, dt);

    let walkSwing = 0;
    let armSwing = 0;
    if (this.walking) {
      this.walkPhase += dt * 9;
      walkSwing = Math.sin(this.walkPhase) * 0.42 * this.walkAmount;
      armSwing = -Math.sin(this.walkPhase) * 0.3 * this.walkAmount;
    } else {
      this.walkAmount = damp(this.walkAmount, 0, 8, dt);
    }

    // Small, continuous weight shifts and breathing keep her from looking
    // like a mannequin while the player reads or decides.
    const phase = this.idlePhase;
    const breathe = Math.sin(time * 1.35 + phase);
    const sway = Math.sin(time * 0.41 + phase * 0.7);
    const glance = Math.sin(time * 0.29 + phase * 1.3);
    const idle = this.idleAmount;

    let armLX = this.current.armLX + armSwing + breathe * 0.022 * idle;
    let armRX = this.current.armRX - armSwing - breathe * 0.018 * idle;
    let armLZ = this.current.armLZ + sway * 0.022 * idle;
    let armRZ = this.current.armRZ + sway * 0.022 * idle;
    let headX = this.current.headX + Math.sin(time * 0.6 + phase) * 0.012 * idle - breathe * 0.005 * idle;
    let headY = this.current.headY + glance * 0.055 * idle;
    let torsoX = this.current.torsoX + breathe * 0.008 * idle;

    if (this.gesture) {
      const g = this.gesture;
      g.elapsed += dt;
      const p = Math.min(1, g.elapsed / g.duration);
      const env = Math.sin(Math.PI * p);
      if (g.name === "sip") {
        armRX -= 1.38 * env;
        armRZ += 0.38 * env;
        headX -= 0.16 * env;
      } else if (g.name === "eat") {
        const bite = Math.max(0, Math.sin(p * Math.PI * 4));
        armRX -= 1.08 * bite;
        armRZ += 0.22 * bite;
        headX += 0.06 * bite;
      } else if (g.name === "reachCup") {
        armRX -= 0.96 * env;
        armRZ += 0.16 * env;
        torsoX += 0.06 * env;
        headX += 0.08 * env;
      } else if (g.name === "reachPlate") {
        armRX -= 1.02 * env;
        armRZ += 0.12 * env;
        torsoX += 0.14 * env;
        headX += 0.12 * env;
      } else if (g.name === "shake") {
        headY += Math.sin(p * Math.PI * 6) * 0.24 * env;
      } else if (g.name === "flinch") {
        torsoX -= 0.17 * env;
        headX -= 0.08 * env;
        armLX -= 0.3 * env;
        armRX -= 0.3 * env;
      } else if (g.name === "sigh") {
        torsoX += 0.12 * env;
        headX += 0.16 * env;
        armLX += 0.08 * env;
        armRX += 0.08 * env;
      } else if (g.name === "look") {
        headY += Math.sin(p * Math.PI) * 0.3;
        headX -= 0.04 * env;
      }
      if (p >= 1) {
        this.gesture = null;
        const resolve = this._gestureResolve;
        this._gestureResolve = null;
        resolve?.();
      }
    }

    this.armL.rotation.x = armLX;
    this.armR.rotation.x = armRX;
    this.armL.rotation.z = armLZ;
    this.armR.rotation.z = armRZ;
    this.legL.rotation.x = this.current.legLX + walkSwing + sway * 0.008 * idle;
    this.legR.rotation.x = this.current.legRX - walkSwing - sway * 0.008 * idle;
    this.torso.rotation.x = torsoX;
    this.torso.rotation.z = this.current.torsoZ + sway * 0.014 * idle;
    this.torso.position.y = breathe * 0.006 * idle;
    this.headGroup.rotation.x = headX;
    this.headGroup.rotation.y = headY;
    this.headGroup.rotation.z = -sway * 0.009 * idle;

    if (this.riding) {
      this.ridePhase += dt * 9.2;
      const pedal = Math.sin(this.ridePhase);
      this.legL.rotation.x += pedal * 0.32;
      this.legR.rotation.x -= pedal * 0.32;
      this.torso.rotation.x += Math.sin(this.ridePhase * 2) * 0.025;
      this.armL.rotation.x += Math.sin(this.ridePhase) * 0.018;
      this.armR.rotation.x -= Math.sin(this.ridePhase) * 0.018;
    }

    const expression = this.expression;
    this.browL.rotation.z = expression.browTilt;
    this.browR.rotation.z = -expression.browTilt;
    this.browL.position.y = 0.188 + expression.browLift;
    this.browR.position.y = 0.188 + expression.browLift;
    this.mouth.scale.set(expression.mouthW, expression.mouthH, 1);
    this.mouth.position.y = 0.094 + expression.mouthDrop;

    if (time > this.nextBlink) {
      this.blinkT = 0.11;
      this.nextBlink = time + 2.2 + Math.random() * 3.2;
    }
    this.blinkT = Math.max(0, this.blinkT - dt);
    const blink = this.blinkT > 0 ? 0.1 : 1;
    const eyeOpen = Math.max(0.04, expression.eye * blink);
    this.eyes.forEach((eye) => {
      eye.scale.y = eyeOpen;
    });

    const offset = this.current.offsetY;
    this.pelvis.position.y = 0.9 + offset;
    this.pelvis.position.x = sway * 0.005 * idle;
    const bob = this.walking
      ? Math.abs(Math.sin(this.walkPhase)) * 0.02
      : Math.sin(time * 0.8 + phase) * 0.006 * idle;
    if (this.root.rotation.x === 0) {
      this.root.position.y = this.baseY + bob;
    }
  }
}
