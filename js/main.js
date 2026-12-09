const startButton = document.querySelector("#start-button");
const startNote = document.querySelector("#start-note");

startButton.addEventListener("click", () => {
  startNote.textContent =
    "Expedition briefing ready. Next, we’ll build the playable geyser valley.";
  startButton.querySelector("span:first-child").textContent = "Briefing received";
  startButton.disabled = true;
});
