import * as THREE from 'three';

const WORLD_SIZE = 240;
const SEGMENTS = 120;

function noise2D(x, z) {
  return (
    Math.sin(x * 0.11) * Math.cos(z * 0.13) * 2.2 +
    Math.sin(x * 0.045 + 1.7) * Math.cos(z * 0.052 + 4.2) * 4.5 +
    Math.sin(x * 0.021 + 8.3) * Math.cos(z * 0.024 + 2.8) * 7.0
  );
}

export function heightAt(x, z) {
  const d = Math.sqrt(x * x + z * z);
  const edge = Math.max(0, (d - WORLD_SIZE * 0.42) / (WORLD_SIZE * 0.2));
  return noise2D(x, z) + edge * edge * 14;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTerrain() {
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SEGMENTS, SEGMENTS);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = [];
  const cGrass = new THREE.Color('#527f34');
  const cGrassDark = new THREE.Color('#3c5f28');
  const cRock = new THREE.Color('#7d7468');
  const cSand = new THREE.Color('#a89a72');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const t = THREE.MathUtils.clamp((h + 4) / 16, 0, 1);
    c.copy(cGrass).lerp(cGrassDark, Math.sin(x * 0.3) * 0.5 + 0.5);
    if (h > 6) c.lerp(cRock, THREE.MathUtils.clamp((h - 6) / 8, 0, 1));
    if (h < -2.5) c.lerp(cSand, THREE.MathUtils.clamp((-2.5 - h) / 3, 0, 1));
    c.offsetHSL(0, 0, (t - 0.5) * 0.06);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function makeTree(rand) {
  const group = new THREE.Group();
  const h = 2.6 + rand() * 2.4;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.28, h, 6),
    new THREE.MeshStandardMaterial({ color: '#5b4632', roughness: 1, flatShading: true })
  );
  trunk.position.y = h / 2;
  trunk.castShadow = true;
  group.add(trunk);

  const leafColors = ['#3f6b2f', '#4c7a35', '#35592a', '#557f3a'];
  const blobs = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < blobs; i++) {
    const r = 1.1 + rand() * 0.9;
    const foliage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 0),
      new THREE.MeshStandardMaterial({ color: leafColors[Math.floor(rand() * leafColors.length)], roughness: 1, flatShading: true })
    );
    foliage.position.set((rand() - 0.5) * 1.1, h + rand() * 1.2 - 0.2, (rand() - 0.5) * 1.1);
    foliage.castShadow = true;
    group.add(foliage);
  }
  return group;
}

function makeRock(rand) {
  const s = 0.4 + rand() * 1.3;
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(s, 0),
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#8a8378').offsetHSL(0, 0, rand() * 0.12 - 0.06), roughness: 1, flatShading: true })
  );
  rock.scale.set(1, 0.55 + rand() * 0.5, 1);
  rock.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
  rock.castShadow = true;
  rock.receiveShadow = true;
  return rock;
}

function makeGrassTuft(rand) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#6a8a40').offsetHSL(0, 0, rand() * 0.1 - 0.05), roughness: 1, flatShading: true, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.5 + rand() * 0.4, 3), mat);
    blade.position.set((rand() - 0.5) * 0.3, 0.25, (rand() - 0.5) * 0.3);
    blade.rotation.z = (rand() - 0.5) * 0.5;
    group.add(blade);
  }
  return group;
}

export function createWorld(scene) {
  scene.background = new THREE.Color('#9db8c9');
  scene.fog = new THREE.Fog('#9db8c9', 60, 190);

  const hemi = new THREE.HemisphereLight('#cfe3ee', '#4a5a38', 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff2d8', 1.6);
  sun.position.set(60, 90, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -70;
  sun.shadow.camera.right = 70;
  sun.shadow.camera.top = 70;
  sun.shadow.camera.bottom = -70;
  sun.shadow.camera.far = 260;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  scene.add(makeTerrain());

  const rand = mulberry32(1337);
  const trees = new THREE.Group();
  const rocks = new THREE.Group();
  const grass = new THREE.Group();

  for (let i = 0; i < 90; i++) {
    const x = (rand() - 0.5) * WORLD_SIZE * 0.92;
    const z = (rand() - 0.5) * WORLD_SIZE * 0.92;
    if (Math.sqrt(x * x + z * z) < 8) continue;
    const h = heightAt(x, z);
    if (h > 9) continue;
    const tree = makeTree(rand);
    tree.position.set(x, h, z);
    tree.rotation.y = rand() * Math.PI * 2;
    trees.add(tree);
  }

  for (let i = 0; i < 70; i++) {
    const x = (rand() - 0.5) * WORLD_SIZE * 0.94;
    const z = (rand() - 0.5) * WORLD_SIZE * 0.94;
    if (Math.sqrt(x * x + z * z) < 5) continue;
    const rock = makeRock(rand);
    rock.position.set(x, heightAt(x, z) + 0.1, z);
    rocks.add(rock);
  }

  for (let i = 0; i < 500; i++) {
    const x = (rand() - 0.5) * WORLD_SIZE * 0.9;
    const z = (rand() - 0.5) * WORLD_SIZE * 0.9;
    const h = heightAt(x, z);
    if (h > 7) continue;
    const tuft = makeGrassTuft(rand);
    tuft.position.set(x, h, z);
    grass.add(tuft);
  }

  scene.add(trees, rocks, grass);

  const cloudMat = new THREE.MeshBasicMaterial({ color: '#eef4f8', transparent: true, opacity: 0.95 });
  const clouds = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let j = 0; j < puffs; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(2.5 + rand() * 2.5, 0), cloudMat);
      puff.position.set((rand() - 0.5) * 8, (rand() - 0.5) * 1.5, (rand() - 0.5) * 5);
      puff.scale.y = 0.55;
      cloud.add(puff);
    }
    cloud.position.set((rand() - 0.5) * 260, 42 + rand() * 18, (rand() - 0.5) * 260);
    clouds.add(cloud);
  }
  scene.add(clouds);

  return {
    sun,
    update(dt, t) {
      clouds.position.x = Math.sin(t * 0.005) * 20;
    },
  };
}
