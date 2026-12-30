import * as THREE from 'three';

const $ = s => document.querySelector(s);
const canvas = $('#scene');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x172326);
scene.fog = new THREE.FogExp2(0x182528, 0.018);

const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 90);
let yaw = 0;
let pitch = -0.035;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  console.error('Rainy Day could not initialize WebGL:', error);
  const loadingMessage = document.querySelector('#loading span:last-child');
  if (loadingMessage) loadingMessage.textContent = 'This browser could not start 3D graphics. Try a browser with WebGL enabled.';
  document.querySelector('#loading')?.classList.add('error');
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

camera.rotation.order = 'YXZ';

const mat = (color, roughness = 0.8, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function box(name, w, h, d, material, position, parent = scene) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cyl(name, rt, rb, h, material, position, parent = scene, sides = 18) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, sides), material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(name, r, material, position, scale = [1, 1, 1], parent = scene) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function beam(a, b, r, material, parent = scene) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const direction = new THREE.Vector3().subVectors(B, A);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, direction.length(), 8), material);
  mesh.position.copy(A).add(B).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

scene.add(new THREE.HemisphereLight(0x9db8c0, 0x42352b, 1.1));
const moon = new THREE.DirectionalLight(0x9dbbc3, 1.8);
moon.position.set(-7, 12, 8);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
moon.shadow.camera.left = -13;
moon.shadow.camera.right = 13;
moon.shadow.camera.top = 13;
moon.shadow.camera.bottom = -13;
scene.add(moon);

const warmWood = mat(0xb77e4b, 0.43);
const darkWood = mat(0x503b2b, 0.58);
const wallMat = mat(0xd9caab, 0.95);
const floorMat = mat(0xb98d63, 0.72);
const fabric = mat(0x617567, 0.93);
const cream = mat(0xe9dcc3, 0.9);
const brass = mat(0xc39a5d, 0.3, 0.72);
const green = mat(0x506657, 0.86);

box('ground', 48, 0.25, 42, mat(0x25383a, 0.9), [0, -0.16, -3], scene);
box('floor', 10, 0.22, 9, floorMat, [0, 0.02, 0], scene);
box('left wall', 0.24, 3.65, 9, wallMat, [-4.88, 1.825, -0.03], scene);
box('right wall', 0.24, 3.65, 9, wallMat, [4.88, 1.825, -0.03], scene);
box('back wall left', 2.05, 3.65, 0.24, wallMat, [-3.975, 1.825, -4.43], scene);
box('back wall center', 1.25, 3.65, 0.24, wallMat, [0.38, 1.825, -4.43], scene);
box('back wall right', 1.5, 3.65, 0.24, wallMat, [4.13, 1.825, -4.43], scene);
box('back skirting', 9.5, 0.22, 0.12, darkWood, [0, 0.16, -4.26], scene);
box('top beam', 10.1, 0.2, 0.3, darkWood, [0, 3.68, -4.45], scene);

for (let z = -4.3; z <= 4.05; z += 1.38) {
  beam([-4.78, 3.63, z], [0, 5.25, z], 0.085, warmWood);
  beam([0, 5.25, z], [4.78, 3.63, z], 0.085, warmWood);
}

// Windows
for (const cx of [-2.45, 2.25]) {
  const width = cx < 0 ? 1.9 : 4.15;
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.17, 2.15),
    new THREE.MeshPhysicalMaterial({ color: 0x78969b, transparent: true, opacity: 0.35, roughness: 0.18, side: THREE.DoubleSide })
  );
  glass.position.set(cx, 2.345, -4.27);
  scene.add(glass);
  box('window frame', width + 0.1, 0.12, 0.12, warmWood, [cx, 1.27, -4.21], scene);
  box('window frame', width + 0.1, 0.12, 0.12, warmWood, [cx, 3.42, -4.21], scene);
  box('window mullion', 0.06, 2.15, 0.12, warmWood, [cx, 2.345, -4.2], scene);
}

