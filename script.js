"use strict";

// Wait until the HTML document has finished loading
document.addEventListener("DOMContentLoaded", () => {
  // Get references to the DOM elements
  const welcomeScreen = document.getElementById("welcome-screen");
  const howToPlayScreen = document.getElementById("how-to-play-screen");
  const levelSelectScreen = document.getElementById("level-select-screen");
  const gameScreen = document.getElementById("game-screen");

  const startButton = document.getElementById("start-button");
  const howToPlayButton = document.getElementById("how-to-play-button");
  const levelsButton = document.getElementById("levels-button");
  const howToPlayBackButton = document.getElementById("how-to-play-back-button");
  const levelsBackButton = document.getElementById("levels-back-button");
  const level1Button = document.getElementById("level-1-button");

  const checkButton = document.getElementById("check-button");
  const restartButton = document.getElementById("restart-button");
  const homeButton = document.getElementById("home-button");
  const levelDisplay = document.getElementById("level-display");
  const scoreDisplay = document.getElementById("score-display");
  const gameStatus = document.getElementById("game-status");
  const canvasWrapper = document.querySelector(".canvas-wrapper");
  const canvas = document.getElementById("game-canvas");

  // Phase 6 score system state (no new levels or timers yet)
  const totalLevels = 6;
  const targetShapeId = "star";
  const pointsPerCorrect = 10;
  let currentLevel = 1;
  let currentScore = 0;
  let puzzleSolved = false;
  let selectedOptionIndex = null;
  let hoveredOptionIndex = null;
  let statusTimeoutId = null;

  // Ensure the Canvas has proper internal dimensions
  canvas.width = 800;
  canvas.height = 500;

  // Get the 2D drawing context from the HTML5 Canvas
  const ctx = canvas.getContext("2d");

  // Layout definitions for the three clickable shadow options below the star object
  const shadowOptions = [
    { id: "triangle", label: "OPTION 1", x: 57, y: 272, width: 210, height: 190 },
    { id: "star", label: "OPTION 2", x: 295, y: 272, width: 210, height: 190 },
    { id: "hexagon", label: "OPTION 3", x: 533, y: 272, width: 210, height: 190 }
  ];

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

  // Trace a 5-point star path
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

  // Trace a regular polygon path (used for Triangle and Hexagon shadow options)
  function tracePolygonPath(cx, cy, radius, sides) {
    const step = (Math.PI * 2) / sides;
    let angle = -Math.PI / 2;

    ctx.beginPath();
    for (let i = 0; i < sides; i += 1) {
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

  // Trace the requested silhouette shape at (cx, cy)
  function traceShapeById(shapeId, cx, cy) {
    if (shapeId === "star") {
      traceStarPath(cx, cy, 56, 25, 5);
    } else if (shapeId === "triangle") {
      tracePolygonPath(cx, cy + 10, 58, 3);
    } else if (shapeId === "hexagon") {
      tracePolygonPath(cx, cy, 54, 6);
    }
  }

  // Draw the colourful Star object card at the top center
  function drawObjectSection() {
    const cardX = 210;
    const cardY = 34;
    const cardWidth = 380;
    const cardHeight = 196;
    const centerX = cardX + cardWidth / 2;

    ctx.save();
    traceRoundedRect(cardX, cardY, cardWidth, cardHeight, 16);
    ctx.fillStyle = "rgba(30, 27, 75, 0.75)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.stroke();

    // "OBJECT" label
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#38bdf8";
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("OBJECT", centerX, cardY + 24);

    // Divider line
    ctx.beginPath();
    ctx.moveTo(cardX + 36, cardY + 42);
    ctx.lineTo(cardX + cardWidth - 36, cardY + 42);
    ctx.strokeStyle = "rgba(167, 139, 250, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    drawStarObject(centerX, 146, 62, 28);
  }

  // Draw the colourful Star object
  function drawStarObject(cx, cy, outerRadius, innerRadius) {
    ctx.save();

    // Soft warm glow behind the star
    ctx.shadowColor = "rgba(251, 191, 36, 0.55)";
    ctx.shadowBlur = 22;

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
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#fef08a";
    ctx.stroke();

    // Subtle inner highlight star
    traceStarPath(cx, cy, outerRadius * 0.55, innerRadius * 0.55, 5);
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fill();

    ctx.restore();
  }

  // Draw one clickable shadow option card below the star object
  function drawShadowOptionCard(option, isSelected, isHovered) {
    const centerX = option.x + option.width / 2;
    const shapeCenterY = option.y + 84;

    ctx.save();

    // Card background & selection/hover border
    traceRoundedRect(option.x, option.y, option.width, option.height, 16);

    if (isSelected) {
      ctx.shadowColor = "rgba(168, 85, 247, 0.9)";
      ctx.shadowBlur = 22;
      ctx.fillStyle = "rgba(126, 34, 206, 0.45)";
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#c084fc";
      ctx.stroke();

      // Inner accent ring for extra visual clarity
      traceRoundedRect(
        option.x + 5,
        option.y + 5,
        option.width - 10,
        option.height - 10,
        12
      );
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(233, 213, 255, 0.5)";
      ctx.stroke();
    } else if (isHovered) {
      ctx.fillStyle = "rgba(76, 29, 149, 0.44)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(192, 132, 252, 0.8)";
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(49, 46, 129, 0.36)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Soft spotlight behind the dark silhouette so each shape stands out
    const spotlight = ctx.createRadialGradient(
      centerX,
      shapeCenterY,
      10,
      centerX,
      shapeCenterY,
      68
    );
    spotlight.addColorStop(
      0,
      isSelected ? "rgba(216, 180, 254, 0.38)" : "rgba(167, 139, 250, 0.28)"
    );
    spotlight.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = spotlight;
    ctx.beginPath();
    ctx.arc(centerX, shapeCenterY, 68, 0, Math.PI * 2);
    ctx.fill();

    // Dark shadow silhouette
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    traceShapeById(option.id, centerX, shapeCenterY);
    ctx.fillStyle = "#060411";
    ctx.fill();

    // Subtle rim around the silhouette
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = isSelected
      ? "rgba(216, 180, 254, 0.6)"
      : "rgba(167, 139, 250, 0.35)";
    ctx.stroke();

    // Option label at the bottom of the card
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isSelected ? "#f3e8ff" : "#cbd5e1";
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(option.label, centerX, option.y + option.height - 22);

    ctx.restore();
  }

  // Draw the central puzzle section with the Object and 3 Shadow Options below it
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
    traceRoundedRect(24, 18, canvas.width - 48, canvas.height - 36, 20);
    ctx.fillStyle = "rgba(15, 23, 42, 0.36)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
    ctx.stroke();

    // Top section: Star object
    drawObjectSection();

    // Middle prompt label
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e2e8f0";
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("MATCH THE SHADOW", canvas.width / 2, 250);
    ctx.restore();

    // Bottom section: three separate clickable shadow options
    shadowOptions.forEach((option, index) => {
      drawShadowOptionCard(
        option,
        selectedOptionIndex === index,
        hoveredOptionIndex === index
      );
    });
  }

  // Convert a pointer/mouse event into internal Canvas (800x500) coordinates
  function getCanvasCoordinates(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  }

  // Return the index of the shadow option card under (x, y), or null if none
  function findOptionAtPoint(x, y) {
    for (let i = 0; i < shadowOptions.length; i += 1) {
      const option = shadowOptions[i];
      const insideX = x >= option.x && x <= option.x + option.width;
      const insideY = y >= option.y && y <= option.y + option.height;
      if (insideX && insideY) {
        return i;
      }
    }
    return null;
  }

  // Handle clicking a shadow option (allows switching selection freely)
  function handleCanvasClick(event) {
    const point = getCanvasCoordinates(event);
    const clickedIndex = findOptionAtPoint(point.x, point.y);

    if (clickedIndex !== null) {
      selectedOptionIndex = clickedIndex;
      clearStatusMessage();
      drawPuzzleScene();
      console.log(`SHADOW CODE: Selected ${shadowOptions[clickedIndex].label}.`);
    }
  }

  // Update cursor and subtle hover highlight when moving across shadow options
  function handleCanvasMouseMove(event) {
    const point = getCanvasCoordinates(event);
    const nextHoverIndex = findOptionAtPoint(point.x, point.y);

    canvas.style.cursor = nextHoverIndex !== null ? "pointer" : "default";
    if (nextHoverIndex !== hoveredOptionIndex) {
      hoveredOptionIndex = nextHoverIndex;
      drawPuzzleScene();
    }
  }

  function handleCanvasMouseLeave() {
    canvas.style.cursor = "default";
    if (hoveredOptionIndex !== null) {
      hoveredOptionIndex = null;
      drawPuzzleScene();
    }
  }

  // Clear the status message and any status style classes
  function clearStatusMessage() {
    if (statusTimeoutId !== null) {
      clearTimeout(statusTimeoutId);
      statusTimeoutId = null;
    }
    if (gameStatus) {
      gameStatus.textContent = "";
      gameStatus.classList.remove("status-success", "status-error", "status-warning");
    }
  }

  // Display a styled feedback message with an optional auto-clear timeout
  function setStatusMessage(text, statusClass, autoClearMs) {
    clearStatusMessage();
    if (!gameStatus) {
      return;
    }
    gameStatus.textContent = text;
    if (statusClass) {
      gameStatus.classList.add(statusClass);
    }
    if (autoClearMs) {
      statusTimeoutId = setTimeout(() => {
        clearStatusMessage();
      }, autoClearMs);
    }
  }

  // Validate whether the currently selected shadow matches the star object
  function checkAnswer() {
    if (selectedOptionIndex === null) {
      setStatusMessage("Please select a shadow first.", "status-warning");
      console.log("SHADOW CODE: Check Answer clicked with no selection.");
      return;
    }

    const selectedOption = shadowOptions[selectedOptionIndex];
    if (selectedOption.id === targetShapeId) {
      if (!puzzleSolved) {
        currentScore += pointsPerCorrect;
        puzzleSolved = true;
        updateHud();
        triggerResetFlash(scoreDisplay);
      }
      setStatusMessage("Correct! Great job!", "status-success");
      console.log(`SHADOW CODE: Correct shadow selected. Score: ${currentScore}`);
    } else {
      setStatusMessage("Not quite! Try again.", "status-error");
      console.log(`SHADOW CODE: Wrong shadow selected. Score: ${currentScore}`);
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

  // All top-level screen views for clean single-view navigation
  const allScreens = [
    welcomeScreen,
    howToPlayScreen,
    levelSelectScreen,
    gameScreen
  ];

  // Show one screen view at a time and hide all others
  function showScreen(targetScreen) {
    clearStatusMessage();
    hoveredOptionIndex = null;
    allScreens.forEach((screen) => {
      if (screen) {
        screen.classList.toggle("hidden", screen !== targetScreen);
      }
    });
  }

  // Switch from the Main Menu (or Level 1) to the Game Screen
  function startGame() {
    currentLevel = 1;
    currentScore = 0;
    puzzleSolved = false;
    selectedOptionIndex = null;
    showScreen(gameScreen);
    updateHud();
    drawPuzzleScene();
    console.log("SHADOW CODE: Game Screen opened.");
  }

  // Open the How to Play Screen
  function openHowToPlay() {
    showScreen(howToPlayScreen);
    console.log("SHADOW CODE: How to Play Screen opened.");
  }

  // Open the Level Selection Screen
  function openLevelSelect() {
    showScreen(levelSelectScreen);
    console.log("SHADOW CODE: Level Selection Screen opened.");
  }

  // Reset Level, Score, selection, and Canvas puzzle display without reloading the page
  function restartGame() {
    currentLevel = 1;
    currentScore = 0;
    puzzleSolved = false;
    selectedOptionIndex = null;
    hoveredOptionIndex = null;
    updateHud();
    drawPuzzleScene();

    // Show clear visual confirmation that Restart worked
    triggerResetFlash(levelDisplay);
    triggerResetFlash(scoreDisplay);
    triggerResetFlash(canvasWrapper);

    setStatusMessage(
      "Game restarted! Level reset to 1 / 6 and Score reset to 0.",
      null,
      2500
    );

    console.log("SHADOW CODE: Game layout restarted (Level 1 / 6, Score: 0).");
  }

  // Return to the Main Menu from any screen (Home or Back)
  function goHome() {
    showScreen(welcomeScreen);
    console.log("SHADOW CODE: Returned to Main Menu.");
  }

  // Initialize HUD, Canvas puzzle display, and Main Menu view, then attach listeners
  updateHud();
  drawPuzzleScene();
  showScreen(welcomeScreen);

  canvas.addEventListener("click", handleCanvasClick);
  canvas.addEventListener("mousemove", handleCanvasMouseMove);
  canvas.addEventListener("mouseleave", handleCanvasMouseLeave);

  if (startButton) {
    startButton.addEventListener("click", startGame);
  }
  if (howToPlayButton) {
    howToPlayButton.addEventListener("click", openHowToPlay);
  }
  if (levelsButton) {
    levelsButton.addEventListener("click", openLevelSelect);
  }
  if (howToPlayBackButton) {
    howToPlayBackButton.addEventListener("click", goHome);
  }
  if (levelsBackButton) {
    levelsBackButton.addEventListener("click", goHome);
  }
  if (level1Button) {
    level1Button.addEventListener("click", startGame);
  }
  if (checkButton) {
    checkButton.addEventListener("click", checkAnswer);
  }
  if (restartButton) {
    restartButton.addEventListener("click", restartGame);
  }
  if (homeButton) {
    homeButton.addEventListener("click", goHome);
  }

  console.log("SHADOW CODE: Game navigation and Phase 6 score system loaded successfully.");
});
