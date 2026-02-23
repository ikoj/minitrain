import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Scene setup ---
const canvas = document.getElementById('canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 20, 80);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 8, 12);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// --- Lighting ---
const ambient = new THREE.AmbientLight(0x404060, 0.6);
scene.add(ambient);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
dirLight.position.set(10, 20, 10);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 50;
dirLight.shadow.camera.left = -20;
dirLight.shadow.camera.right = 20;
dirLight.shadow.camera.top = 20;
dirLight.shadow.camera.bottom = -20;
scene.add(dirLight);

// --- Ground plane ---
const PERLIN_PERIOD = 256;
function perlinNoise2D(scale, perm) {
  const p = perm;

  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + t * (b - a);
  const grad = (hash, x, y) => {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) ? -u : u) + ((h & 2) ? -2 * v : 2 * v);
  };

  return (x, y) => {
    x *= scale;
    y *= scale;
    const X = Math.floor(x) & (PERLIN_PERIOD - 1);
    const Y = Math.floor(y) & (PERLIN_PERIOD - 1);
    x -= Math.floor(x);
    y -= Math.floor(y);
    const u = fade(x);
    const v = fade(y);
    const A = p[X] + Y;
    const B = p[X + 1] + Y;
    return lerp(
      lerp(grad(p[A], x, y), grad(p[B], x - 1, y), u),
      lerp(grad(p[A + 1], x, y - 1), grad(p[B + 1], x - 1, y - 1), u),
      v
    );
  };
}

function createGroundTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(size, size);
  const d = imgData.data;

  const perm = (() => {
    const a = [
      151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225,
      140, 36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148, 247,
      120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32, 57, 177,
      33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175, 74, 165,
      71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122, 60, 211,
      133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54, 65, 25,
      63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169, 200, 196,
      135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64, 52, 217,
      226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212, 207, 206,
      59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213, 119, 248,
      152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9, 129, 22, 39,
      253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104, 218, 246,
      97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241, 81, 51,
      145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157, 184, 84,
      204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93, 222, 114,
      67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180,
    ];
    return [...a, ...a];
  })();

  const scale1 = (PERLIN_PERIOD * 1) / size;
  const scale2 = (PERLIN_PERIOD * 2) / size;
  const scale3 = (PERLIN_PERIOD * 4) / size;
  const perlin1 = perlinNoise2D(scale1, perm);
  const perlin2 = perlinNoise2D(scale2, perm);
  const perlin3 = perlinNoise2D(scale3, perm);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = perlin1(x, y) * 0.5 + perlin2(x, y) * 0.5;
      const n2 = perlin3(x, y) + perlin1(x + 64, y + 96) * 0.5;
      let r, g, b;
      if (n2 > 0.4) {
        const gray = 90 + Math.floor(n * 30);
        r = g = b = Math.max(0, Math.min(255, gray));
      } else if (n2 < -0.3) {
        r = 92 + Math.floor(n * 18);
        g = 64 + Math.floor(n * 14);
        b = 51 + Math.floor(n * 12);
      } else {
        r = 45 + Math.floor((n * 0.5 + 0.5) * 28);
        g = 90 + Math.floor((n * 0.5 + 0.5) * 35);
        b = 39 + Math.floor((n * 0.5 + 0.5) * 18);
      }
      const i = (y * size + x) * 4;
      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = Math.max(0, Math.min(255, g));
      d[i + 2] = Math.max(0, Math.min(255, b));
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

const groundGeo = new THREE.PlaneGeometry(100, 100);
const groundMat = new THREE.MeshStandardMaterial({
  map: createGroundTexture(),
  color: 0xffffff,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// --- Track path (closed loop with random variation) ---
const trackRadius = 20;
const trackRandomness = 2.5;
const trackPoints = [];
const randSeed = Math.random() * 1000;
function trackNoise(t, seed) {
  return Math.sin(t * 3 + seed) * 0.5 + Math.cos(t * 5 + seed * 0.7) * 0.5;
}
for (let i = 0; i <= 32; i++) {
  const t = (i / 32) * Math.PI * 2;
  const baseX = Math.cos(t) * trackRadius;
  const baseZ = Math.sin(t) * trackRadius;
  const randX = trackNoise(t, randSeed) * trackRandomness;
  const randZ = trackNoise(t, randSeed + 100) * trackRandomness;
  const radial = new THREE.Vector3(baseX, 0, baseZ).normalize();
  const perp = new THREE.Vector3(-radial.z, 0, radial.x);
  trackPoints.push(new THREE.Vector3(
    baseX + radial.x * randX + perp.x * randZ,
    0,
    baseZ + radial.z * randX + perp.z * randZ
  ));
}
const trackCurve = new THREE.CatmullRomCurve3(trackPoints, true);

// --- Rails ---
const railOffset = 0.35;
const pathLength = trackCurve.getLength();
const pathPoints = 120;
const railMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.8, roughness: 0.3 });

