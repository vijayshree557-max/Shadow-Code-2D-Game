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

  // Phase 3 puzzle display state (no drag-and-drop, matching, or scoring gameplay yet)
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

  // Trace a rounded rectangle path for clean puzzle cards and panels
  function traceRoundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  // Trace a 5-point star path so both the object and its shadow share the exact shape
  function traceStarPath(cx, cy, outerRadius, innerRadius, points) {
    const step = Math.PI / points;
    let angle = -Math.PI / 2;

    ctx.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      angle += step;
    }
    ctx.closePath();
  }

  // Draw one puzzle card container with a top label
  function drawPuzzleCard(x, y, width, height, label, options) {
    ctx.save();
    traceRoundedRect(x, y, width, height, 18);
    ctx.fillStyle = options.fillStyle;
    ctx.fill();

    ctx.lineWidth = 2;
    ctx.strokeStyle = options.strokeStyle;
    if (options.dashed) {
      ctx.setLineDash([8, 6]);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Label header badge inside each card
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = options.labelColor;
    ctx.font = options.labelFont;
    ctx.fillText(label, x + width / 2, y + 38);

    // Subtle divider line under the label
    ctx.beginPath();
    ctx.moveTo(x + 28, y + 64);
    ctx.lineTo(x + width - 28, y + 64);
    ctx.strokeStyle = "rgba(167, 139, 250, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Draw the colourful Star object on the left side
  function drawStarObject(cx, cy, outerRadius, innerRadius) {
    ctx.save();

    // Soft warm glow behind the star
    ctx.shadowColor = "rgba(251, 191, 36, 0.55)";
    ctx.shadowBlur = 24;

    // Bright gold-to-coral gradient fill
    const starGradient = ctx.createLinearGradient(
      cx - outerRadius,
      cy - outerRadius,
      cx + outerRadius,
      cy + outerRadius
    );
    starGradient.addColorStop(0, "#fde047");
    starGradient.addColorStop(0.55, "#f59e0b");
    starGradient.addColorStop(1, "#ec4899");

    traceStarPath(cx, cy, outerRadius, innerRadius, 5);
    ctx.fillStyle = starGradient;
    ctx.fill();

    // Crisp bright outline
    ctx.shadowBlur = 0;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fef08a";
    ctx.stroke();

    // Subtle inner highlight star for extra polish
    traceStarPath(cx, cy, outerRadius * 0.55, innerRadius * 0.55, 5);
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fill();

    ctx.restore();
  }

  // Draw the dark shadow silhouette of the same Star on the right side
  function drawStarShadow(cx, cy, outerRadius, innerRadius) {
    ctx.save();

    // Soft purple backlight halo so the dark silhouette stands out clearly
    const spotlight = ctx.createRadialGradient(cx, cy, 18, cx, cy, outerRadius + 36);
    spotlight.addColorStop(0, "rgba(167, 139, 250, 0.32)");
    spotlight.addColorStop(0.7, "rgba(56, 189, 248, 0.12)");
    spotlight.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = spotlight;
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius + 36, 0, Math.PI * 2);
    ctx.fill();

    // Deep dark shadow silhouette
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;

    traceStarPath(cx, cy, outerRadius, innerRadius, 5);
    ctx.fillStyle = "#060411";
    ctx.fill();

    // Subtle rim outline so the dark edges stay sharp
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(167, 139, 250, 0.35)";
    ctx.stroke();

    ctx.restore();
  }

  // Draw the central puzzle section with the Object and its Shadow silhouette
  function drawPuzzleScene() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dark purple gradient background
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#1a0b2e");
    gradient.addColorStop(0.55, "#2e1065");
    gradient.addColorStop(1, "#172554");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle background grid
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

    // Outer central puzzle stage frame
    traceRoundedRect(32, 26, canvas.width - 64, canvas.height - 52, 22);
    ctx.fillStyle = "rgba(15, 23, 42, 0.36)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
    ctx.stroke();

    // Left card: original colourful Star object
    const leftCardX = 62;
    const cardY = 54;
    const cardWidth = 312;
    const cardHeight = 392;
    drawPuzzleCard(leftCardX, cardY, cardWidth, cardHeight, "OBJECT", {
      fillStyle: "rgba(30, 27, 75, 0.72)",
      strokeStyle: "rgba(56, 189, 248, 0.55)",
      labelColor: "#38bdf8",
      labelFont: 'bold 24px "Segoe UI", system-ui, sans-serif',
      dashed: false
    });

    // Right card: dark shadow silhouette
    const rightCardX = 426;
    drawPuzzleCard(rightCardX, cardY, cardWidth, cardHeight, "MATCH THE SHADOW", {
      fillStyle: "rgba(49, 46, 129, 0.4)",
      strokeStyle: "rgba(167, 139, 250, 0.65)",
      labelColor: "#e2e8f0",
      labelFont: 'bold 22px "Segoe UI", system-ui, sans-serif',
      dashed: true
    });

    // Subtle connector arrow between Object and Shadow cards
    ctx.save();
    ctx.fillStyle = "rgba(167, 139, 250, 0.85)";
    ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("→", canvas.width / 2, 265);
    ctx.restore();

    // Large, clearly visible Star and matching Shadow silhouette
    const starOuterRadius = 96;
    const starInnerRadius = 44;
    const starY = 272;
    drawStarObject(leftCardX + cardWidth / 2, starY, starOuterRadius, starInnerRadius);
    drawStarShadow(rightCardX + cardWidth / 2, starY, starOuterRadius, starInnerRadius);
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
    drawPuzzleScene();
    console.log("SHADOW CODE: Puzzle scene opened.");
  }

  // Reset Level, Score, and Canvas puzzle display without reloading the page
  function restartGame() {
    currentLevel = 1;
    currentScore = 0;
    updateHud();
    drawPuzzleScene();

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

  // Initialize HUD and Canvas puzzle display, then attach button listeners
  updateHud();
  drawPuzzleScene();
  if (startButton) {
    startButton.addEventListener("click", startGame);
  }
  if (restartButton) {
    restartButton.addEventListener("click", restartGame);
  }
  if (homeButton) {
    homeButton.addEventListener("click", goHome);
  }

  console.log("SHADOW CODE: Phase 3 puzzle object design loaded successfully.");
});
