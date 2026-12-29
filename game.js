
// Player movement, interactions, ambience, and UI state.
const keys = Object.create(null);
const pressed = new Set();
const touchDirs = new Set();
let started = false;
let completed = false;
let warmLights = true;
let soundEnabled = true;
let audioContext = null;
let rainGain = null;
let rainSource = null;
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
  document.querySelectorAll('.check-row').forEach(row => {
    row.classList.toggle('done', goals[row.dataset.item]);
  });
  if (count === 3 && !goals.brewed) {
    $('#questTitle').textContent = 'Put the kettle on';
  } else if (count === 3 && goals.brewed && !goals.rested) {
    $('#questTitle').textContent = 'Find one quiet moment';
  } else if (completed) {
    $('#questTitle').textContent = 'The evening is yours';
  }
}

function makeRainAmbience() {
  if (audioContext) return;
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const bufferSize = audioContext.sampleRate * 2;
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.985 + white * 0.015;
    data[i] = last * 1.7;
  }
  rainSource = audioContext.createBufferSource();
  rainSource.buffer = buffer;
  rainSource.loop = true;
  rainGain = audioContext.createGain();
  rainGain.gain.value = soundEnabled ? 0.08 : 0;
  rainSource.connect(rainGain).connect(audioContext.destination);
  rainSource.start();
}

function toggleRain() {
  soundEnabled = !soundEnabled;
  if (soundEnabled) makeRainAmbience();
  if (audioContext?.state === 'suspended') audioContext.resume();
  if (rainGain) rainGain.gain.setTargetAtTime(soundEnabled ? 0.08 : 0, audioContext.currentTime, 0.08);
  $('#soundButton').classList.toggle('active', soundEnabled);
  showToast(soundEnabled ? 'Rain ambience on' : 'Rain ambience muted');
}

function chime() {
  if (!soundEnabled) return;
  makeRainAmbience();
  if (audioContext.state === 'suspended') audioContext.resume();
  const now = audioContext.currentTime;
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, now + i * 0.12);
    gain.gain.linearRampToValueAtTime(0.035, now + i * 0.12 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.8);
    osc.connect(gain).connect(audioContext.destination);
    osc.start(now + i * 0.12);
    osc.stop(now + i * 0.12 + 0.85);
  });
}

function interact() {
  if (!started || !nearestAction || completed) return;
  const action = nearestAction;
  const collected = ['mug', 'tea', 'honey'].filter(id => goals[id]).length;

  if (action.id === 'mug' && !goals.mug) {
    goals.mug = true;
    action.marker.visible = false;
    showToast('Favorite mug tucked safely away');
  } else if (action.id === 'tea' && !goals.tea) {
    if (collected === 0) showToast('The tea smells warm and familiar');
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
      showToast('The kettle hums—your tea is ready');
      steam.visible = true;
    }
  } else if (action.id === 'rest') {
    if (!goals.brewed) {
      showToast('The tea will be nicer while it is warm');
      return;
    }
    if (!goals.rested) {
      goals.rested = true;
      completed = true;
      action.marker.visible = false;
      finishCard.classList.add('show');
      quest.classList.add('complete');
      showToast('Evening, settled');
    }
  }
  updateQuest();
  chime();
}

function resetView() {
  camera.position.set(11.8, 12.5, 15.5);
  controls.target.set(0, 1.25, 0);
  controls.update();
  showToast('View reset');
}

function resetGame() {
  Object.keys(goals).forEach(key => goals[key] = false);
  completed = false;
  player.position.set(0, 0, 3.65);
  player.rotation.y = Math.PI;
  finishCard.classList.remove('show');
  quest.classList.remove('complete');
  actions.forEach(action => action.marker.visible = false);
  updateQuest();
  resetView();
  showToast('A fresh little evening');
}

$('#startButton').addEventListener('click', () => {
  started = true;
  intro.classList.add('hidden');
  quest.classList.add('visible');
  makeRainAmbience();
  if (audioContext?.state === 'suspended') audioContext.resume();
  chime();
});

$('#soundButton').addEventListener('click', toggleRain);
$('#lightButton').addEventListener('click', () => {
  warmLights = !warmLights;
  lights.forEach((light, i) => {
    if (i === 0) return;
    light.intensity *= warmLights ? 1.35 : 0.74;
  });
  moon.intensity = warmLights ? 2.15 : 1.05;
  $('#lightButton').classList.toggle('active', warmLights);
  renderer.toneMappingExposure = warmLights ? 1.18 : 0.88;
  showToast(warmLights ? 'Warm lights restored' : 'A softer evening');
});
$('#resetButton').addEventListener('click', resetView);
$('#playAgain').addEventListener('click', resetGame);