function createOffsetCurve(offset) {
  const pts = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const pos = trackCurve.getPoint(t);
    const tangent = trackCurve.getTangent(t);
    const perp = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    pts.push(pos.clone().add(perp.multiplyScalar(offset)));
  }
  return new THREE.CatmullRomCurve3(pts, true);
}

const leftCurve = createOffsetCurve(-railOffset);
const rightCurve = createOffsetCurve(railOffset);
const leftTube = new THREE.TubeGeometry(leftCurve, pathPoints, 0.04, 4, false);
const rightTube = new THREE.TubeGeometry(rightCurve, pathPoints, 0.04, 4, false);

const leftRail = new THREE.Mesh(leftTube, railMat);
leftRail.castShadow = true;
const rightRail = new THREE.Mesh(rightTube, railMat);
rightRail.castShadow = true;

scene.add(leftRail);
scene.add(rightRail);

// --- Sleepers ---
const sleeperGeo = new THREE.BoxGeometry(1.4, 0.25, 0.03);
const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4a3728 });
const sleeperCount = 300;

for (let i = 0; i < sleeperCount; i++) {
  const t = i / sleeperCount;
  const pos = trackCurve.getPoint(t);
  const tangent = trackCurve.getTangent(t);
  const perp = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

  const sleeper = new THREE.Mesh(sleeperGeo, sleeperMat);
  sleeper.position.copy(pos);
  sleeper.position.y = 0.0;
  sleeper.lookAt(pos.clone().add(perp));
  sleeper.rotateX(-Math.PI / 2);
  sleeper.rotateZ(-Math.PI / 2);
  sleeper.castShadow = true;
  sleeper.receiveShadow = true;
  scene.add(sleeper);
}

// --- Steam train model ---
const train = new THREE.Group();

const boilerGeo = new THREE.CylinderGeometry(0.6, 0.65, 2.5, 16);
const boilerMat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.7, roughness: 0.3 });
const boiler = new THREE.Mesh(boilerGeo, boilerMat);
boiler.rotation.z = Math.PI / 2;
boiler.position.set(0, 0.7, 0);
boiler.castShadow = true;
train.add(boiler);

const smokestackGeo = new THREE.CylinderGeometry(0.2, 0.25, 0.8, 12);
const smokestackMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
const smokestack = new THREE.Mesh(smokestackGeo, smokestackMat);
smokestack.rotation.z = Math.PI / 2;
smokestack.rotation.x = Math.PI / 2;
smokestack.rotation.y = Math.PI / 2;
smokestack.position.set(.5, 1.2, 0);
smokestack.castShadow = true;
train.add(smokestack);

const cabinGeo = new THREE.BoxGeometry(0.9, 1.0, 0.8);
const cabinMat = new THREE.MeshStandardMaterial({ color: 0x4a6a8a });
const cabin = new THREE.Mesh(cabinGeo, cabinMat);
cabin.position.set(-1.2, 0.6, 0);
cabin.castShadow = true;
train.add(cabin);

const wheelRadius = 0.35;
const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.12, 16);
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8 });
const wheels = [];

const wheelPositions = [
  [0.6, 0.35, 0.35],
  [0.6, 0.35, -0.35],
  [-0.6, 0.35, 0.35],
  [-0.6, 0.35, -0.35],
];

wheelPositions.forEach(([x, y, z]) => {
  const wheel = new THREE.Mesh(wheelGeo, wheelMat);
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(x, y, z);
  wheel.castShadow = true;
  wheel.userData.rotationSpeed = 0;
  wheels.push(wheel);
  train.add(wheel);
});

const connectorGeo = new THREE.BoxGeometry(0.08, 0.08, 0.6);
const connectorMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
const connector1 = new THREE.Mesh(connectorGeo, connectorMat);
connector1.position.set(0.6, 0.35, 0);
connector1.castShadow = true;
train.add(connector1);
const connector2 = new THREE.Mesh(connectorGeo, connectorMat);
connector2.position.set(-0.6, 0.35, 0);
connector2.castShadow = true;
train.add(connector2);

// --- Cars behind locomotive (separate groups to follow track curvature) ---
const carLength = 2.4;
const carBodyGeo = new THREE.BoxGeometry(carLength, 0.85, 0.75);
const carWheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12);
const carWheelRadius = 0.2;
const carColors = [0x8b4513, 0x654321, 0xa0522d, 0xcd853f, 0x8b6914, 0x6b4423];
const cars = [];
const carWheels = [];

