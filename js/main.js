const startButton = document.querySelector("#start-button");
const startNote = document.querySelector("#start-note");
const titleScreen = document.querySelector(".title-screen");
const gameCanvas = document.querySelector("#game-canvas");
const objectiveProgress = document.querySelector("#objective-progress");
const objectiveInstruction = document.querySelector("#objective-instruction");
const objectiveChecklist = document.querySelector("#objective-checklist");
const levelComplete = document.querySelector("#level-complete");
const pauseOverlay = document.querySelector("#pause-overlay");
const replayButton = document.querySelector("#replay-button");
const levelSelectButton = document.querySelector("#level-select-button");
const levelTwoButton = document.querySelector("#start-level-2-button");
const levelNumber = document.querySelector("#level-number");
const completeLabel = document.querySelector("#complete-label");
const completeTitle = document.querySelector("#complete-title");
const completeDescription = document.querySelector("#complete-description");
const gameArea = document.querySelector("#game-area");
const soundToggleButtons = document.querySelectorAll(".sound-toggle");
const context = gameCanvas.getContext("2d");

startButton.addEventListener("click", () => startLevel(1));
levelTwoButton.addEventListener("click", () => startLevel(2));
replayButton.addEventListener("click", () => startLevel(currentLevel));
levelSelectButton.addEventListener("click", returnToLevelSelect);
soundToggleButtons.forEach((button) => {
  button.addEventListener("click", toggleSound);
});

const keysPressed = new Set();
const player = {
  x: 0,
  y: 0,
  radius: 16,
  speed: 240,
  directionX: 1,
  directionY: 0
};

const playerSpriteExtents = {
  top: 20,
  bottom: 26.5
};

const mirror = {
  x: 0,
  y: 0,
  angle: 0,
  rotationSpeed: 1.6
};

const sun = {
  x: 0,
  y: 0,
  radius: 17
};

const energyCollectors = [
  {
    x: 0,
    y: 0,
    radius: 17,
    speedX: 48,
    speedY: 32,
    isLit: false,
    activatedAt: 0
  },
  {
    x: 0,
    y: 0,
    radius: 17,
    speedX: -39,
    speedY: 43,
    isLit: false,
    activatedAt: 0
  },
  {
    x: 0,
    y: 0,
    radius: 17,
    speedX: 72,
    speedY: -61,
    isLit: false,
    activatedAt: 0
  },
  {
    x: 0,
    y: 0,
    radius: 17,
    speedX: -68,
    speedY: -74,
    isLit: false,
    activatedAt: 0
  }
];

const batteries = [
  { level: 100 },
  { level: 100 }
];

const geysers = [
  {
    x: 0,
    y: 0,
    dangerRadius: 0,
    phase: "idle",
    timeLeft: 3.5,
    warningDuration: 3,
    eruptionDuration: 2.5,
    cycleDuration: 14
  },
  {
    x: 0,
    y: 0,
    dangerRadius: 0,
    phase: "idle",
    timeLeft: 8.5,
    warningDuration: 3,
    eruptionDuration: 2.5,
    cycleDuration: 14
  },
  {
    x: 0,
    y: 0,
    dangerRadius: 0,
    phase: "idle",
    timeLeft: 9.5,
    warningDuration: 3,
    eruptionDuration: 2.5,
    cycleDuration: 16
  },
  {
    x: 0,
    y: 0,
    dangerRadius: 0,
    phase: "idle",
    timeLeft: 13,
    warningDuration: 3,
    eruptionDuration: 2.5,
    cycleDuration: 16
  }
];

const dashDrainRate = 36;
const batteryRechargeRate = 14;
const dashSpeedMultiplier = 2.5;
const lowBatteryThreshold = 25;
const eruptionSlowdownMultiplier = 0.45;
const levelObjectives = {
  1: {
    name: "GUIDED STARTER",
    objectives: ["Move", "Turn mirror", "Guide sunlight", "Dash"],
    movementDistance: 110,
    collectorCount: 2,
    instructions: [
      "Use WASD or the arrow keys to move around the valley. Move a short distance to complete this step.",
      "Press Q or E to turn the mirror and change the reflected beam's direction.",
      "Aim the reflected beam at both moving collectors. Each must glow at least once",
      "Hold Shift to dash. Both batteries power your dash and recharge when you release it."
    ]
  },
  2: {
    name: "GEYSER GAUNTLET",
    objectives: ["Explore", "Turn mirror", "Guide sunlight", "Dash the eruption"],
    movementDistance: 260,
    collectorCount: 4,
    instructions: [
      "Cross the basin with WASD or the arrow keys. Watch the geysers: warning rings appear before they erupt.",
      "Press Q or E to turn the mirror and sweep the reflected beam across the basin.",
      "Aim the reflected beam at all four faster-moving collectors. Each must glow at least once",
      "When a geyser erupts and its danger ring is active, hold Shift to dash through the ring."
    ]
  }
};

let canvasWidth = 0;
let canvasHeight = 0;
let canvasDisplayWidth = 0;
let canvasDisplayHeight = 0;
let previousFrameTime = 0;
let dashBlockedUntilRelease = false;
let currentLevel = 1;
let totalMovementDistance = 0;
let objectiveStage = 0;
let mirrorWasRotated = false;
let dashWasUsed = false;
let dashedThroughGeyser = false;
let gameCompleted = false;
let gamePaused = false;
let gameFrameRequest = null;
const activatedCollectors = new Set();
let collectorActivationNotice = "";
let collectorActivationNoticeTimeout = null;
let soundEnabled = true;
let audioUnavailable = false;
let audioContext = null;
let masterGain = null;
let musicGain = null;
let effectsGain = null;
let peakCompressor = null;
let musicTimer = null;
let musicStep = 0;
let footstepCountdown = 0;
let lastCollectorSoundAt = -Infinity;
let lastMirrorSoundAt = -Infinity;
let lastDashSoundAt = -Infinity;
let lastGeyserWarningSoundAt = -Infinity;
let lastGeyserEruptionSoundAt = -Infinity;
const activeVoices = new Set();

function updateSoundToggleButtons() {
  soundToggleButtons.forEach((button) => {
    button.textContent = audioUnavailable
      ? "Sound unavailable"
      : `Sound: ${soundEnabled ? "ON" : "OFF"}`;
    button.setAttribute("aria-pressed", String(soundEnabled && !audioUnavailable));
    button.disabled = audioUnavailable;
  });
}

function stopMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}

function stopActiveVoices() {
  activeVoices.forEach((voice) => {
    voice.oscillator.onended = null;
    voice.oscillator.stop();
    voice.oscillator.disconnect();
    voice.gain.disconnect();
  });
  activeVoices.clear();
}

function handleAudioUnavailable() {
  audioUnavailable = true;
  soundEnabled = false;
  stopMusic();
  if (masterGain && audioContext) {
    const now = audioContext.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.value = 0;
    masterGain.gain.setValueAtTime(0, now);
  }
  stopActiveVoices();
  updateSoundToggleButtons();
}

