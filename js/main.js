const startButton = document.querySelector("#start-button");
const startNote = document.querySelector("#start-note");
const titleScreen = document.querySelector(".title-screen");
const gameCanvas = document.querySelector("#game-canvas");
const objectiveProgress = document.querySelector("#objective-progress");
const objectiveInstruction = document.querySelector("#objective-instruction");
const objectiveChecklist = document.querySelector("#objective-checklist");
const levelComplete = document.querySelector("#level-complete");
const replayButton = document.querySelector("#replay-button");
const context = gameCanvas.getContext("2d");

startButton.addEventListener("click", startLevel);
replayButton.addEventListener("click", startLevel);

const keysPressed = new Set();
const player = {
  x: 0,
  y: 0,
  radius: 16,
  speed: 240,
  directionX: 1,
  directionY: 0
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
    isLit: false
  },
  {
    x: 0,
    y: 0,
    radius: 17,
    speedX: -39,
    speedY: 43,
    isLit: false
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
  }
];

const dashDrainRate = 36;
const batteryRechargeRate = 14;
const dashSpeedMultiplier = 2.5;
const lowBatteryThreshold = 25;
const eruptionSlowdownMultiplier = 0.45;
const geyserHazardsEnabled = false;
const objectiveNames = ["Move", "Turn mirror", "Guide sunlight", "Dash"];
const objectiveInstructions = [
  "Explore the valley: move at least a little with WASD or the arrow keys.",
  "Turn the mirror with Q and E to change the sunlight's direction.",
  "Guide the reflected beam onto both moving energy collectors, one at a time.",
  "Hold Shift to dash. Both batteries power your dash and recharge when you release it."
];

let canvasWidth = 0;
let canvasHeight = 0;
let previousFrameTime = 0;
let dashBlockedUntilRelease = false;
let totalMovementDistance = 0;
let objectiveStage = 0;
let mirrorWasRotated = false;
let dashWasUsed = false;
let gameCompleted = false;
const activatedCollectors = new Set();

function updateObjectiveUi() {
  if (objectiveStage >= objectiveNames.length) {
    objectiveProgress.textContent = "All objectives complete";
    objectiveInstruction.textContent = "You have powered the valley. Well done!";
  } else {
    objectiveProgress.textContent = `Objective ${objectiveStage + 1} of 4`;
    objectiveInstruction.textContent = objectiveStage === 2
      ? `Turn with Q/E until both moving collectors glow (${activatedCollectors.size}/2).`
      : objectiveInstructions[objectiveStage];
  }
  objectiveChecklist.textContent = objectiveNames
    .map((name, index) => `${index < objectiveStage ? "✓ " : ""}${name}`)
    .join(" · ");
}

function advanceObjectives() {
  const completed = [
    totalMovementDistance >= 110,
    mirrorWasRotated,
    activatedCollectors.size === energyCollectors.length,
    dashWasUsed
  ];

  const previousStage = objectiveStage;
  while (objectiveStage < completed.length && completed[objectiveStage]) {
    objectiveStage += 1;
  }
  if (objectiveStage !== previousStage) updateObjectiveUi();

  if (objectiveStage === completed.length && !gameCompleted) {
    gameCompleted = true;
    levelComplete.hidden = false;
    replayButton.focus();
  }
}

function startLevel() {
  startNote.textContent = "Level 1 is ready. Follow each objective above the valley.";
  startButton.querySelector("span:first-child").textContent = "Level 1 in progress";
  startButton.disabled = true;
  titleScreen.classList.add("is-playing");
  levelComplete.hidden = true;
  totalMovementDistance = 0;
  objectiveStage = 0;
  mirrorWasRotated = false;
  dashWasUsed = false;
  gameCompleted = false;
  activatedCollectors.clear();
  batteries.forEach((battery) => {
    battery.level = 100;
  });
  energyCollectors.forEach((collector) => {
    collector.isLit = false;
  });
  mirror.angle = 0;
  player.directionX = 1;
  player.directionY = 0;
  keysPressed.clear();
  previousFrameTime = 0;
  updateObjectiveUi();
  resizeCanvas();
  player.x = canvasWidth / 2;
  player.y = canvasHeight / 2;
  energyCollectors[0].x = canvasWidth * 0.34;
  energyCollectors[0].y = canvasHeight * 0.28;
  energyCollectors[0].speedX = 48;
  energyCollectors[0].speedY = 32;
  energyCollectors[1].x = canvasWidth * 0.36;
  energyCollectors[1].y = canvasHeight * 0.72;
  energyCollectors[1].speedX = -39;
  energyCollectors[1].speedY = 43;
  requestAnimationFrame(updateGame);
}

