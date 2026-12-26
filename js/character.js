import * as THREE from 'three';

const JOINTS = ['body', 'torso', 'head', 'shoulderL', 'elbowL', 'shoulderR', 'elbowR', 'wristR', 'hipL', 'kneeL', 'hipR', 'kneeR'];

const BASE_POSE = {
  body: [0, 0, 0],
  torso: [0.06, 0, 0],
  head: [0, 0, 0],
  shoulderL: [-0.25, 0, 0.18],
  elbowL: [-0.55, 0, 0],
  shoulderR: [-0.35, 0, -0.12],
  elbowR: [-0.65, 0, 0],
  wristR: [0, 0, 0],
  hipL: [0, 0, 0],
  kneeL: [0.06, 0, 0],
  hipR: [0, 0, 0],
  kneeR: [0.06, 0, 0],
};

const ATTACKS = [
  {
    name: 'estoc',
    duration: 0.55,
    hitAt: 0.42,
    chainFrom: 0.35,
    keys: [
      { t: 0.0, pose: {} },
      {
        t: 0.3,
        pose: { torso: [0.05, 0.55, 0], shoulderR: [-0.9, 0.3, -0.12], elbowR: [-1.25, 0, 0], shoulderL: [-0.5, 0, 0.3] },
      },
      {
        t: 0.55,
        pose: { torso: [0.12, -0.35, 0], shoulderR: [-1.5, -0.15, -0.05], elbowR: [-0.08, 0, 0], shoulderL: [0.35, 0, 0.25], elbowL: [-0.3, 0, 0] },
      },
      { t: 1.0, pose: {} },
    ],
  },
  {
    name: 'taille',
    duration: 0.62,
    hitAt: 0.45,
    chainFrom: 0.35,
    keys: [
      { t: 0.0, pose: {} },
      {
        t: 0.32,
        pose: { torso: [0.05, 0.7, 0], shoulderR: [-1.35, 0.85, 0], elbowR: [-0.5, 0, 0], wristR: [0, 0, 1.2], shoulderL: [-0.7, 0, 0.4] },
      },
      {
        t: 0.58,
        pose: { torso: [0.1, -0.65, 0], shoulderR: [-1.4, -1.0, 0], elbowR: [-0.15, 0, 0], wristR: [0, 0, 1.2], shoulderL: [0.2, 0, 0.3] },
      },
      { t: 1.0, pose: {} },
    ],
  },
  {
    name: 'coup',
    duration: 0.8,
    hitAt: 0.5,
    chainFrom: 0.4,
    keys: [
      { t: 0.0, pose: {} },
      {
        t: 0.38,
        pose: { torso: [-0.18, 0.15, 0], shoulderR: [-2.85, 0, -0.1], elbowR: [-0.35, 0, 0], shoulderL: [-2.6, 0, 0.2], elbowL: [-0.5, 0, 0] },
      },
      {
        t: 0.62,
        pose: { torso: [0.4, -0.1, 0], shoulderR: [-0.85, 0, -0.05], elbowR: [-0.1, 0, 0], shoulderL: [-0.4, 0, 0.25], elbowL: [-0.4, 0, 0] },
      },
      { t: 1.0, pose: {} },
    ],
  },
];

function blendPose(a, b, t) {
  const out = {};
  for (const j of JOINTS) {
    const pa = a[j] || BASE_POSE[j];
    const pb = b[j] || BASE_POSE[j];
    out[j] = [
      pa[0] + (pb[0] - pa[0]) * t,
      pa[1] + (pb[1] - pa[1]) * t,
      pa[2] + (pb[2] - pa[2]) * t,
    ];
  }
  return out;
}

function sampleKeys(keys, p) {
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i];
    const k1 = keys[i + 1];
    if (p >= k0.t && p <= k1.t) {
      const local = (p - k0.t) / (k1.t - k0.t || 1);
      const eased = local * local * (3 - 2 * local);
      return blendPose(k0.pose, k1.pose, eased);
    }
  }
  return blendPose({}, {}, 0);
}

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...opts });
}

function box(w, h, d, material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.castShadow = true;
  return m;
}