function playTone(startFrequency, endFrequency, duration, volume, waveform, delay, bus = "effects") {
  if (gamePaused || !soundEnabled || !audioContext || !masterGain || audioContext.state !== "running") return;

  const startTime = audioContext.currentTime + (delay || 0);
  const destinationGain = bus === "music" ? musicGain : effectsGain;
  if (!destinationGain) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const voice = { oscillator, gain };
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(startFrequency, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(gain);
  gain.connect(destinationGain);
  oscillator.onended = () => {
    activeVoices.delete(voice);
    oscillator.disconnect();
    gain.disconnect();
  };
  activeVoices.add(voice);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function playAmbientMusicStep() {
  if (gamePaused || !soundEnabled) return;
  const levelOneNotes = [196, 220, 261.63, 293.66, 261.63, 220, 174.61, 196];
  const levelTwoNotes = [146.83, 174.61, 220, 246.94, 220, 174.61, 130.81, 146.83];
  const notes = currentLevel === 2 ? levelTwoNotes : levelOneNotes;
  const frequency = notes[musicStep % notes.length];
  playTone(frequency, frequency * 0.99, 1.05, 0.24, "sine", 0, "music");
  playTone(frequency * 1.5, frequency * 1.48, 0.9, 0.08, "sine", 0.1, "music");
  musicStep += 1;
}

function startMusic() {
  if (gamePaused || !soundEnabled || musicTimer !== null) return;
  musicStep = 0;
  playAmbientMusicStep();
  musicTimer = window.setInterval(playAmbientMusicStep, 1450);
}

function activateSound() {
  if (
    gamePaused ||
    !soundEnabled ||
    audioUnavailable ||
    !titleScreen.classList.contains("is-playing")
  ) return;

  if (!audioContext) {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      handleAudioUnavailable();
      return;
    }

    audioContext = new AudioContextConstructor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.55;
    musicGain = audioContext.createGain();
    musicGain.gain.value = 0.72;
    effectsGain = audioContext.createGain();
    effectsGain.gain.value = 0.85;
    peakCompressor = audioContext.createDynamicsCompressor();
    peakCompressor.threshold.value = -9;
    peakCompressor.knee.value = 6;
    peakCompressor.ratio.value = 12;
    peakCompressor.attack.value = 0.003;
    peakCompressor.release.value = 0.15;
    musicGain.connect(masterGain);
    effectsGain.connect(masterGain);
    masterGain.connect(peakCompressor);
    peakCompressor.connect(audioContext.destination);
  }

  audioContext.resume().then(() => {
    if (soundEnabled && !gamePaused && titleScreen.classList.contains("is-playing")) {
      startMusic();
    } else {
      stopMusic();
      stopActiveVoices();
      return audioContext.suspend();
    }
  }).catch(handleAudioUnavailable);
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  updateSoundToggleButtons();

  if (!soundEnabled) {
    stopMusic();
    if (masterGain && audioContext) {
      const now = audioContext.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.value = 0;
      masterGain.gain.setValueAtTime(0, now);
    }
    stopActiveVoices();
    if (audioContext && audioContext.state !== "closed") {
      audioContext.suspend().catch(handleAudioUnavailable);
    }
  } else {
    if (masterGain && audioContext) {
      const now = audioContext.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.value = 0.55;
      masterGain.gain.setValueAtTime(0.55, now);
    }
    activateSound();
  }
}

function pauseGame() {
  if (gamePaused || gameCompleted) return;

  gamePaused = true;
  dashBlockedUntilRelease = keysPressed.has("shift");
  keysPressed.clear();
  player.isDashing = false;
  footstepCountdown = 0;
  previousFrameTime = 0;
  pauseOverlay.hidden = false;

  if (gameFrameRequest !== null) {
    cancelAnimationFrame(gameFrameRequest);
    gameFrameRequest = null;
  }

  stopMusic();
  stopActiveVoices();
  if (audioContext && audioContext.state !== "closed") {
    audioContext.suspend().catch(handleAudioUnavailable);
  }
}

function resumeGame() {
  if (!gamePaused || gameCompleted) return;

  gamePaused = false;
  pauseOverlay.hidden = true;
  previousFrameTime = 0;
  if (soundEnabled) activateSound();
  gameFrameRequest = requestAnimationFrame(updateGame);
}

function togglePause() {
  if (gamePaused) {
    resumeGame();
  } else {
    pauseGame();
  }
}

function playFootstepSound() {
  playTone(220, 130, 0.14, 0.25, "triangle", 0);
}

function playMirrorSound(key) {
  const now = audioContext ? audioContext.currentTime : 0;
  if (now - lastMirrorSoundAt < 0.12) return;
  lastMirrorSoundAt = now;
  const frequency = key === "q" ? 420 : 520;
  playTone(frequency, frequency * 1.2, 0.12, 0.055, "sine", 0);
}

function playCollectorSound() {
  const now = audioContext ? audioContext.currentTime : 0;
  if (now - lastCollectorSoundAt < 0.22) return;
  lastCollectorSoundAt = now;
  playTone(720, 980, 0.2, 0.24, "sine", 0);
  playTone(960, 1180, 0.18, 0.12, "sine", 0.1);
}

function playGeyserWarningSound() {
  const now = audioContext ? audioContext.currentTime : 0;
  if (now - lastGeyserWarningSoundAt < 1.4) return;
  lastGeyserWarningSoundAt = now;
  playTone(260, 190, 0.45, 0.28, "triangle", 0);
}

function playGeyserEruptionSound() {
  const now = audioContext ? audioContext.currentTime : 0;
  if (now - lastGeyserEruptionSoundAt < 1.4) return;
  lastGeyserEruptionSoundAt = now;
  playTone(145, 85, 0.7, 0.32, "triangle", 0);
}

function playDashSound() {
  const now = audioContext ? audioContext.currentTime : 0;
  if (now - lastDashSoundAt < 0.28) return;
  lastDashSoundAt = now;
  playTone(520, 170, 0.32, 0.25, "triangle", 0);
}

function playCompletionSound() {
  playTone(523.25, 659.25, 0.32, 0.24, "sine", 0);
  playTone(659.25, 783.99, 0.38, 0.21, "sine", 0.22);
  playTone(783.99, 1046.5, 0.55, 0.22, "sine", 0.48);
}

updateSoundToggleButtons();

function getLevelLayout() {
  if (currentLevel === 2) {
    return {
      mirrorX: 0.53,
      mirrorY: 0.52,
      sunX: 0.08,
      sunY: 0.12,
      playerX: 0.12,
      playerY: 0.84,
      collectors: [
        {
          x: 0.16,
          y: 0.13,
          speedX: 82,
          speedY: 64,
          movementBounds: { minY: 0.04, maxY: 0.22 }
        },
        {
          x: 0.68,
          y: 0.39,
          speedX: -76,
          speedY: 71,
          movementBounds: { minY: 0.3, maxY: 0.48 }
        },
        {
          x: 0.84,
          y: 0.64,
          speedX: 69,
          speedY: -82,
          movementBounds: { minY: 0.56, maxY: 0.72 }
        },
        {
          x: 0.3,
          y: 0.88,
          speedX: -88,
          speedY: -58,
          movementBounds: { minX: 0.23, maxX: 0.97, minY: 0.8, maxY: 0.96 }
        }
      ],
      geysers: [
        { x: 0.28, y: 0.7 },
        { x: 0.73, y: 0.3 },
        { x: 0.74, y: 0.75 },
        { x: 0.31, y: 0.34 }
      ]
    };
  }

  return {
    mirrorX: 0.75,
    mirrorY: 0.68,
    sunX: 0.12,
    sunY: 0.15,
    playerX: 0.5,
    playerY: 0.5,
    collectors: [
      {
        x: 0.34,
        y: 0.18,
        speedX: 48,
        speedY: 32,
        movementBounds: { minY: 0.04, maxY: 0.32 }
      },
      {
        x: 0.36,
        y: 0.805,
        speedX: -39,
        speedY: 43,
        movementBounds: { minY: 0.65, maxY: 0.96 }
      }
    ],
    geysers: [
      { x: 0.26, y: 0.68 },
      { x: 0.69, y: 0.34 }
    ]
  };
}

function getActiveCollectors() {
  return energyCollectors.slice(0, levelObjectives[currentLevel].collectorCount);
}

function getActiveGeysers() {
  return currentLevel === 2 ? geysers : geysers.slice(0, 2);
}

function setLevelPositions() {
  const layout = getLevelLayout();
  mirror.x = canvasWidth * layout.mirrorX;
  mirror.y = canvasHeight * layout.mirrorY;
  sun.x = canvasWidth * layout.sunX;
  sun.y = canvasHeight * layout.sunY;
  player.x = canvasWidth * layout.playerX;
  player.y = canvasHeight * layout.playerY;

  layout.collectors.forEach((position, index) => {
    const collector = energyCollectors[index];
    collector.x = canvasWidth * position.x;
    collector.y = canvasHeight * position.y;
    collector.speedX = position.speedX;
    collector.speedY = position.speedY;
    collector.movementBounds = position.movementBounds;
  });

  const initialGeyserTimes = currentLevel === 2
    ? [3.5, 7, 10.5, 14]
    : [3.5, 8.5];
  layout.geysers.forEach((position, index) => {
    const geyser = geysers[index];
    geyser.x = canvasWidth * position.x;
    geyser.y = canvasHeight * position.y;
    geyser.phase = "idle";
    geyser.timeLeft = initialGeyserTimes[index];
    geyser.warningDuration = 3;
    geyser.eruptionDuration = 3;
    geyser.cycleDuration = currentLevel === 2 ? 16 : 14;
    const largestDangerRadius = currentLevel === 2 ? 110 : 92;
    geyser.dangerRadius = Math.min(largestDangerRadius, canvasWidth * 0.18, canvasHeight * 0.24);
  });

  for (const collector of getActiveCollectors()) {
    keepCollectorInBounds(collector);
  }
  keepPlayerInBounds();
}

function updateObjectiveUi() {
  const objectives = levelObjectives[currentLevel].objectives;
  if (objectiveStage >= objectives.length) {
    objectiveProgress.textContent = "All objectives complete";
    objectiveInstruction.textContent = "You have powered the valley. Well done!";
  } else {
    objectiveProgress.textContent = `Objective ${objectiveStage + 1} of ${objectives.length}`;
    objectiveInstruction.textContent = objectiveStage === 2
      ? `${levelObjectives[currentLevel].instructions[objectiveStage]} (${activatedCollectors.size}/${levelObjectives[currentLevel].collectorCount} lit).`
      : levelObjectives[currentLevel].instructions[objectiveStage];
  }
  if (collectorActivationNotice) {
    objectiveInstruction.textContent = `${collectorActivationNotice} ${objectiveInstruction.textContent}`;
  }
  objectiveChecklist.textContent = objectives
    .map((name, index) => `${index < objectiveStage ? "✓ " : ""}${name}`)
    .join(" · ");
}

function advanceObjectives() {
  const objectives = levelObjectives[currentLevel].objectives;
  const completed = [
    totalMovementDistance >= levelObjectives[currentLevel].movementDistance,
    mirrorWasRotated,
    activatedCollectors.size === getActiveCollectors().length,
    currentLevel === 2 ? dashedThroughGeyser : dashWasUsed
  ];

  const previousStage = objectiveStage;
  while (objectiveStage < completed.length && completed[objectiveStage]) {
    objectiveStage += 1;
  }
  if (objectiveStage !== previousStage) updateObjectiveUi();

  if (objectiveStage === completed.length && !gameCompleted) {
    gameCompleted = true;
    playCompletionSound();
    completeLabel.textContent = `LEVEL ${currentLevel} COMPLETE`;
    completeTitle.textContent = currentLevel === 2 ? "The valley is in balance." : "A bright beginning.";
    completeDescription.textContent = currentLevel === 2
      ? "You lit all four collectors and dashed through an active geyser cycle."
      : "You explored the valley, guided sunlight to both collectors, and powered your dash with both batteries.";
    replayButton.querySelector("span:first-child").textContent = `Replay Level ${currentLevel}`;
    levelComplete.hidden = false;
    replayButton.focus();
  }
}

function startLevel(level) {
  if (gameFrameRequest !== null) cancelAnimationFrame(gameFrameRequest);
  gameFrameRequest = null;
  gamePaused = false;
  pauseOverlay.hidden = true;
  stopMusic();
  stopActiveVoices();
  footstepCountdown = 0;
  lastCollectorSoundAt = -Infinity;
  lastMirrorSoundAt = -Infinity;
  lastDashSoundAt = -Infinity;
  lastGeyserWarningSoundAt = -Infinity;
  lastGeyserEruptionSoundAt = -Infinity;
  currentLevel = level;
  const isAdvanced = currentLevel === 2;
  startNote.textContent = `Level ${currentLevel} is ready. Follow each objective above the valley.`;
  startButton.disabled = true;
  levelTwoButton.disabled = true;
  titleScreen.classList.add("is-playing");
  gameArea.classList.toggle("is-large", isAdvanced);
  gameCanvas.width = isAdvanced ? 1100 : 900;
  gameCanvas.height = isAdvanced ? 620 : 500;
  mirror.rotationSpeed = isAdvanced ? 1.15 : 1.6;
  levelNumber.textContent = `LEVEL ${currentLevel} · ${levelObjectives[currentLevel].name}`;
  gameCanvas.setAttribute(
    "aria-label",
    `Level ${currentLevel}: use W, A, S, D or the arrow keys to move, Q and E to turn the mirror, and hold Shift to dash. Guide reflected sunlight onto ${levelObjectives[currentLevel].collectorCount} moving energy collectors.${isAdvanced ? " Avoid the active geyser eruption rings." : " Geyser eruptions are disabled in this starter stage."}`
  );
  levelComplete.hidden = true;
  totalMovementDistance = 0;
  objectiveStage = 0;
  mirrorWasRotated = false;
  dashWasUsed = false;
  dashedThroughGeyser = false;
  gameCompleted = false;
  activatedCollectors.clear();
  collectorActivationNotice = "";
  if (collectorActivationNoticeTimeout !== null) {
    window.clearTimeout(collectorActivationNoticeTimeout);
    collectorActivationNoticeTimeout = null;
  }
  batteries.forEach((battery) => {
    battery.level = 100;
  });
  energyCollectors.forEach((collector) => {
    collector.isLit = false;
    collector.activatedAt = 0;
  });
  mirror.angle = 0;
  player.directionX = 1;
  player.directionY = 0;
  player.isDashing = false;
  player.isInDanger = false;
  dashBlockedUntilRelease = false;
  keysPressed.clear();
  previousFrameTime = 0;
  updateObjectiveUi();
  resizeCanvas();
  setLevelPositions();
  activateSound();
  gameFrameRequest = requestAnimationFrame(updateGame);
}

function returnToLevelSelect() {
  gameCompleted = true;
  gamePaused = false;
  pauseOverlay.hidden = true;
  if (gameFrameRequest !== null) cancelAnimationFrame(gameFrameRequest);
  gameFrameRequest = null;
  stopMusic();
  stopActiveVoices();
  if (audioContext && audioContext.state !== "closed") {
    audioContext.suspend().catch(handleAudioUnavailable);
  }
  keysPressed.clear();
  levelComplete.hidden = true;
  gameArea.classList.remove("is-large");
  titleScreen.classList.remove("is-playing");
  startButton.disabled = false;
  levelTwoButton.disabled = false;
  startNote.textContent = "Choose a stage · Level 1 is calm, Level 2 adds active geysers";
  startButton.focus();
}

function resizeCanvas() {
  const bounds = gameCanvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  const oldWidth = canvasWidth;
  const oldHeight = canvasHeight;
  const layout = getLevelLayout();
  const worldScale = currentLevel === 2 ? 1.35 : 1;

  canvasDisplayWidth = bounds.width;
  canvasDisplayHeight = bounds.height;
  canvasWidth = canvasDisplayWidth * worldScale;
  canvasHeight = canvasDisplayHeight * worldScale;
  gameCanvas.width = Math.round(bounds.width * pixelRatio);
  gameCanvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(
    pixelRatio * bounds.width / canvasWidth,
    0,
    0,
    pixelRatio * bounds.height / canvasHeight,
    0,
    0
  );
  mirror.x = canvasWidth * layout.mirrorX;
  mirror.y = canvasHeight * layout.mirrorY;
  sun.x = canvasWidth * layout.sunX;
  sun.y = canvasHeight * layout.sunY;

  if (oldWidth === 0 || oldHeight === 0) {
    player.x = canvasWidth / 2;
    player.y = canvasHeight / 2;
    energyCollectors[0].x = canvasWidth * 0.34;
    energyCollectors[0].y = canvasHeight * 0.28;
    energyCollectors[1].x = canvasWidth * 0.36;
    energyCollectors[1].y = canvasHeight * 0.72;
    geysers[0].x = canvasWidth * 0.26;
    geysers[0].y = canvasHeight * 0.68;
    geysers[1].x = canvasWidth * 0.69;
    geysers[1].y = canvasHeight * 0.34;
  } else {
    player.x = (player.x / oldWidth) * canvasWidth;
    player.y = (player.y / oldHeight) * canvasHeight;
    for (const collector of energyCollectors) {
      collector.x = (collector.x / oldWidth) * canvasWidth;
      collector.y = (collector.y / oldHeight) * canvasHeight;
    }
    for (const geyser of geysers) {
      geyser.x = (geyser.x / oldWidth) * canvasWidth;
      geyser.y = (geyser.y / oldHeight) * canvasHeight;
    }
  }

  for (const geyser of getActiveGeysers()) {
    const largestDangerRadius = currentLevel === 2 ? 110 : 92;
    geyser.dangerRadius = Math.min(largestDangerRadius, canvasWidth * 0.18, canvasHeight * 0.24);
  }

  keepPlayerInBounds();
  for (const collector of getActiveCollectors()) {
    keepCollectorInBounds(collector);
  }
}

function drawEnvironment() {
  const sky = context.createLinearGradient(0, 0, 0, canvasHeight);
  sky.addColorStop(0, "#607d7c");
  sky.addColorStop(0.55, "#a2a58b");
  sky.addColorStop(1, "#586c5d");
  context.fillStyle = sky;
  context.fillRect(0, 0, canvasWidth, canvasHeight);

  context.fillStyle = "rgba(255, 225, 169, 0.14)";
  context.beginPath();
  context.arc(canvasWidth * 0.82, canvasHeight * 0.16, canvasHeight * 0.12, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#63786d";
  context.beginPath();
  context.moveTo(0, canvasHeight * 0.43);
  context.quadraticCurveTo(canvasWidth * 0.18, canvasHeight * 0.23, canvasWidth * 0.38, canvasHeight * 0.45);
  context.quadraticCurveTo(canvasWidth * 0.67, canvasHeight * 0.18, canvasWidth, canvasHeight * 0.4);
  context.lineTo(canvasWidth, canvasHeight);
  context.lineTo(0, canvasHeight);
  context.closePath();
  context.fill();

  if (currentLevel === 2) {
    context.fillStyle = "#566f69";
    context.beginPath();
    context.moveTo(0, canvasHeight * 0.39);
    context.quadraticCurveTo(canvasWidth * 0.21, canvasHeight * 0.27, canvasWidth * 0.43, canvasHeight * 0.4);
    context.quadraticCurveTo(canvasWidth * 0.68, canvasHeight * 0.25, canvasWidth, canvasHeight * 0.38);
    context.lineTo(canvasWidth, canvasHeight * 0.49);
    context.quadraticCurveTo(canvasWidth * 0.5, canvasHeight * 0.43, 0, canvasHeight * 0.5);
    context.closePath();
    context.fill();
  }

  const valley = context.createLinearGradient(0, canvasHeight * 0.4, 0, canvasHeight);
  valley.addColorStop(0, "#77866c");
  valley.addColorStop(1, "#354f49");
  context.fillStyle = valley;
  context.fillRect(0, canvasHeight * 0.45, canvasWidth, canvasHeight * 0.55);

  context.strokeStyle = "rgba(210, 218, 172, 0.18)";
  context.lineWidth = 2;
  const groundMarkers = currentLevel === 2 ? 18 : 9;
  for (let index = 0; index < groundMarkers; index++) {
    const x = canvasWidth * (0.04 + index * (0.92 / (groundMarkers - 1)));
    const y = canvasHeight * (0.5 + (index % 3) * 0.15);
    context.beginPath();
    context.moveTo(x, y + 8);
    context.lineTo(x - 5, y);
    context.lineTo(x, y - 10);
    context.lineTo(x + 5, y);
    context.stroke();
  }
}

function keepPlayerInBounds() {
  player.x = Math.max(player.radius, Math.min(canvasWidth - player.radius, player.x));
  player.y = Math.max(
    playerSpriteExtents.top,
    Math.min(canvasHeight - playerSpriteExtents.bottom, player.y)
  );
}

function drawPlayer() {
  context.save();
  context.translate(player.x, player.y);

  if (player.isDashing) {
    context.shadowColor = "#f3cf86";
    context.shadowBlur = 18;
  }

  // Backpack
  context.fillStyle = "#b87953";
  context.fillRect(-15, -1, 8, 18);

  // Body
  context.fillStyle = "#e8bd85";
  context.beginPath();
  context.roundRect(-9, -3, 18, 22, 6);
  context.fill();

  // Head and visor
  context.fillStyle = "#f4d8aa";
  context.beginPath();
  context.arc(0, -11, 9, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#46636a";
  context.beginPath();
  context.ellipse(2, -11, 5, 6, 0, 0, Math.PI * 2);
  context.fill();

  // Legs
  context.strokeStyle = "#d5a976";
  context.lineWidth = 5;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-5, 17);
  context.lineTo(-7, 24);
  context.moveTo(5, 17);
  context.lineTo(7, 24);
  context.stroke();

  context.restore();
}

function drawMirror() {
  context.save();

  // The post and base stay upright while the mirror panel turns.
  context.strokeStyle = "#9c876b";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(mirror.x, mirror.y + 8);
  context.lineTo(mirror.x, mirror.y + 38);
  context.stroke();
  context.fillStyle = "#6e6252";
  context.fillRect(mirror.x - 20, mirror.y + 36, 40, 6);

  context.translate(mirror.x, mirror.y);
  context.rotate(mirror.angle);

  context.fillStyle = "#f3d9a1";
  context.fillRect(-46, -9, 92, 18);
  context.fillStyle = "#82a2a3";
  context.fillRect(-41, -5, 82, 10);
  context.strokeStyle = "#d2e0d5";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-35, -3);
  context.lineTo(34, -3);
  context.stroke();

  // This arrow points out from the reflective face.
  context.strokeStyle = "#f3cf86";
  context.fillStyle = "#f3cf86";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(0, -13);
  context.lineTo(0, -39);
  context.stroke();
  context.beginPath();
  context.moveTo(-6, -34);
  context.lineTo(0, -42);
  context.lineTo(6, -34);
  context.closePath();
  context.fill();

  context.restore();
}

function getReflectedDirection() {
  const incomingX = mirror.x - sun.x;
  const incomingY = mirror.y - sun.y;
  const incomingLength = Math.hypot(incomingX, incomingY);
  const directionX = incomingX / incomingLength;
  const directionY = incomingY / incomingLength;

  // The mirror's front-facing normal points upward when its angle is zero.
  const normalX = Math.sin(mirror.angle);
  const normalY = -Math.cos(mirror.angle);
  const directionAlongNormal = directionX * normalX + directionY * normalY;

  // Reflect the incoming ray across the mirror's surface normal.
  return {
    x: directionX - 2 * directionAlongNormal * normalX,
    y: directionY - 2 * directionAlongNormal * normalY
  };
}

function getCanvasEdgePoint(startX, startY, directionX, directionY) {
  let distance = Infinity;

  if (directionX > 0) distance = Math.min(distance, (canvasWidth - startX) / directionX);
  if (directionX < 0) distance = Math.min(distance, -startX / directionX);
  if (directionY > 0) distance = Math.min(distance, (canvasHeight - startY) / directionY);
  if (directionY < 0) distance = Math.min(distance, -startY / directionY);

  return {
    x: startX + directionX * distance,
    y: startY + directionY * distance
  };
}

function drawSunBeam(startX, startY, endX, endY, isReflected) {
  context.save();
  context.lineCap = "round";
  context.shadowColor = "#ffc46b";
  context.shadowBlur = isReflected ? 24 : 18;
  context.strokeStyle = isReflected
    ? "rgba(255, 190, 91, 0.8)"
    : "rgba(255, 213, 139, 0.66)";
  context.lineWidth = isReflected ? 10 : 8;
  context.beginPath();
  context.moveTo(startX, startY);
  context.lineTo(endX, endY);
  context.stroke();

  context.shadowBlur = 0;
  context.strokeStyle = isReflected ? "#fff0bc" : "#ffe3a3";
  context.lineWidth = isReflected ? 3 : 2.5;
  context.beginPath();
  context.moveTo(startX, startY);
  context.lineTo(endX, endY);
  context.stroke();
  context.restore();
}

function drawBeamPulse(startX, startY, endX, endY, progress) {
  const pulseX = startX + (endX - startX) * progress;
  const pulseY = startY + (endY - startY) * progress;

  context.save();
  context.globalAlpha = 0.88;
  context.shadowColor = "#fff0bc";
  context.shadowBlur = 12;
  context.fillStyle = "#fff8d8";
  context.beginPath();
  context.arc(pulseX, pulseY, 4, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawSun() {
  context.save();

  const glow = context.createRadialGradient(
    sun.x,
    sun.y,
    2,
    sun.x,
    sun.y,
    sun.radius * 2.5
  );
  glow.addColorStop(0, "rgba(255, 232, 161, 0.95)");
  glow.addColorStop(0.35, "rgba(255, 190, 91, 0.45)");
  glow.addColorStop(1, "rgba(255, 190, 91, 0)");
  context.fillStyle = glow;
  context.beginPath();
  context.arc(sun.x, sun.y, sun.radius * 2.5, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#fff0bc";
  context.beginPath();
  context.arc(sun.x, sun.y, sun.radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawSunlight(gameTime) {
  const reflectedDirection = getReflectedDirection();
  const reflectedEnd = getCanvasEdgePoint(
    mirror.x,
    mirror.y,
    reflectedDirection.x,
    reflectedDirection.y
  );

  drawSunBeam(sun.x, sun.y, mirror.x, mirror.y, false);
  drawSunBeam(mirror.x, mirror.y, reflectedEnd.x, reflectedEnd.y, true);
  const incomingLength = Math.hypot(mirror.x - sun.x, mirror.y - sun.y);
  const reflectedLength = Math.hypot(reflectedEnd.x - mirror.x, reflectedEnd.y - mirror.y);
  const totalLength = incomingLength + reflectedLength;
  const travelDistance = (gameTime * 150) % totalLength;
  if (travelDistance < incomingLength) {
    drawBeamPulse(
      sun.x,
      sun.y,
      mirror.x,
      mirror.y,
      travelDistance / incomingLength
    );
  } else {
    drawBeamPulse(
      mirror.x,
      mirror.y,
      reflectedEnd.x,
      reflectedEnd.y,
      (travelDistance - incomingLength) / reflectedLength
    );
  }
  drawSun();

  return reflectedEnd;
}

function keepCollectorInBounds(collector) {
  const bounds = collector.movementBounds || {};
  const minX = bounds.minX === undefined ? collector.radius : canvasWidth * bounds.minX;
  const maxX = bounds.maxX === undefined
    ? canvasWidth - collector.radius
    : canvasWidth * bounds.maxX;
  const minY = bounds.minY === undefined ? collector.radius : canvasHeight * bounds.minY;
  const maxY = bounds.maxY === undefined
    ? canvasHeight - collector.radius
    : canvasHeight * bounds.maxY;

  if (collector.x < minX) {
    collector.x = minX;
    collector.speedX = Math.abs(collector.speedX);
  } else if (collector.x > maxX) {
    collector.x = maxX;
    collector.speedX = -Math.abs(collector.speedX);
  }

  if (collector.y < minY) {
    collector.y = minY;
    collector.speedY = Math.abs(collector.speedY);
  } else if (collector.y > maxY) {
    collector.y = maxY;
    collector.speedY = -Math.abs(collector.speedY);
  }
}

function moveEnergyCollectors(elapsed) {
  for (const collector of getActiveCollectors()) {
    collector.x += collector.speedX * elapsed;
    collector.y += collector.speedY * elapsed;
    keepCollectorInBounds(collector);
  }
}

function isBeamTouchingCollector(collector, beamEnd) {
  const beamX = beamEnd.x - mirror.x;
  const beamY = beamEnd.y - mirror.y;
  const beamLengthSquared = beamX * beamX + beamY * beamY;
  const collectorAlongBeam =
    ((collector.x - mirror.x) * beamX + (collector.y - mirror.y) * beamY) /
    beamLengthSquared;
  const closestPoint = Math.max(0, Math.min(1, collectorAlongBeam));
  const closestX = mirror.x + beamX * closestPoint;
  const closestY = mirror.y + beamY * closestPoint;
  const distanceToBeam = Math.hypot(collector.x - closestX, collector.y - closestY);

  return distanceToBeam <= collector.radius + 5;
}

function drawEnergyCollectors(time) {
  getActiveCollectors().forEach((collector, index) => {
    const activated = activatedCollectors.has(index);
    const activationProgress = activated
      ? Math.max(0, 1 - (time - collector.activatedAt) / 900)
      : 0;
    context.save();
    context.translate(collector.x, collector.y);

    if (activationProgress > 0) {
      context.globalAlpha = activationProgress;
      context.strokeStyle = "#c4ffde";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(0, 0, collector.radius + 8 + (1 - activationProgress) * 16, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }

    context.shadowColor = activated ? "#80e9b0" : collector.isLit ? "#ffc46b" : "transparent";
    context.shadowBlur = activated ? 17 : collector.isLit ? 24 : 0;
    context.fillStyle = activated ? "#347b68" : collector.isLit ? "#e8a85f" : "#263b43";
    context.strokeStyle = activated ? "#c4ffde" : collector.isLit ? "#fff0bc" : "#8aa8a6";
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, collector.radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();

    context.shadowBlur = 0;
    if (activated) {
      context.strokeStyle = "#f3fff7";
      context.lineWidth = 3;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.beginPath();
      context.moveTo(-6, 0);
      context.lineTo(-2, 5);
      context.lineTo(7, -5);
      context.stroke();
    } else {
      context.fillStyle = collector.isLit ? "#fff0bc" : "#82a2a3";
      context.beginPath();
      context.moveTo(0, -9);
      context.lineTo(8, 0);
      context.lineTo(0, 9);
      context.lineTo(-8, 0);
      context.closePath();
      context.fill();
    }

    context.fillStyle = activated ? "#c4ffde" : collector.isLit ? "#fff0bc" : "#c2c7c2";
    context.font = "11px Consolas, monospace";
    context.textAlign = "center";
    context.fillText(String(index + 1), 0, collector.radius + 15);

    if (activationProgress > 0) {
      const label = `COLLECTOR ${index + 1} ACTIVATED`;
      context.globalAlpha = activationProgress;
      context.font = "bold 12px Consolas, monospace";
      const labelWidth = context.measureText(label).width + 14;
      const labelY = -collector.radius - 24 - (1 - activationProgress) * 6;
      context.fillStyle = "rgba(13, 24, 34, 0.92)";
      context.fillRect(-labelWidth / 2, labelY - 14, labelWidth, 20);
      context.strokeStyle = "#a8e8bd";
      context.lineWidth = 1;
      context.strokeRect(-labelWidth / 2, labelY - 14, labelWidth, 20);
      context.fillStyle = "#d9ffe6";
      context.fillText(label, 0, labelY);
    }
    context.restore();
  });
}

function updateCollectorLighting(beamEnd, time) {
  const newlyActivated = [];
  getActiveCollectors().forEach((collector, index) => {
    collector.isLit = isBeamTouchingCollector(collector, beamEnd);
    if (collector.isLit && !activatedCollectors.has(index)) {
      activatedCollectors.add(index);
      collector.activatedAt = time;
      newlyActivated.push(index);
      playCollectorSound();
    }
  });
  if (newlyActivated.length > 0) {
    const collectorNames = newlyActivated.map((index) => `Collector ${index + 1}`);
    const activatedLabel = collectorNames.length === 1
      ? `${collectorNames[0]} activated`
      : `${collectorNames.join(", ")} activated`;
    collectorActivationNotice =
      `${activatedLabel} · ${activatedCollectors.size}/${getActiveCollectors().length} active.`;
    updateObjectiveUi();
    if (collectorActivationNoticeTimeout !== null) {
      window.clearTimeout(collectorActivationNoticeTimeout);
    }
    collectorActivationNoticeTimeout = window.setTimeout(() => {
      collectorActivationNotice = "";
      collectorActivationNoticeTimeout = null;
      updateObjectiveUi();
    }, 1800);
  }
}

function updateGeysers(elapsed) {
  for (const geyser of getActiveGeysers()) {
    geyser.timeLeft -= elapsed;
    if (geyser.timeLeft > 0) continue;

    if (geyser.phase === "idle") {
      geyser.phase = "warning";
      geyser.timeLeft = geyser.warningDuration;
      playGeyserWarningSound();
    } else if (geyser.phase === "warning") {
      geyser.phase = "erupting";
      geyser.timeLeft = geyser.eruptionDuration;
      playGeyserEruptionSound();
    } else {
      geyser.phase = "idle";
      geyser.timeLeft =
        geyser.cycleDuration - geyser.warningDuration - geyser.eruptionDuration;
    }
  }
}

function isPlayerInDangerZone() {
  if (currentLevel !== 2) return false;
  return getActiveGeysers().some((geyser) => {
    if (geyser.phase !== "erupting") return false;

    const distance = Math.hypot(player.x - geyser.x, player.y - geyser.y);
    return distance <= geyser.dangerRadius + player.radius;
  });
}

function didDashCrossGeyserBoundary(startX, startY, endX, endY) {
  if (currentLevel !== 2) return false;

  return getActiveGeysers().some((geyser) => {
    if (geyser.phase !== "erupting") return false;

    const radius = geyser.dangerRadius + player.radius;
    const radiusSquared = radius * radius;
    const startRelativeX = startX - geyser.x;
    const startRelativeY = startY - geyser.y;
    const endRelativeX = endX - geyser.x;
    const endRelativeY = endY - geyser.y;
    const startsInside =
      startRelativeX * startRelativeX + startRelativeY * startRelativeY < radiusSquared;
    const endsInside =
      endRelativeX * endRelativeX + endRelativeY * endRelativeY < radiusSquared;

    if (startsInside !== endsInside) return true;
    if (startsInside) return false;

    const segmentX = endX - startX;
    const segmentY = endY - startY;
    const segmentLengthSquared = segmentX * segmentX + segmentY * segmentY;
    if (segmentLengthSquared === 0) return false;

    const closestTime = Math.max(
      0,
      Math.min(
        1,
        -(startRelativeX * segmentX + startRelativeY * segmentY) / segmentLengthSquared
      )
    );
    const closestX = startRelativeX + segmentX * closestTime;
    const closestY = startRelativeY + segmentY * closestTime;

    return closestX * closestX + closestY * closestY < radiusSquared;
  });
}

function drawEruptionPlume(geyser, gameTime) {
  const pulse = (Math.sin(gameTime * 12) + 1) / 2;
  const plumeHeight = 48 + pulse * 22;
  const plume = context.createLinearGradient(
    geyser.x,
    geyser.y,
    geyser.x,
    geyser.y - plumeHeight
  );
  plume.addColorStop(0, "rgba(255, 172, 79, 0.95)");
  plume.addColorStop(1, "rgba(255, 235, 188, 0.18)");

  context.fillStyle = plume;
  context.beginPath();
  context.moveTo(geyser.x - 15, geyser.y + 3);
  context.quadraticCurveTo(
    geyser.x - 5,
    geyser.y - plumeHeight * 0.55,
    geyser.x,
    geyser.y - plumeHeight
  );
  context.quadraticCurveTo(
    geyser.x + 5,
    geyser.y - plumeHeight * 0.55,
    geyser.x + 15,
    geyser.y + 3
  );
  context.closePath();
  context.fill();

  for (let index = 0; index < 4; index++) {
    const rise = (gameTime * 0.55 + index * 0.24) % 1;
    const particleX = geyser.x + Math.sin(gameTime * 4 + index) * 10;
    const particleY = geyser.y - rise * plumeHeight;
    context.fillStyle = index % 2 === 0 ? "#fff0bc" : "#f3a65c";
    context.beginPath();
    context.arc(particleX, particleY, 2 + (index % 2), 0, Math.PI * 2);
    context.fill();
  }
}

function drawGeysers(gameTime) {
  for (const geyser of getActiveGeysers()) {
    context.save();

    if (geyser.phase !== "idle") {
      const pulse = (Math.sin(gameTime * 7) + 1) / 2;
      context.beginPath();
      context.arc(geyser.x, geyser.y, geyser.dangerRadius, 0, Math.PI * 2);

      if (geyser.phase === "warning") {
        context.fillStyle = `rgba(241, 174, 87, ${0.05 + pulse * 0.04})`;
        context.strokeStyle = "#f3bd72";
        context.setLineDash([8, 6]);
      } else {
        context.fillStyle = "rgba(218, 75, 45, 0.2)";
        context.strokeStyle = "#ed7953";
        context.setLineDash([]);
      }

      context.fill();
      context.lineWidth = geyser.phase === "erupting" ? 3 : 2;
      context.stroke();
      context.setLineDash([]);
    }

    context.fillStyle = "#344348";
    context.beginPath();
    context.ellipse(geyser.x, geyser.y + 5, 28, 14, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = geyser.phase === "erupting" ? "#e68c52" : "#946c4c";
    context.beginPath();
    context.ellipse(geyser.x, geyser.y + 2, 17, 8, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#17282d";
    context.beginPath();
    context.ellipse(geyser.x, geyser.y + 2, 8, 4, 0, 0, Math.PI * 2);
    context.fill();

    if (geyser.phase === "erupting") {
      drawEruptionPlume(geyser, gameTime);
    }

    if (geyser.phase !== "idle") {
      context.shadowColor = geyser.phase === "warning" ? "#f3bd72" : "#ed7953";
      context.shadowBlur = 8;
      context.fillStyle = geyser.phase === "warning" ? "#ffe0a6" : "#ffad78";
      context.font = "11px Consolas, monospace";
      context.textAlign = "center";
      const message = geyser.phase === "warning"
        ? `ERUPTION IN ${Math.ceil(geyser.timeLeft)}s`
        : "DANGER!";
      context.fillText(message, geyser.x, geyser.y - geyser.dangerRadius - 8);
    }

    context.restore();
  }
}

function updateBatteries(isDashing, elapsed) {
  for (const battery of batteries) {
    if (isDashing) {
      battery.level = Math.max(0, battery.level - dashDrainRate * elapsed);
    } else {
      battery.level = Math.min(100, battery.level + batteryRechargeRate * elapsed);
    }
  }
}

function drawBatteryHud() {
  const scaleX = canvasWidth / canvasDisplayWidth;
  const scaleY = canvasHeight / canvasDisplayHeight;
  const compact = canvasDisplayWidth < 520;
  const panelWidth = Math.min((compact ? 184 : 214) * scaleX, canvasWidth - 20 * scaleX);
  const panelHeight = (compact ? 90 : 112) * scaleY;
  const panelX = canvasWidth - panelWidth - 10 * scaleX;
  const panelY = 10 * scaleY;
  const panelPadding = (compact ? 10 : 12) * scaleX;
  const barX = panelX + panelPadding;
  const barWidth = panelWidth - panelPadding * 2;
  const rowSpacing = (compact ? 21 : 27) * scaleY;
  const rowStart = (compact ? 34 : 39) * scaleY;
  const barHeight = (compact ? 6 : 8) * scaleY;
  const isLow = batteries.some((battery) => battery.level <= lowBatteryThreshold);

  context.save();
  context.fillStyle = "rgba(13, 24, 34, 0.92)";
  context.strokeStyle = "rgba(232, 189, 133, 0.78)";
  context.lineWidth = 1;
  context.fillRect(panelX, panelY, panelWidth, panelHeight);
  context.strokeRect(panelX, panelY, panelWidth, panelHeight);

  const degrees = ((mirror.angle * 180 / Math.PI) % 360 + 360) % 360;
  context.font = `bold ${(compact ? 10 : 11) * scaleY}px Consolas, monospace`;
  context.textAlign = "left";
  context.fillStyle = "#ffd18e";
  context.fillText(`MIRROR ${Math.round(degrees)}° · Q/E`, barX, panelY + (compact ? 15 : 17) * scaleY);

  batteries.forEach((battery, index) => {
    const labelY = panelY + rowStart + index * rowSpacing;
    const barY = labelY + (compact ? 3 : 4) * scaleY;
    const barColor = battery.level <= lowBatteryThreshold ? "#e67e53" : "#e8bd85";

    context.font = `${(compact ? 10.5 : 12) * scaleY}px Consolas, monospace`;
    context.fillStyle = "#eef2ec";
    context.textAlign = "left";
    context.fillText(`BATTERY ${index + 1}`, barX, labelY);
    context.textAlign = "right";
    context.font = `bold ${(compact ? 10.5 : 12) * scaleY}px Consolas, monospace`;
    context.fillText(`${Math.round(battery.level)}%`, barX + barWidth, labelY);

    context.fillStyle = "#4a5d60";
    context.fillRect(barX, barY, barWidth, barHeight);
    context.fillStyle = barColor;
    context.fillRect(barX, barY, barWidth * (battery.level / 100), barHeight);
  });

  context.textAlign = "left";
  context.font = `bold ${(compact ? 9 : 10) * scaleY}px Consolas, monospace`;
  context.fillStyle = isLow ? "#ffb08b" : "#bdcbc5";
  context.fillText(
    isLow ? "LOW BATTERY" : "HOLD SHIFT TO DASH",
    barX,
    panelY + (compact ? 81 : 100) * scaleY
  );
  context.restore();
}

function updateGame(time) {
  gameFrameRequest = null;
  if (gameCompleted || gamePaused) return;
  const elapsed = previousFrameTime ? Math.min((time - previousFrameTime) / 1000, 0.05) : 0;
  previousFrameTime = time;
  if (currentLevel === 2) updateGeysers(elapsed);

  let horizontal = 0;
  let vertical = 0;

  if (keysPressed.has("a") || keysPressed.has("arrowleft")) horizontal -= 1;
  if (keysPressed.has("d") || keysPressed.has("arrowright")) horizontal += 1;
  if (keysPressed.has("w") || keysPressed.has("arrowup")) vertical -= 1;
  if (keysPressed.has("s") || keysPressed.has("arrowdown")) vertical += 1;

  const inputLength = Math.hypot(horizontal, vertical);
  const hasMovementInput = inputLength > 0;

  if (hasMovementInput) {
    player.directionX = horizontal / inputLength;
    player.directionY = vertical / inputLength;
  }

  const dashRequested = keysPressed.has("shift");
  const energyNeededThisFrame = dashDrainRate * elapsed;
  const hasDashEnergy = batteries.every(
    (battery) => battery.level > 0 && battery.level >= energyNeededThisFrame
  );

  if (dashRequested && !hasDashEnergy) {
    dashBlockedUntilRelease = true;
  }

  const isDashing = dashRequested && hasDashEnergy && !dashBlockedUntilRelease;
  const wasDashing = player.isDashing;
  player.isDashing = isDashing;
  if (isDashing && !wasDashing) playDashSound();
  updateBatteries(isDashing, elapsed);

  let mirrorRotation = 0;
  if (keysPressed.has("q")) mirrorRotation -= 1;
  if (keysPressed.has("e")) mirrorRotation += 1;
  if (mirrorRotation !== 0) mirrorWasRotated = true;
  mirror.angle = (mirror.angle + mirrorRotation * mirror.rotationSpeed * elapsed) % (Math.PI * 2);

  const movementSpeed = player.speed * (isDashing ? dashSpeedMultiplier : 1);
  player.isInDanger = isPlayerInDangerZone();
  const safeMovementSpeed = movementSpeed *
    (player.isInDanger ? eruptionSlowdownMultiplier : 1);
  const movementX = isDashing && !hasMovementInput ? player.directionX : horizontal;
  const movementY = isDashing && !hasMovementInput ? player.directionY : vertical;
  const movementLength = Math.hypot(movementX, movementY) || 1;
  const stepX = (movementX / movementLength) * safeMovementSpeed * elapsed;
  const stepY = (movementY / movementLength) * safeMovementSpeed * elapsed;
  const previousPlayerX = player.x;
  const previousPlayerY = player.y;
  player.x += stepX;
  player.y += stepY;
  if (hasMovementInput) totalMovementDistance += Math.hypot(stepX, stepY);
  if (hasMovementInput && !isDashing) {
    footstepCountdown -= elapsed;
    if (footstepCountdown <= 0) {
      playFootstepSound();
      footstepCountdown = 0.42;
    }
  } else {
    footstepCountdown = 0;
  }
  if (isDashing) dashWasUsed = true;
  keepPlayerInBounds();
  if (
    isDashing &&
    didDashCrossGeyserBoundary(previousPlayerX, previousPlayerY, player.x, player.y)
  ) {
    dashedThroughGeyser = true;
  }
  moveEnergyCollectors(elapsed);

  context.clearRect(0, 0, canvasWidth, canvasHeight);
  drawEnvironment();
  drawGeysers(time / 1000);
  const reflectedEnd = drawSunlight(time / 1000);
  updateCollectorLighting(reflectedEnd, time);
  drawEnergyCollectors(time);
  drawMirror();
  drawPlayer();
  drawBatteryHud();
  advanceObjectives();
  if (gameCompleted || gamePaused) return;
  gameFrameRequest = requestAnimationFrame(updateGame);
}

document.addEventListener("keydown", (event) => {
  if (!titleScreen.classList.contains("is-playing")) return;

  const key = event.key.toLowerCase();
  if (key === "r") {
    event.preventDefault();
    if (!event.repeat) startLevel(currentLevel);
    return;
  }
  if (gameCompleted) return;

  if (key === "p") {
    event.preventDefault();
    if (!event.repeat) togglePause();
    return;
  }
  if (gamePaused) return;

  if (key.startsWith("arrow")) event.preventDefault();
  if (["w", "a", "s", "d", "q", "e", "shift", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    keysPressed.add(key);
  }
  if (!event.repeat && (key === "q" || key === "e")) {
    playMirrorSound(key);
  }
});

document.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  keysPressed.delete(key);
  if (key === "shift") dashBlockedUntilRelease = false;
});

window.addEventListener("blur", () => {
  keysPressed.clear();
  dashBlockedUntilRelease = false;
});

window.addEventListener("resize", () => {
  if (titleScreen.classList.contains("is-playing")) resizeCanvas();
});