// Living room rug and sofa
box('rug', 4.15, 0.055, 3.55, mat(0x8d5948, 1), [-2.05, 0.17, 0.85], scene);
box('sofa plinth', 2.92, 0.32, 0.92, darkWood, [-2.35, 0.39, 1.42], scene);
box('sofa seat', 2.75, 0.34, 0.9, fabric, [-2.35, 0.72, 1.34], scene);
box('sofa back', 2.8, 1.2, 0.3, fabric, [-2.35, 1.19, 0.88], scene);
for (const x of [-3.72, -0.98]) {
  box('sofa arm', 0.34, 0.73, 1.02, fabric, [x, 0.73, 1.39], scene);
}
box('coffee table', 2.05, 0.14, 1.12, warmWood, [-2.1, 0.94, -0.15], scene);
for (const x of [-2.9, -1.3]) for (const z of [-0.55, 0.25]) cyl('table leg', 0.06, 0.09, 0.78, darkWood, [x, 0.55, z]);

// Fireplace
box('hearth base', 1.45, 0.32, 0.58, mat(0x60534a, 0.95), [-3.72, 0.35, -3.8], scene);
box('mantel', 1.8, 0.15, 0.45, darkWood, [-3.72, 1.85, -4.04], scene);
box('firebox', 0.95, 0.93, 0.16, mat(0x171d1c, 1), [-3.72, 1.22, -3.91], scene);
const fireMat = new THREE.MeshBasicMaterial({ color: 0xff9a47 });
const fire = cyl('fire', 0.12, 0.34, 0.67, fireMat, [-3.75, 1.08, -3.79], scene, 10);
fire.scale.set(1, 0.75, 0.35);
const fireplaceLight = new THREE.PointLight(0xff9a49, 15, 5, 2);
fireplaceLight.position.set(-3.7, 1.4, -3.15);
scene.add(fireplaceLight);

// Kitchen
const cabinet = mat(0x536257, 0.65);
const countertop = mat(0xb9a78b, 0.32, 0.03);
box('kitchen counter', 4.15, 0.17, 0.75, countertop, [2.65, 1.05, -3.15], scene);
for (const x of [0.78, 1.72, 2.66, 3.6, 4.52]) {
  box('cabinet', 0.86, 0.8, 0.67, cabinet, [x, 0.49, -3.18], scene);
}
box('stove', 0.95, 0.09, 0.66, mat(0x303b39, 0.3, 0.28), [3.95, 1.18, -3.15], scene);
const kettle = sphere('kettle', 0.31, mat(0x8d9a8c, 0.2, 0.3), [3.92, 1.61, -3.14], [1, 0.78, 1]);
cyl('kettle lid', 0.18, 0.24, 0.08, brass, [3.92, 1.87, -3.14], scene);

// Collectible props
cyl('favorite mug', 0.145, 0.12, 0.24, mat(0xb7674e, 0.2, 0.08), [-1.45, 1.11, -0.12], scene, 24);
cyl('tea tin', 0.13, 0.14, 0.35, mat(0x9baf9c, 0.18), [2.08, 1.39, -3.05], scene, 24);
cyl('tea contents', 0.105, 0.12, 0.26, mat(0x5d705e, 0.7), [2.08, 1.37, -3.05], scene, 24);
cyl('honey jar', 0.13, 0.14, 0.35, mat(0x9baf9c, 0.18), [2.56, 1.39, -3.05], scene, 24);
cyl('honey contents', 0.105, 0.12, 0.26, mat(0xd39844, 0.7), [2.56, 1.37, -3.05], scene, 24);