window.addEventListener('keydown', event => {
  keys[event.code] = true;
  if (event.code === 'KeyE' && !pressed.has(event.code)) {
    pressed.add(event.code);
    interact();
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) event.prevent
Default?.();
});
window.addEventListener('keyup', event => {
  keys[event.code] = false;
  pressed.delete(event.code);
});

for (const button of document.querySelectorAll('#mobilePad button')) {
  const dir = button.dataset.dir;
  const start = event => {
    event.preventDefault();
    touchDirs.add(dir);
  };
  const end = event => {
    event.preventDefault();
    touchDirs.delete(dir);
  };
  button.addEventListener('pointerdown', start);
  button.addEventListener('pointerup', end);
  button.addEventListener('pointercancel', end);
  button.addEventListener('pointerleave', end);
}

function nearestInteractions() {
  nearestAction = null;
  let nearestDistance = 1.55;
  for (const action of actions) {
    if ((action.id === 'mug' && goals.mug) || (action.id === 'tea' && goals.tea) ||
        (action.id === 'honey' && goals.honey) || (action.id === 'brew' && goals.brewed) ||
        (action.id === 'rest' && goals.rested)) continue;

    if (action.id === 'brew' && (!goals.mug || !goals.tea || !goals.honey)) continue;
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
function updateClock(elapsed) {
  const minutes = 24 + Math.floor((elapsed / 5) % 36);
  const hour = 7 + Math.floor(minutes / 60);
  const minute = minutes % 60;
  clock.textContent = `${hour}:${String(minute).padStart(2, '0')} PM`;
}

function animatePlayer(dt, moving) {
  if (!moving) {
    walkPhase += dt * 0.5;
    legs.forEach((leg, i) => leg.rotation.x *= 0.86);
  }
  body.position.y = 0.78 + (moving ? Math.abs(Math.sin(walkPhase * 8)) * 0.025 : 0);
  head.rotation.z = moving ? Math.sin(walkPhase * 4) * 0.025 : 0;
}

const clock3 = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock3.getDelta(), 0.05);
  elapsed += dt;
  rainMat.uniforms.time.value = elapsed;
  steamMat.uniforms.time.value = elapsed;
  fireMat.emissive = fireMat.emissive || new THREE.Color();
  fire.scale.y = .75 + Math.sin(elapsed * 8) * .09;
  fire.rotation.y += dt * 1.4;
  candleFlame.scale.y = 1.4 + Math.sin(elapsed * 7) * .18;

  if (started && !completed) {
    let forward = 0;
    let right = 0;
    if (keys.KeyW || keys.ArrowUp || touchDirs.has('up')) forward += 1;
    if (keys.KeyS || keys.ArrowDown || touchDirs.has('down')) forward -= 1;
    if (keys.KeyD || keys.ArrowRight || touchDirs.has('right')) right += 1;
    if (keys.KeyA || keys.ArrowLeft || touchDirs.has('left')) right -= 1;

    const moving = forward !== 0 || right !== 0;
    if (moving) {
      const cameraForward = new THREE.Vector3();
      camera.getWorldDirection(cameraForward);
      cameraForward.y = 0;
      cameraForward.normalize();
      const cameraRight = new THREE.Vector3().crossVectors(cameraForward, camera.up).normalize();
      const move = new THREE.Vector3();
      move.addScaledVector(cameraForward, forward);
      move.addScaledVector(cameraRight, right);
      move.normalize().multiplyScalar(dt * 2.25);
      const next = player.position.clone().add(move);
      next.x = THREE.MathUtils.clamp(next.x, -4.35, 4.35);
      next.z = THREE.MathUtils.clamp(next.z, -4.05, 4.05);
      player.position.copy(next);
      player.rotation.y = Math.atan2(move.x, move.z);
      walkPhase += dt * 6;
      legs[0].rotation.x = Math.sin(walkPhase) * .38;
      legs[1].rotation.x = -Math.sin(walkPhase) * .38;

      const targetCamera = player.position.clone().add(new THREE.Vector3(8.5, 7.8, 10.2));
      camera.position.lerp(targetCamera, 1 - Math.pow(.001, dt));
      controls.target.lerp(player.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 1 - Math.pow(.001, dt));
    }
    animatePlayer(dt, moving);
    nearestInteractions();
    updateLocation();
  } else {
    animatePlayer(dt, false);
  }

  for (const action of actions) {
    if (action.marker.visible) {
      action.marker.rotation.z += dt * 0.55;
      action.marker.material.opacity = 0.55 + Math.sin(elapsed * 3) * 0.18;
    }
  }

  updateClock(elapsed);
  controls.update();
  composer.render();
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  composer.setSize(innerWidth, innerHeight);
  ssao.setSize(innerWidth, innerHeight);
  bloom.setSize(innerWidth, innerHeight);
});

window.addEventListener('load', () => {
  setTimeout(() => loading.classList.add('hidden'), 450);
});
updateQuest();
$('#soundButton').classList.add('active');
resetView();
animate();