export function createWarrior() {
  const group = new THREE.Group();

  const skin = mat('#c69a6b');
  const tunic = mat('#3d5a80');
  const tunicDark = mat('#2c4159');
  const pants = mat('#4a4038');
  const boot = mat('#2e2620');
  const steel = mat('#c8ccd4', { metalness: 0.7, roughness: 0.35 });
  const gold = mat('#b08d3c', { metalness: 0.5, roughness: 0.5 });
  const leather = mat('#5b4632');

  const body = new THREE.Group();
  body.position.y = 0.95;
  group.add(body);

  const hips = box(0.36, 0.2, 0.24, pants);
  body.add(hips);

  const torso = new THREE.Group();
  torso.position.y = 0.1;
  body.add(torso);

  const chest = box(0.44, 0.55, 0.27, tunic);
  chest.position.y = 0.275;
  torso.add(chest);
  const belt = box(0.46, 0.09, 0.29, leather);
  belt.position.y = 0.03;
  torso.add(belt);
  const emblem = box(0.12, 0.16, 0.02, gold);
  emblem.position.set(0, 0.32, 0.145);
  torso.add(emblem);

  const head = new THREE.Group();
  head.position.y = 0.62;
  torso.add(head);
  const skull = box(0.24, 0.26, 0.24, skin);
  skull.position.y = 0.13;
  head.add(skull);
  const helmet = box(0.27, 0.14, 0.27, steel);
  helmet.position.y = 0.24;
  head.add(helmet);
  const nose = box(0.05, 0.06, 0.05, skin);
  nose.position.set(0, 0.12, 0.14);
  head.add(nose);

  function makeArm(side) {
    const sx = side === 'L' ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.29, 0.5, 0);
    torso.add(shoulder);
    const pad = box(0.16, 0.12, 0.2, steel);
    pad.position.y = 0.02;
    shoulder.add(pad);
    const upper = box(0.11, 0.34, 0.12, tunicDark);
    upper.position.y = -0.17;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.34;
    shoulder.add(elbow);
    const lower = box(0.1, 0.32, 0.11, skin);
    lower.position.y = -0.16;
    elbow.add(lower);
    const hand = box(0.1, 0.1, 0.1, skin);
    hand.position.y = -0.36;
    elbow.add(hand);
    return { shoulder, elbow, hand };
  }

  const armL = makeArm('L');
  const armR = makeArm('R');

  const sword = new THREE.Group();
  sword.position.y = -0.38;
  armR.elbow.add(sword);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6), leather);
  grip.position.y = -0.02;
  sword.add(grip);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), gold);
  pommel.position.y = 0.08;
  sword.add(pommel);
  const guard = box(0.22, 0.04, 0.06, gold);
  guard.position.y = -0.12;
  sword.add(guard);
  const blade = box(0.07, 0.85, 0.022, steel);
  blade.position.y = -0.56;
  sword.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), steel);
  tip.position.y = -1.05;
  tip.rotation.x = Math.PI;
  tip.scale.z = 0.35;
  sword.add(tip);

  function makeLeg(side) {
    const sx = side === 'L' ? 1 : -1;
    const hip = new THREE.Group();
    hip.position.set(sx * 0.11, -0.08, 0);
    body.add(hip);
    const upper = box(0.14, 0.45, 0.16, pants);
    upper.position.y = -0.225;
    hip.add(upper);
    const knee = new THREE.Group();
    knee.position.y = -0.45;
    hip.add(knee);
    const lower = box(0.12, 0.42, 0.13, pants);
    lower.position.y = -0.21;
    knee.add(lower);
    const foot = box(0.13, 0.09, 0.26, boot);
    foot.position.set(0, -0.45, 0.06);
    knee.add(foot);
    return { hip, knee };
  }

  const legL = makeLeg('L');
  const legR = makeLeg('R');

  const jointMap = {
    body, torso, head,
    shoulderL: armL.shoulder, elbowL: armL.elbow,
    shoulderR: armR.shoulder, elbowR: armR.elbow,
    wristR: sword,
    hipL: legL.hip, kneeL: legL.knee,
    hipR: legR.hip, kneeR: legR.knee,
  };

  const current = {};
  for (const j of JOINTS) current[j] = [...BASE_POSE[j]];

  const state = {
    speed: 0,
    running: false,
    grounded: true,
    vy: 0,
    blocking: false,
    phase: 0,
    attackIndex: -1,
    attackTime: 0,
    queued: false,
    hitFired: false,
  };

  const api = {
    group,
    onSwing: null,

    setLocomotion(speed, running) {
      state.speed = speed;
      state.running = running;
    },
    setGrounded(g, vy = 0) {
      state.grounded = g;
      state.vy = vy;
    },
    setBlocking(b) {
      state.blocking = b;
    },
    isAttacking() {
      return state.attackIndex >= 0;
    },
    isBlocking() {
      return state.blocking && state.attackIndex < 0 && state.grounded;
    },
    tryAttack() {
      if (!state.grounded) return 0;
      if (state.attackIndex < 0) {
        state.attackIndex = 0;
        state.attackTime = 0;
        state.hitFired = false;
        state.queued = false;
        return 1;
      }
      const atk = ATTACKS[state.attackIndex];
      const p = state.attackTime / atk.duration;
      if (state.attackIndex < ATTACKS.length - 1 && p >= atk.chainFrom) {
        state.queued = true;
      }
      return 0;
    },
    update(dt) {
      let target;
      const moving = state.speed > 0.05 && state.grounded;

      if (state.attackIndex >= 0) {
        const atk = ATTACKS[state.attackIndex];
        state.attackTime += dt;
        const p = Math.min(state.attackTime / atk.duration, 1);
        target = sampleKeys(atk.keys, p);
        if (!state.hitFired && p >= atk.hitAt) {
          state.hitFired = true;
          if (api.onSwing) api.onSwing(state.attackIndex);
        }
        if (p >= 1) {
          if (state.queued && state.attackIndex < ATTACKS.length - 1) {
            state.attackIndex += 1;
            state.attackTime = 0;
            state.hitFired = false;
            state.queued = false;
          } else {
            state.attackIndex = -1;
            state.queued = false;
          }
        }
      } else if (!state.grounded) {
        const rise = THREE.MathUtils.clamp(state.vy / 6, -1, 1);
        target = blendPose({
          body: [0, 0, 0],
          torso: [0.1 - rise * 0.12, 0, 0],
          shoulderL: [-1.1 - rise * 0.5, 0, 0.5],
          elbowL: [-0.5, 0, 0],
          shoulderR: [-1.0 - rise * 0.5, 0, -0.3],
          elbowR: [-0.5, 0, 0],
          hipL: [-0.5 - rise * 0.25, 0, 0],
          kneeL: [1.1, 0, 0],
          hipR: [-0.25 + rise * 0.2, 0, 0],
          kneeR: [0.9 - rise * 0.3, 0, 0],
        }, {}, 0);
      } else if (state.blocking) {
        target = blendPose({
          torso: [0.12, 0, 0],
          shoulderR: [-1.25, -0.25, -0.1],
          elbowR: [-1.45, 0, 0],
          wristR: [-1.35, 0, 0],
          shoulderL: [-1.35, 0.35, 0.2],
          elbowL: [-1.6, 0, 0],
        }, {}, 0);
      } else if (moving) {
        const run = state.running ? 1 : 0;
        const amp = state.running ? 0.85 : 0.5;
        state.phase += dt * (state.running ? 11 : 7) * Math.min(state.speed / 2, 1.4);
        const s = Math.sin(state.phase);
        const c = Math.cos(state.phase);
        target = blendPose({
          body: [0, 0, 0],
          torso: [0.06 + run * 0.22, s * 0.08, 0],
          shoulderL: [-0.25 - s * amp * 0.7, 0, 0.18],
          elbowL: [-0.55 - run * 0.4, 0, 0],
          shoulderR: [-0.35 + s * amp * 0.55, 0, -0.12],
          elbowR: [-0.65 - run * 0.3, 0, 0],
          hipL: [s * amp, 0, 0],
          kneeL: [Math.max(0, -s) * amp * 1.4 + 0.06, 0, 0],
          hipR: [-s * amp, 0, 0],
          kneeR: [Math.max(0, s) * amp * 1.4 + 0.06, 0, 0],
        }, {}, 0);
        body.userData.bob = Math.abs(c) * (state.running ? 0.07 : 0.035);
      } else {
        state.phase = 0;
        const breathe = Math.sin(performance.now() * 0.0016) * 0.02;
        target = blendPose({ torso: [0.06 + breathe, 0, 0] }, {}, 0);
        body.userData.bob = breathe * 0.3;
      }

      const k = state.attackIndex >= 0 ? 22 : 12;
      const f = 1 - Math.exp(-k * dt);
      for (const j of JOINTS) {
        const t = target[j] || BASE_POSE[j];
        const c = current[j];
        c[0] += (t[0] - c[0]) * f;
        c[1] += (t[1] - c[1]) * f;
        c[2] += (t[2] - c[2]) * f;
        const joint = jointMap[j];
        joint.rotation.set(c[0], c[1], c[2]);
      }
      body.position.y = 0.95 + (body.userData.bob || 0);
    },
  };

  return api;
}