const carSpacing = carLength + 0.2;
//const carOffsets = [1, 2, 3, 4, 5, 6].map((i) => (i * carSpacing) / pathLength);
const firstCarDistance = 3.3;  // meters behind locomotive
const carOffsets = [1, 2, 3, 4, 5, 6].map((i) => (firstCarDistance + (i - 1) * carSpacing) / pathLength);
for (let i = 0; i < 6; i++) {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: carColors[i] });
  const body = new THREE.Mesh(carBodyGeo, bodyMat);
  body.position.y = 0.7;
  body.castShadow = true;
  car.add(body);

  [[0.45, 0.2], [-0.45, 0.2]].forEach(([x, y]) => {
    [-0.3, 0.3].forEach((z) => {
      const wheel = new THREE.Mesh(carWheelGeo, wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, y, z);
      wheel.castShadow = true;
      car.add(wheel);
      carWheels.push(wheel);
    });
  });

  scene.add(car);
  cars.push(car);
}

scene.add(train);

// --- Steam particle system ---
const particleCount = 300;
const steamGeometry = new THREE.BufferGeometry();
const steamPositions = new Float32Array(particleCount * 3);
const steamSizes = new Float32Array(particleCount);
const steamData = [];

for (let i = 0; i < particleCount; i++) {
  const maxLife = 1 + Math.random() * 2;
  steamData.push({
    life: maxLife,
    maxLife,
    speed: 0.02 + Math.random() * 0.03,
    drift: (Math.random() - 0.5) * 0.02,
  });
  steamSizes[i] = Math.random() * 0.3 + 0.1;
}

steamGeometry.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
steamGeometry.setAttribute('size', new THREE.BufferAttribute(steamSizes, 1));

const steamMaterial = new THREE.PointsMaterial({
  color: 0xeeeeee,
  size: 0.4,
  transparent: true,
  opacity: 0.6,
  sizeAttenuation: true,
  depthWrite: false,
});

const steamParticles = new THREE.Points(steamGeometry, steamMaterial);
steamParticles.frustumCulled = false;
train.add(steamParticles);

// --- Camera controls ---
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 5;
controls.maxDistance = 35;
controls.maxPolarAngle = Math.PI / 2 - 0.1;

// --- Animation ---
let pathT = 0;
const pathSpeed = 0.0004;
const wheelCircumference = 2 * Math.PI * wheelRadius;

const clock = new THREE.Clock();

function updateSteam(delta, windBackward) {
  const positions = steamGeometry.attributes.position.array;

  for (let i = 0; i < particleCount; i++) {
    const d = steamData[i];
    d.life += delta * 0.8;

    if (d.life >= d.maxLife) {
      d.life = 0;
      // Spawn at smokestack (0.5, 1.2, 0) in train local space
      positions[i * 3] = 0.5 + (Math.random() - 0.5) * 0.15;
      positions[i * 3 + 1] = 1.2 + Math.random() * 0.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
    } else {
      positions[i * 3] += d.drift - windBackward;
      positions[i * 3 + 1] += d.speed;
      positions[i * 3 + 2] += (Math.random() - 0.5) * 0.008;
    }
  }
  steamGeometry.attributes.position.needsUpdate = true;
}

function animate() {
  const delta = clock.getDelta();
  requestAnimationFrame(animate);

  pathT += pathSpeed;
  if (pathT >= 1) pathT -= 1;

  const pos = trackCurve.getPointAt(pathT);
  const tangent = trackCurve.getTangentAt(pathT);
  tangent.y = 0;
  tangent.normalize();
  train.position.copy(pos);
  //train.position.y += 0.35;
  train.up.set(0, 1, 0);
  train.lookAt(pos.clone().add(tangent));
  train.rotateY(-Math.PI / 2);

  cars.forEach((car, i) => {
    let carU = pathT - carOffsets[i];
    if (carU < 0) carU += 1;

    const carPos = trackCurve.getPointAt(carU);
    const carTangent = trackCurve.getTangentAt(carU);
    carTangent.y = 0;
    carTangent.normalize();

    car.position.copy(carPos);
    //car.position.y += 0.35;
    car.up.set(0, 1, 0);
    car.lookAt(carPos.clone().add(carTangent));
    //car.rotateZ(-Math.PI / 2);
    car.rotateY(-Math.PI / 2);
  });

  const distanceDelta = pathSpeed * pathLength;
  const wheelRotation = distanceDelta / wheelCircumference;
  wheels.forEach((w) => {
    w.rotation.y -= wheelRotation * Math.PI * 2;
  });
  const carWheelRotation = distanceDelta / (2 * Math.PI * carWheelRadius);
  carWheels.forEach((w) => {
    w.rotation.y -= carWheelRotation * Math.PI * 2;
  });

  const windBackward = distanceDelta * .5;
  updateSteam(delta, windBackward);

  controls.update();
  renderer.render(scene, camera);
}

// --- Resize ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