// Reading nook
const nookRug = box('nook rug', 2.5, 0.04, 2.25, mat(0x758578, 1), [2.72, 0.17, 1.42], scene);
const chair = new THREE.Group();
chair.position.set(2.82, 0, 1.45);
chair.rotation.y = -0.35;
scene.add(chair);
box('chair seat', 1.22, 0.3, 1.05, fabric, [0, 0.64, 0], chair);
box('chair back', 1.22, 1.3, 0.28, fabric, [0, 1.2, -0.4], chair);
for (const x of [-0.61, 0.61]) box('chair arm', 0.22, 0.66, 1.05, fabric, [x, 0.79, 0.05], chair);
cyl('side table top', 0.49, 0.49, 0.12, warmWood, [4.15, 0.84, 1.56], scene);
cyl('side table pedestal', 0.1, 0.14, 0.72, darkWood, [4.15, 0.46, 1.56], scene);

// Bookcase
box('bookcase', 0.45, 2.35, 2.8, darkWood, [4.48, 1.25, -0.2], scene);
for (const y of [0.35, 0.92, 1.5, 2.08]) box('bookcase shelf', 0.53, 0.09, 2.82, warmWood, [4.38, y, -0.2], scene);

// Garden and puddles
const worldMat = mat(0x25383a, 0.9);
for (const [x, z, s] of [[-7.1, -2.5, 1.45], [7.5, -1.7, 1.55], [-8.3, 5.5, 1.1], [7.3, 6.8, 1.3]]) {
  cyl('tree trunk', 0.17 * s, 0.29 * s, 2.4 * s, mat(0x443c32, 0.98), [x, 1.2 * s, z], scene, 10);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    sphere('tree canopy', 0.86 * s, mat(i % 2 ? 0x3c5b4b : 0x50684f, 0.95), [x + Math.cos(a) * 0.56 * s, (2.1 + (i % 3) * 0.52) * s, z + Math.sin(a) * 0.48 * s], [1.08, 1.05, 0.94]);
  }
}
for (let i = 0; i < 12; i++) {
  const x = -9.5 + (i * 1.17) % 19;
  const z = 5.8 + Math.sin(i * 2.8) * 1.5;
  sphere('garden shrub', 0.3, mat(i % 2 ? 0x3c5b4b : 0x50684f, 0.95), [x, 0.23, z], [1.6, 0.7, 1.2]);
}
for (const [x, z, s] of [[-4.9, 6.2, 1], [4.4, 6.4, 0.7], [1.7, 6.65, 1.55]]) {
  const water = new THREE.Mesh(new THREE.CircleGeometry(s, 24), new THREE.MeshPhysicalMaterial({
    color: 0x526c70, metalness: 0.48, roughness: 0.14, transparent: true, opacity: 0.63, clearcoat: 1
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(x, 0.012, z);
  water.scale.y = 0.48;
  scene.add(water);
}

// Lightweight rain particles
const rainCount = 1800;
const rainPositions = new Float32Array(rainCount * 3);
for (let i = 0; i < rainCount; i++) {
  rainPositions[i * 3] = (Math.random() - 0.5) * 34;
  rainPositions[i * 3 + 1] = Math.random() * 16;
  rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 30 + 1;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainMat = new THREE.PointsMaterial({ color: 0xa9c9ca, size: 0.025, transparent: true, opacity: 0.5 });
const rain = new THREE.Points(rainGeo, rainMat);
scene.add(rain);

// Steam
const steamGeo = new THREE.BufferGeometry();
steamGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.08, 0.35, 0, -0.06, 0.7, 0], 3));
const steamMat = new THREE.PointsMaterial({ color: 0xe4dcc2, size: 0.09, transparent: true, opacity: 0.32, depthWrite: false });
const steam = new THREE.Points(steamGeo, steamMat);
steam.position.set(3.92, 1.94, -3.14);
steam.visible = false;
scene.add(steam);

// Player
const player = new THREE.Group();
scene.add(player);
player.position.set(0, 0, 3.65);
const playerMat = mat(0x8c6650, 0.88);
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.29, 0.64, 4, 8), playerMat);
body.position.y = 0.78;
body.castShadow = true;
player.add(body);
const head = sphere('traveler face', 0.25, mat(0xd3a57d, 0.83), [0, 1.48, 0], [0.9, 1.04, 0.92], player);
const hat = cyl('knit cap', 0.27, 0.32, 0.2, mat(0x637b70, 0.95), [0, 1.7, 0], player, 16);
sphere('cap pom', 0.07, cream, [0, 1.83, 0], [1, 1, 1], player);
const legs = [];
for (const x of [-0.14, 0.14]) {
  legs.push(cyl('trouser leg', 0.105, 0.12, 0.43, mat(0x534b43, 0.91), [x, 0.28, 0], player, 10));
}
// Keep the traveler as a movement anchor; the camera now occupies their eyes.
player.visible = false;

