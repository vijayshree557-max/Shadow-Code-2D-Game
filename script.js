"use strict";

// Wait until the HTML document has finished loading
document.addEventListener("DOMContentLoaded", () => {
  // Get references to the DOM elements
  const welcomeScreen = document.getElementById("welcome-screen");
  const gameScreen = document.getElementById("game-screen");
  const startButton = document.getElementById("start-button");
  const restartButton = document.getElementById("restart-button");
  const homeButton = document.getElementById("home-button");
  const levelDisplay = document.getElementById("level-display");
  const scoreDisplay = document.getElementById("score-display");
  const gameStatus = document.getElementById("game-status");
  const canvasWrapper = document.querySelector(".canvas-wrapper");
  const canvas = document.getElementById("game-canvas");

  // Phase 2 layout state (no puzzle gameplay yet)
  const totalLevels = 6;
  let currentLevel = 1;
  let currentScore = 0;
  let statusTimeoutId = null;

  // Ensure the Canvas has proper internal dimensions
  canvas.width = 800;
  canvas.height = 500;

  // Get the 2D drawing context from the HTML5 Canvas
  const ctx = canvas.getContext("2d");

  // Update the Level and Score displays in the game header
  function updateHud() {
    levelDisplay.textContent = `Level ${currentLevel} / ${totalLevels}`;
    scoreDisplay.textContent = `Score: ${currentScore}`;
  }

  // Draw the central puzzle stage placeholder on the Canvas
  function drawGameAreaPlaceholder() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dark purple gradient background
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#1a0b2e");
    gradient.addColorStop(0.55, "#2e1065");
    gradient.addColorStop(1, "#172554");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle background grid for the future shadow puzzle board
    ctx.strokeStyle = "rgba(167, 139, 250, 0.08)";
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = gridSize; x < canvas.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = gridSize; y < canvas.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Clearly visible central puzzle stage border
    const stageMarginX = 60;
    const stageMarginY = 45;
    ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
    ctx.fillRect(
      stageMarginX,
      stageMarginY,
      canvas.width - stageMarginX * 2,
      canvas.height - stageMarginY * 2
    );
    ctx.strokeStyle = "rgba(167, 139, 250, 0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      stageMarginX,
      stageMarginY,
      canvas.width - stageMarginX * 2,
      canvas.height - stageMarginY * 2
    );

    // Placeholder messages inside the central puzzle area
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f1f5f9";
    ctx.font = 'bold 32px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("SHADOW CODE GAME AREA", canvas.width / 2, canvas.height / 2 - 22);

    ctx.fillStyle = "#38bdf8";
    ctx.font = '600 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      "Get Ready for the Shadow Challenge!",
      canvas.width / 2,
      canvas.height / 2 + 24
    );
  }

  // Clear the temporary status message if one is showing
  function clearStatusMessage() {
    if (statusTimeoutId !== null) {
      clearTimeout(statusTimeoutId);
      statusTimeoutId = null;
    }
    if (gameStatus) {
      gameStatus.textContent = "";
    }
  }

  // Briefly highlight an element to show visual feedback on restart
  function triggerResetFlash(element) {
    if (!element) {
      return;
    }
    element.classList.remove("reset-flash");
    void element.offsetWidth; // Force reflow so repeated clicks replay the animation
    element.classList.add("reset-flash");
  }

  // Switch from the welcome screen to the game area
  function startGame() {
    welcomeScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");
    clearStatusMessage();
    updateHud();
    drawGameAreaPlaceholder();
    console.log("SHADOW CODE: Game layout opened.");
  }

  // Reset Level, Score, and Canvas game area without reloading the page
  function restartGame() {
    currentLevel = 1;
    currentScore = 0;
    updateHud();
    drawGameAreaPlaceholder();

    // Show clear visual confirmation that Restart worked
    triggerResetFlash(levelDisplay);
    triggerResetFlash(scoreDisplay);
    triggerResetFlash(canvasWrapper);

    clearStatusMessage();
    if (gameStatus) {
      gameStatus.textContent = "Game restarted! Level reset to 1 / 6 and Score reset to 0.";
      statusTimeoutId = setTimeout(() => {
        gameStatus.textContent = "";
        statusTimeoutId = null;
      }, 2500);
    }

    console.log("SHADOW CODE: Game layout restarted (Level 1 / 6, Score: 0).");
  }

  // Return from the game area to the main menu
  function goHome() {
    clearStatusMessage();
    gameScreen.classList.add("hidden");
    welcomeScreen.classList.remove("hidden");
    console.log("SHADOW CODE: Returned to main menu.");
  }

  // Initialize HUD and Canvas placeholder, then attach button listeners
  updateHud();
  drawGameAreaPlaceholder();
  if (startButton) {
    startButton.addEventListener("click", startGame);
  }
  if (restartButton) {
    restartButton.addEventListener("click", restartGame);
  }
  if (homeButton) {
    homeButton.addEventListener("click", goHome);
  }

  console.log("SHADOW CODE: Phase 2 game layout loaded successfully.");
});
