import * as THREE from 'three';
import { createWorld, heightAt } from './world.js';
import { createWarrior } from './character.js';

const app = document.getElementById('app');
const overlay = document.getElementById('overlay');
const enterBtn = document.getElementById('enter');
const loading = document.getElementById('loading');
const healthFill = document.querySelector('#health .fill');
const staminaFill = document.querySelector('#stamina .fill');
const stateLabel = document.getElementById('state');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 400);

const world = createWorld(scene);
const warrior = createWarrior();
scene.add(warrior.group);
warrior.group.position.set(0, heightAt(0, 0), 0);

const player = {
  speed: 0,
  running: false,
  vy: 0,
  grounded: true,
  facing: Math.PI,
  stamina: 100,
  blocking: false,
};

const keys = new Set();
let started = false;
let camYaw = Math.PI;
let camPitch = 0.32;
const camDistance = 5.5;

const ATTACK_COST = [12, 14, 18];
let lastAttackIndex = -1;

warrior.onSwing = (index) => {
  lastAttackIndex = index;
  spawnSwingArc(index);
};

const arcs = [];
function spawnSwingArc(index) {
  const geo = new THREE.TorusGeometry(1.1, 0.045, 6, 24, Math.PI * 1.1);
  const matArc = new THREE.MeshBasicMaterial({
    color: index === 2 ? '#ffe9b0' : '#e8f0ff',
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const arc = new THREE.Mesh(geo, matArc);
  const p = warrior.group.position;
  arc.position.set(p.x, p.y + 1.1, p.z);
  arc.rotation.y = warrior.group.rotation.y;
  if (index === 0) {
    arc.rotation.x = Math.PI / 2;
    arc.scale.set(0.6, 0.6, 0.6);
  } else if (index === 1) {
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = 0.4;
  } else {
    arc.rotation.z = Math.PI / 2;
  }
  scene.add(arc);
  arcs.push({ mesh: arc, life: 0.28, max: 0.28 });
}

function updateArcs(dt) {
  for (let i = arcs.length - 1; i >= 0; i--) {
    const a = arcs[i];
    a.life -= dt;
    const t = 1 - a.life / a.max;
    a.mesh.material.opacity = 0.85 * (1 - t);
    a.mesh.scale.multiplyScalar(1 + dt * 2.5);
    if (a.life <= 0) {
      scene.remove(a.mesh);
      a.mesh.geometry.dispose();
      a.mesh.material.dispose();
      arcs.splice(i, 1);
    }
  }
}

enterBtn.addEventListener('click', () => {
  started = true;
  overlay.classList.add('hidden');
  renderer.domElement.requestPointerLock();
});

renderer.domElement.addEventListener('click', () => {
  if (started && document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock();
  }
});

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== renderer.domElement && started) {
    keys.clear();
    player.blocking = false;
  }
});

document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement) return;
  camYaw -= e.movementX * 0.0022;
  camPitch = THREE.MathUtils.clamp(camPitch + e.movementY * 0.002, -0.15, 1.1);
});

document.addEventListener('mousedown', (e) => {
  if (!started) return;
  if (e.button === 0) tryAttack();
  if (e.button === 2) player.blocking = true;
});
document.addEventListener('mouseup', (e) => {
  if (e.button === 2) player.blocking = false;
});
document.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (!started) return;
  if (e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'KeyL') tryAttack();
  if (e.code === 'KeyI') player.blocking = true;
  if (e.code === 'Space' && player.grounded && !warrior.isAttacking() && player.stamina > 8) {
    player.vy = 6.2;
    player.grounded = false;
    player.stamina -= 8;
  }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'KeyI') player.blocking = false;
});

