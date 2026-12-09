const startButton = document.querySelector("#start-button");
const startNote = document.querySelector("#start-note");
const titleScreen = document.querySelector(".title-screen");
const gameCanvas = document.querySelector("#game-canvas");
const context = gameCanvas.getContext("2d");

startButton.addEventListener("click", () => {
  startNote.textContent =
    "Expedition briefing ready. Next, we’ll build the playable geyser valley.";
  startButton.querySelector("span:first-child").textContent = "Briefing received";
  startButton.disabled = true;
  titleScreen.classList.add("is-playing");
  resizeCanvas();
  requestAnimationFrame(updateGame);
});

const keysPressed = new Set();
const player = {
  x: 0,
  y: 0,
  radius: 16,
  speed: 240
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

let canvasWidth = 0;
let canvasHeight = 0;
let previousFrameTime = 0;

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
  } else {
    player.x = (player.x / oldWidth) * canvasWidth;
    player.y = (player.y / oldHeight) * canvasHeight;
    for (const collector of energyCollectors) {
      collector.x = (collector.x / oldWidth) * canvasWidth;
      collector.y = (collector.y / oldHeight) * canvasHeight;
    }
  }

  keepPlayerInBounds();
  for (const collector of energyCollectors) {
    keepCollectorInBounds(collector);
  }
}

function keepPlayerInBounds() {
  player.x = Math.max(player.radius, Math.min(canvasWidth - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(canvasHeight - player.radius, player.y));
}

function drawPlayer() {
  context.save();
  context.translate(player.x, player.y);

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

  const degrees = ((mirror.angle * 180 / Math.PI) % 360 + 360) % 360;
  context.fillStyle = "#f3d9a1";
  context.font = "12px Consolas, monospace";
  context.textAlign = "right";
  context.fillText(
    `MIRROR ${Math.round(degrees)}° · Q / E`,
    canvasWidth - 14,
    24
  );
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
  for (const collector of energyCollectors) {
    collector.isLit = isBeamTouchingCollector(collector, beamEnd);
  }
}

function updateGame(time) {
  const elapsed = previousFrameTime ? Math.min((time - previousFrameTime) / 1000, 0.05) : 0;
  previousFrameTime = time;

  let horizontal = 0;
  let vertical = 0;

  if (keysPressed.has("a") || keysPressed.has("arrowleft")) horizontal -= 1;
  if (keysPressed.has("d") || keysPressed.has("arrowright")) horizontal += 1;
  if (keysPressed.has("w") || keysPressed.has("arrowup")) vertical -= 1;
  if (keysPressed.has("s") || keysPressed.has("arrowdown")) vertical += 1;

  let mirrorRotation = 0;
  if (keysPressed.has("q")) mirrorRotation -= 1;
  if (keysPressed.has("e")) mirrorRotation += 1;
  mirror.angle = (mirror.angle + mirrorRotation * mirror.rotationSpeed * elapsed) % (Math.PI * 2);

  const directionLength = Math.hypot(horizontal, vertical) || 1;
  player.x += (horizontal / directionLength) * player.speed * elapsed;
  player.y += (vertical / directionLength) * player.speed * elapsed;
  keepPlayerInBounds();
  moveEnergyCollectors(elapsed);

  context.clearRect(0, 0, canvasWidth, canvasHeight);
  const reflectedEnd = drawSunlight();
  updateCollectorLighting(reflectedEnd);
  drawEnergyCollectors();
  drawMirror();
  drawPlayer();
  requestAnimationFrame(updateGame);
}

document.addEventListener("keydown", (event) => {
  if (!titleScreen.classList.contains("is-playing")) return;

  const key = event.key.toLowerCase();
  if (key.startsWith("arrow")) event.preventDefault();
  if (["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    keysPressed.add(key);
  }
});

document.addEventListener("keyup", (event) => {
  keysPressed.delete(event.key.toLowerCase());
});

window.addEventListener("blur", () => {
  keysPressed.clear();
});

window.addEventListener("resize", () => {
  if (titleScreen.classList.contains("is-playing")) resizeCanvas();
});