// Quest data
const goals = { mug: false, tea: false, honey: false, brewed: false, rested: false };
const makeMarker = (x, z) => {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.018, 6, 24), new THREE.MeshBasicMaterial({ color: 0xe4b975, transparent: true, opacity: 0.72 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.215, z);
  ring.visible = false;
  scene.add(ring);
  return ring;
};
const actions = [
  { id: 'mug', label: 'Pick up your favorite mug', position: new THREE.Vector3(-1.45, 0, -0.12), marker: makeMarker(-1.45, -0.12) },
  { id: 'tea', label: 'Choose a tea from the tin', position: new THREE.Vector3(2.08, 0, -3.05), marker: makeMarker(2.08, -3.05) },
  { id: 'honey', label: 'Take a little honey', position: new THREE.Vector3(2.56, 0, -3.05), marker: makeMarker(2.56, -3.05) },
  { id: 'brew', label: 'Brew your tea at the kettle', position: new THREE.Vector3(3.92, 0, -3.12), marker: makeMarker(3.92, -3.12) },
  { id: 'rest', label: 'Settle into the armchair', position: new THREE.Vector3(2.82, 0, 1.45), marker: makeMarker(2.82, 1.45) }
];

// UI and gameplay
const keys = Object.create(null);
const touchDirs = new Set();
let started = false;
let completed = false;
let warmLights = true;
let soundEnabled = true;
let audioContext = null;
let rainGain = null;
let nearestAction = null;
let walkPhase = 0;

const intro = $('#intro');
const quest = $('#quest');
const hint = $('#hint');
const toast = $('#toast');
const finishCard = $('#finishCard');
const loading = $('#loading');

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function updateQuest() {
  const count = ['mug', 'tea', 'honey'].filter(id => goals[id]).length;
  $('#progress').textContent = `${count} / 3`;
  document.querySelectorAll('.check-row').forEach(row => row.classList.toggle('done', goals[row.dataset.item]));
  $('#questTitle').textContent = completed ? 'The evening is yours' : count === 3 ? (goals.brewed ? 'Find one quiet moment' : 'Put the kettle on') : 'Gather a little comfort';
}

function makeRainAmbience() {
  if (audioContext) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error('Web Audio is unavailable');
    audioContext = new AudioContextClass();
    const length = audioContext.sampleRate * 2;
    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      last = last * 0.985 + (Math.random() * 2 - 1) * 0.015;
      data[i] = last * 1.7;
    }
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    rainGain = audioContext.createGain();
    rainGain.gain.value = soundEnabled ? 0.06 : 0;
    source.connect(rainGain).connect(audioContext.destination);
    source.start();
  } catch (error) {
    console.warn('Rain ambience is unavailable; continuing without audio.', error);
    soundEnabled = false;
    $('#soundButton').classList.remove('active');
  }
}

