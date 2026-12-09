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

  if (oldWidth === 0 || oldHeight === 0) {
    player.x = canvasWidth / 2;
    player.y = canvasHeight / 2;
  } else {
    player.x = (player.x / oldWidth) * canvasWidth;
    player.y = (player.y / oldHeight) * canvasHeight;
  }

  keepPlayerInBounds();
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

function updateGame(time) {
  const elapsed = previousFrameTime ? Math.min((time - previousFrameTime) / 1000, 0.05) : 0;
  previousFrameTime = time;

  let horizontal = 0;
  let vertical = 0;

  if (keysPressed.has("a") || keysPressed.has("arrowleft")) horizontal -= 1;
  if (keysPressed.has("d") || keysPressed.has("arrowright")) horizontal += 1;
  if (keysPressed.has("w") || keysPressed.has("arrowup")) vertical -= 1;
  if (keysPressed.has("s") || keysPressed.has("arrowdown")) vertical += 1;

  const directionLength = Math.hypot(horizontal, vertical) || 1;
  player.x += (horizontal / directionLength) * player.speed * elapsed;
  player.y += (vertical / directionLength) * player.speed * elapsed;
  keepPlayerInBounds();

  context.clearRect(0, 0, canvasWidth, canvasHeight);
  drawPlayer();
  requestAnimationFrame(updateGame);
}

document.addEventListener("keydown", (event) => {
  if (!titleScreen.classList.contains("is-playing")) return;

  const key = event.key.toLowerCase();
  if (key.startsWith("arrow")) event.preventDefault();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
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