function resizeCanvas() {
  const bounds = gameCanvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  const oldWidth = canvasWidth;
  const oldHeight = canvasHeight;

  canvasWidth = bounds.width;
  canvasHeight = bounds.height;
  gameCanvas.width = Math.round(canvasWidth * pixelRatio);
  gameCanvas.height = Math.round(canvasHeight * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  mirror.x = canvasWidth * 0.75;
  mirror.y = canvasHeight * 0.68;
  sun.x = canvasWidth * 0.12;
  sun.y = canvasHeight * 0.15;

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

  for (const geyser of geysers) {
    geyser.dangerRadius = Math.min(92, canvasWidth * 0.18, canvasHeight * 0.24);
  }

  keepPlayerInBounds();
  for (const collector of energyCollectors) {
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

  const valley = context.createLinearGradient(0, canvasHeight * 0.4, 0, canvasHeight);
  valley.addColorStop(0, "#77866c");
  valley.addColorStop(1, "#354f49");
  context.fillStyle = valley;
  context.fillRect(0, canvasHeight * 0.45, canvasWidth, canvasHeight * 0.55);

  context.strokeStyle = "rgba(210, 218, 172, 0.18)";
  context.lineWidth = 2;
  for (let index = 0; index < 9; index++) {
    const x = canvasWidth * (0.08 + index * 0.105);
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
  player.y = Math.max(player.radius, Math.min(canvasHeight - player.radius, player.y));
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
  context.shadowBlur = isReflected ? 24 : 14;
  context.strokeStyle = isReflected
    ? "rgba(255, 190, 91, 0.8)"
    : "rgba(255, 213, 139, 0.55)";
  context.lineWidth = isReflected ? 10 : 6;
  context.beginPath();
  context.moveTo(startX, startY);
  context.lineTo(endX, endY);
  context.stroke();

  context.shadowBlur = 0;
  context.strokeStyle = isReflected ? "#fff0bc" : "#ffe3a3";
  context.lineWidth = isReflected ? 3 : 2;
  context.beginPath();
  context.moveTo(startX, startY);
  context.lineTo(endX, endY);
  context.stroke();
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

function drawSunlight() {
  const reflectedDirection = getReflectedDirection();
  const reflectedEnd = getCanvasEdgePoint(
    mirror.x,
    mirror.y,
    reflectedDirection.x,
    reflectedDirection.y
  );

  drawSunBeam(sun.x, sun.y, mirror.x, mirror.y, false);
  drawSunBeam(mirror.x, mirror.y, reflectedEnd.x, reflectedEnd.y, true);
  drawSun();

  return reflectedEnd;
}

function keepCollectorInBounds(collector) {
  if (collector.x < collector.radius) {
    collector.x = collector.radius;
    collector.speedX = Math.abs(collector.speedX);
  } else if (collector.x > canvasWidth - collector.radius) {
    collector.x = canvasWidth - collector.radius;
    collector.speedX = -Math.abs(collector.speedX);
  }

  if (collector.y < collector.radius) {
    collector.y = collector.radius;
    collector.speedY = Math.abs(collector.speedY);
  } else if (collector.y > canvasHeight - collector.radius) {
    collector.y = canvasHeight - collector.radius;
    collector.speedY = -Math.abs(collector.speedY);
  }
}

function moveEnergyCollectors(elapsed) {
  for (const collector of energyCollectors) {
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

function drawEnergyCollectors() {
  energyCollectors.forEach((collector, index) => {
    context.save();
    context.translate(collector.x, collector.y);

    context.shadowColor = collector.isLit ? "#ffc46b" : "transparent";
    context.shadowBlur = collector.isLit ? 24 : 0;
    context.fillStyle = collector.isLit ? "#e8a85f" : "#263b43";
    context.strokeStyle = collector.isLit ? "#fff0bc" : "#8aa8a6";
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, collector.radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();

    context.shadowBlur = 0;
    context.fillStyle = collector.isLit ? "#fff0bc" : "#82a2a3";
    context.beginPath();
    context.moveTo(0, -9);
    context.lineTo(8, 0);
    context.lineTo(0, 9);
    context.lineTo(-8, 0);
    context.closePath();
    context.fill();

    context.fillStyle = collector.isLit ? "#fff0bc" : "#c2c7c2";
    context.font = "11px Consolas, monospace";
    context.textAlign = "center";
    context.fillText(String(index + 1), 0, collector.radius + 15);
    context.restore();
  });
}

function updateCollectorLighting(beamEnd) {
  const previousCount = activatedCollectors.size;
  energyCollectors.forEach((collector, index) => {
    collector.isLit = isBeamTouchingCollector(collector, beamEnd);
    if (collector.isLit) activatedCollectors.add(index);
  });
  if (objectiveStage === 2 && activatedCollectors.size !== previousCount) {
    updateObjectiveUi();
  }
}

function updateGeysers(elapsed) {
  for (const geyser of geysers) {
    geyser.timeLeft -= elapsed;
    if (geyser.timeLeft > 0) continue;

    if (geyser.phase === "idle") {
      geyser.phase = "warning";
      geyser.timeLeft = geyser.warningDuration;
    } else if (geyser.phase === "warning") {
      geyser.phase = "erupting";
      geyser.timeLeft = geyser.eruptionDuration;
    } else {
      geyser.phase = "idle";
      geyser.timeLeft =
        geyser.cycleDuration - geyser.warningDuration - geyser.eruptionDuration;
    }
  }
}

function isPlayerInDangerZone() {
  if (!geyserHazardsEnabled) return false;
  return geysers.some((geyser) => {
    if (geyser.phase !== "erupting") return false;

    const distance = Math.hypot(player.x - geyser.x, player.y - geyser.y);
    return distance <= geyser.dangerRadius + player.radius;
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
  for (const geyser of geysers) {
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
  const panelWidth = Math.min(192, canvasWidth - 20);
  const panelHeight = 82;
  const panelX = canvasWidth - panelWidth - 10;
  const panelY = 10;
  const barX = panelX + 10;
  const barWidth = panelWidth - 20;
  const isLow = batteries.some((battery) => battery.level <= lowBatteryThreshold);

  context.save();
  context.fillStyle = "rgba(13, 24, 34, 0.92)";
  context.strokeStyle = "rgba(232, 189, 133, 0.55)";
  context.lineWidth = 1;
  context.fillRect(panelX, panelY, panelWidth, panelHeight);
  context.strokeRect(panelX, panelY, panelWidth, panelHeight);

  const degrees = ((mirror.angle * 180 / Math.PI) % 360 + 360) % 360;
  context.font = "10px Consolas, monospace";
  context.textAlign = "left";
  context.fillStyle = "#f3d9a1";
  context.fillText(`MIRROR ${Math.round(degrees)}° · Q/E`, barX, panelY + 14);

  batteries.forEach((battery, index) => {
    const labelY = panelY + 31 + index * 18;
    const barY = labelY + 3;
    const barColor = battery.level <= lowBatteryThreshold ? "#e67e53" : "#e8bd85";

    context.fillStyle = "#d1d0c8";
    context.textAlign = "left";
    context.fillText(`BATTERY ${index + 1}`, barX, labelY);
    context.textAlign = "right";
    context.fillText(`${Math.round(battery.level)}%`, barX + barWidth, labelY);

    context.fillStyle = "#364a4e";
    context.fillRect(barX, barY, barWidth, 6);
    context.fillStyle = barColor;
    context.fillRect(barX, barY, barWidth * (battery.level / 100), 6);
  });

  context.textAlign = "left";
  context.fillStyle = isLow ? "#ff9b70" : "#9da9a7";
  context.fillText(
    isLow ? "LOW BATTERY" : "HOLD SHIFT TO DASH",
    barX,
    panelY + 77
  );
  context.restore();
}

function updateGame(time) {
  if (gameCompleted) return;
  const elapsed = previousFrameTime ? Math.min((time - previousFrameTime) / 1000, 0.05) : 0;
  previousFrameTime = time;
  if (geyserHazardsEnabled) updateGeysers(elapsed);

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
  player.isDashing = isDashing;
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
  player.x += stepX;
  player.y += stepY;
  if (hasMovementInput) totalMovementDistance += Math.hypot(stepX, stepY);
  if (isDashing) dashWasUsed = true;
  keepPlayerInBounds();
  moveEnergyCollectors(elapsed);

  context.clearRect(0, 0, canvasWidth, canvasHeight);
  drawEnvironment();
  drawGeysers(time / 1000);
  const reflectedEnd = drawSunlight();
  updateCollectorLighting(reflectedEnd);
  drawEnergyCollectors();
  drawMirror();
  drawPlayer();
  drawBatteryHud();
  advanceObjectives();
  if (gameCompleted) return;
  requestAnimationFrame(updateGame);
}

document.addEventListener("keydown", (event) => {
  if (!titleScreen.classList.contains("is-playing") || gameCompleted) return;

  const key = event.key.toLowerCase();
  if (key.startsWith("arrow")) event.preventDefault();
  if (["w", "a", "s", "d", "q", "e", "shift", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    keysPressed.add(key);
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