function chime() {
  if (!soundEnabled) return;
  makeRainAmbience();
  if (!audioContext) return;
  if (audioContext.state === 'suspended') audioContext.resume();
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  osc.type = 'sine';
  osc.frequency.value = 659.25;
  gain.gain.setValueAtTime(0.035, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
  osc.connect(gain).connect(audioContext.destination);
  osc.start(now);
  osc.stop(now + 0.85);
}

function interact() {
  if (!started || !nearestAction || completed) return;
  const action = nearestAction;
  if (action.id === 'mug' && !goals.mug) {
    goals.mug = true;
    action.marker.visible = false;
    showToast('Favorite mug tucked safely away');
  } else if (action.id === 'tea' && !goals.tea) {
    goals.tea = true;
    action.marker.visible = false;
    showToast('A soft herbal tea collected');
  } else if (action.id === 'honey' && !goals.honey) {
    goals.honey = true;
    action.marker.visible = false;
    showToast('A spoonful of honey saved');
  } else if (action.id === 'brew') {
    if (!goals.mug || !goals.tea || !goals.honey) {
      showToast('Gather the mug, tea, and honey first');
      return;
    }
    if (!goals.brewed) {
      goals.brewed = true;
      action.marker.visible = false;
      steam.visible = true;
      showToast('The kettle hums—your tea is ready');
    }
  } else if (action.id === 'rest') {
    if (!goals.brewed) {
      showToast('The tea will be nicer while it is warm');
      return;
    }
    goals.rested = true;
    completed = true;
    action.marker.visible = false;
    finishCard.classList.add('show');
    quest.classList.add('complete');
  }
  updateQuest();
  chime();
}

function resetView() {
  yaw = 0;
  pitch = -0.035;
  camera.position.set(player.position.x, 1.62, player.position.z);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
}

function resetGame() {
  Object.keys(goals).forEach(key => goals[key] = false);
  completed = false;
  player.position.set(0, 0, 3.65);
  player.rotation.set(0, 0, 0);
  steam.visible = false;
  finishCard.classList.remove('show');
  quest.classList.remove('complete');
  actions.forEach(action => action.marker.visible = false);
  updateQuest();
  resetView();
}

$('#startButton').addEventListener('click', () => {
  if (started) return;
  started = true;
  document.body.classList.add('playing');
  makeRainAmbience();
  chime();
});

$('#soundButton').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  if (soundEnabled) makeRainAmbience();
  if (rainGain) rainGain.gain.setTargetAtTime(soundEnabled ? 0.06 : 0, audioContext.currentTime, 0.08);
  $('#soundButton').classList.toggle('active', soundEnabled);
  showToast(soundEnabled ? 'Rain ambience on' : 'Rain ambience muted');
});

$('#lightButton').addEventListener('click', () => {
  warmLights = !warmLights;
  fireplaceLight.intensity = warmLights ? 15 : 5;
  moon.intensity = warmLights ? 1.8 : 0.9;
  renderer.toneMappingExposure = warmLights ? 1.12 : 0.82;
  $('#lightButton').classList.toggle('active', warmLights);
});

$('#resetButton').addEventListener('click', resetView);
$('#playAgain').addEventListener('click', resetGame);

window.addEventListener('keydown', event => {
  keys[event.code] = true;
  if (event.code === 'KeyE') interact();
  if (event.code.startsWith('Arrow')) event.preventDefault();
});
window.addEventListener('keyup', event => { keys[event.code] = false; });

$('#interactButton').addEventListener('pointerdown', event => {
  event.preventDefault();
  interact();
});

for (const button of document.querySelectorAll('#mobilePad button')) {
  const dir = button.dataset.dir;
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touchDirs.add(dir);
  });
  const end = event => {
    event.preventDefault();
    touchDirs.delete(dir);
  };
  button.addEventListener('pointerup', end);
  button.addEventListener('pointercancel', end);
  button.addEventListener('lostpointercapture', end);
}

let lookPointerId = null;
let lastLookX = 0;
let lastLookY = 0;
canvas.addEventListener('pointerdown', event => {
  if (!started || event.button > 0) return;
  lookPointerId = event.pointerId;
  lastLookX = event.clientX;
  lastLookY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (event.pointerId !== lookPointerId) return;
  const sensitivity = event.pointerType === 'touch' ? 0.006 : 0.004;
  yaw -= (event.clientX - lastLookX) * sensitivity;
  pitch = THREE.MathUtils.clamp(pitch - (event.clientY - lastLookY) * sensitivity, -1.2, 1.05);
  lastLookX = event.clientX;
  lastLookY = event.clientY;
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
});
const stopLooking = event => {
  if (event.pointerId === lookPointerId) lookPointerId = null;
};
canvas.addEventListener('pointerup', stopLooking);
canvas.addEventListener('pointercancel', stopLooking);