function tryAttack() {
  if (player.blocking || !player.grounded) return;
  const nextIndex = warrior.isAttacking() ? Math.min(lastAttackIndex + 1, 2) : 0;
  const cost = ATTACK_COST[nextIndex];
  if (player.stamina < cost * 0.5) return;
  if (warrior.tryAttack() === 1 || warrior.isAttacking()) {
    player.stamina = Math.max(0, player.stamina - cost * 0.35);
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let elapsed = 0;
let firstFrame = true;

function updatePlayer(dt) {
  const forward = (keys.has('KeyZ') || keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
  const strafe = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyQ') || keys.has('KeyA') ? 1 : 0);
  const wantsRun = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const attacking = warrior.isAttacking();

  player.blocking = player.blocking && !attacking && player.grounded;
  warrior.setBlocking(player.blocking);

  let moveX = 0;
  let moveZ = 0;
  if (started && (forward !== 0 || strafe !== 0)) {
    const sin = Math.sin(camYaw);
    const cos = Math.cos(camYaw);
    moveX = -sin * forward + cos * strafe;
    moveZ = -cos * forward - sin * strafe;
    const len = Math.hypot(moveX, moveZ);
    moveX /= len;
    moveZ /= len;
  }

  const moving = moveX !== 0 || moveZ !== 0;
  player.running = wantsRun && moving && player.stamina > 1 && !attacking && !player.blocking;

  let targetSpeed = 0;
  if (moving) {
    if (attacking) targetSpeed = 0.6;
    else if (player.blocking) targetSpeed = 1.1;
    else targetSpeed = player.running ? 5.2 : 2.3;
  }
  player.speed += (targetSpeed - player.speed) * Math.min(dt * 10, 1);

  if (player.running) {
    player.stamina = Math.max(0, player.stamina - dt * 14);
  } else if (!attacking) {
    player.stamina = Math.min(100, player.stamina + dt * (player.blocking ? 8 : 18));
  }

  if (moving && player.speed > 0.1) {
    const targetFacing = Math.atan2(moveX, moveZ);
    let delta = targetFacing - player.facing;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    player.facing += delta * Math.min(dt * 12, 1);
  }

  const p = warrior.group.position;
  p.x += Math.sin(player.facing) * player.speed * dt;
  p.z += Math.cos(player.facing) * player.speed * dt;
  const limit = 108;
  const d = Math.hypot(p.x, p.z);
  if (d > limit) {
    p.x *= limit / d;
    p.z *= limit / d;
  }

  player.vy -= 15 * dt;
  p.y += player.vy * dt;
  const ground = heightAt(p.x, p.z);
  if (p.y <= ground) {
    p.y = ground;
    player.vy = 0;
    player.grounded = true;
  } else {
    player.grounded = false;
  }

  warrior.group.rotation.y = player.facing;
  warrior.setLocomotion(player.speed, player.running);
  warrior.setGrounded(player.grounded, player.vy);
}

function updateCamera(dt) {
  const p = warrior.group.position;
  const target = new THREE.Vector3(p.x, p.y + 1.5, p.z);
  const sinY = Math.sin(camYaw);
  const cosY = Math.cos(camYaw);
  const horizontal = Math.cos(camPitch) * camDistance;
  const desired = new THREE.Vector3(
    target.x + sinY * horizontal,
    target.y + Math.sin(camPitch) * camDistance + 0.4,
    target.z + cosY * horizontal
  );
  const minHeight = heightAt(desired.x, desired.z) + 0.6;
  if (desired.y < minHeight) desired.y = minHeight;
  camera.position.lerp(desired, 1 - Math.exp(-8 * dt));
  camera.lookAt(target);
}

function updateHud() {
  staminaFill.style.width = `${player.stamina}%`;
  healthFill.style.width = '100%';
  let label = '';
  if (!player.grounded) label = 'Saut';
  else if (warrior.isAttacking()) label = ['Estoc', 'Taille', 'Coup'][Math.max(lastAttackIndex, 0)];
  else if (player.blocking) label = 'Blocage';
  else if (player.running) label = 'Course';
  else if (player.speed > 0.1) label = 'Marche';
  else label = 'Repos';
  stateLabel.textContent = label;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  updatePlayer(dt);
  warrior.update(dt);
  updateCamera(dt);
  updateArcs(dt);
  world.update(dt, elapsed);
  updateHud();

  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    loading.classList.add('hidden');
  }
}

animate();