function nearestInteractions() {
  nearestAction = null;
  let nearestDistance = 1.55;
  for (const action of actions) {
    if ((action.id === 'mug' && goals.mug) || (action.id === 'tea' && goals.tea) ||
        (action.id === 'honey' && goals.honey) || (action.id === 'brew' && goals.brewed) ||
        (action.id === 'rest' && goals.rested)) continue;
    const distance = player.position.distanceTo(action.position);
    action.marker.visible = distance < 2.15;
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestAction = action;
    }
  }
  if (nearestAction) {
    hint.querySelector('span').textContent = nearestAction.label;
    hint.classList.add('show');
  } else {
    hint.classList.remove('show');
  }
}

function updateLocation() {
  const p = player.position;
  let label = 'THE LITTLE HOUSE';
  if (p.z < -2.5) label = 'THE KITCHEN';
  else if (p.z > 2.5) label = 'THE OPEN FRONT';
  else if (p.x < -2.7) label = 'THE HEARTH';
  else if (p.x > 2.3) label = 'THE READING NOOK';
  else label = 'THE LIVING ROOM';
  $('#locationLabel').textContent = label;
}

const clock = $('#clock');
const clock3 = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock3.getDelta(), 0.05);
  elapsed += dt;

  const rainArray = rain.geometry.attributes.position.array;
  for (let i = 1; i < rainArray.length; i += 3) {
    rainArray[i] -= dt * 8;
    if (rainArray[i] < 0) rainArray[i] = 16;
  }
  rain.geometry.attributes.position.needsUpdate = true;
  fire.scale.y = 0.75 + Math.sin(elapsed * 8) * 0.09;

  if (started && !completed) {
    let forward = (keys.KeyW || keys.ArrowUp || touchDirs.has('up') ? 1 : 0) - (keys.KeyS || keys.ArrowDown || touchDirs.has('down') ? 1 : 0);
    let right = (keys.KeyD || keys.ArrowRight || touchDirs.has('right') ? 1 : 0) - (keys.KeyA || keys.ArrowLeft || touchDirs.has('left') ? 1 : 0);
    const moving = forward !== 0 || right !== 0;
    if (moving) {
      const cameraForward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const cameraRight = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const move = new THREE.Vector3();
      move.addScaledVector(cameraForward, forward).addScaledVector(cameraRight, right);
      move.normalize().multiplyScalar(dt * 2.25);
      player.position.add(move);
      player.position.x = THREE.MathUtils.clamp(player.position.x, -4.35, 4.35);
      player.position.z = THREE.MathUtils.clamp(player.position.z, -4.05, 4.05);
      player.rotation.y = Math.atan2(move.x, move.z);
      camera.position.set(player.position.x, 1.62, player.position.z);
      walkPhase += dt * 6;
      legs[0].rotation.x = Math.sin(walkPhase) * 0.38;
      legs[1].rotation.x = -Math.sin(walkPhase) * 0.38;
    }
    body.position.y = 0.78 + (moving ? Math.abs(Math.sin(walkPhase * 8)) * 0.025 : 0);
    nearestInteractions();
    updateLocation();
  }

  const minutes = 24 + Math.floor((elapsed / 5) % 36);
  const hour = 7 + Math.floor(minutes / 60);
  clock.textContent = `${hour}:${String(minutes % 60).padStart(2, '0')} PM`;
  for (const action of actions) {
    if (action.marker.visible) {
      action.marker.rotation.z += dt * 0.55;
      action.marker.material.opacity = 0.55 + Math.sin(elapsed * 3) * 0.18;
    }
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
});

window.addEventListener('load', () => {
  setTimeout(() => loading.classList.add('hidden'), 120);
});

updateQuest();
$('#soundButton').classList.add('active');
resetView();
animate();
