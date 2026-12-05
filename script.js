"use strict";

function getShadowCodeStarRating(score) {
  if (score >= 40) return 3;
  if (score >= 30) return 2;
  if (score >= 20) return 1;
  return 0;
}

// Wait until the HTML document has finished loading
document.addEventListener("DOMContentLoaded", () => {
  // Get references to the DOM elements
  const welcomeScreen = document.getElementById("welcome-screen");
  const howToPlayScreen = document.getElementById("how-to-play-screen");
  const levelSelectScreen = document.getElementById("level-select-screen");
  const memoryStageSelectScreen = document.getElementById("memory-stage-select-screen");
  const advancedStageSelectScreen = document.getElementById("advanced-stage-select-screen");
  const shadowStageSelectScreen = document.getElementById("shadow-stage-select-screen");
  const gameScreen = document.getElementById("game-screen");
  const completionScreen = document.getElementById("completion-screen");

  const startButton = document.getElementById("start-button");
  const howToPlayButton = document.getElementById("how-to-play-button");
  const levelsButton = document.getElementById("levels-button");
  const howToPlayBackButton = document.getElementById("how-to-play-back-button");
  const levelsBackButton = document.getElementById("levels-back-button");
  const levelPlayButtons = document.querySelectorAll(".level-card[data-level]");
  const stageSelectionGroups = [
    {
      level: 4,
      screen: memoryStageSelectScreen,
      backButton: document.getElementById("memory-stages-back-button"),
      stageButtonPrefix: "memory-stage-"
    },
    {
      level: 5,
      screen: advancedStageSelectScreen,
      backButton: document.getElementById("advanced-stages-back-button"),
      stageButtonPrefix: "advanced-stage-"
    },
    {
      level: 6,
      screen: shadowStageSelectScreen,
      backButton: document.getElementById("shadow-stages-back-button"),
      stageButtonPrefix: "shadow-stage-"
    },
    {
      level: 7,
      screen: document.getElementById("expert-stage-select-screen"),
      backButton: document.getElementById("expert-stages-back-button"),
      stageButtonPrefix: "expert-stage-"
    }
  ];

  const checkButton = document.getElementById("check-button");
  const nextPuzzleButton = document.getElementById("next-puzzle-button");
  const gameBackButton = document.getElementById("back-button");
  const restartButton = document.getElementById("restart-button");
  const homeButton = document.getElementById("home-button");
  const playAgainButton = document.getElementById("play-again-button");
  const nextStageButton = document.getElementById("next-stage-button");
  const completionRestartButton = document.getElementById("completion-restart-button");
  const completionBackButton = document.getElementById("completion-back-button");
  const completionHomeButton = document.getElementById("completion-home-button");
  const completionBadge = document.getElementById("completion-badge");
  const completionTitle = document.getElementById("completion-title");
  const completionSubtitle = document.getElementById("completion-subtitle");
  const levelDisplay = document.getElementById("level-display");
  const scoreDisplay = document.getElementById("score-display");
  const completionScore = document.getElementById("completion-score");
  const completionCount = document.getElementById("completion-count");
  const completionStars = document.getElementById("completion-stars");
  const starRatingLabel = document.getElementById("star-rating-label");
  const achievementList = document.getElementById("achievement-list");
  const achievementNotification = document.getElementById("achievement-notification");
  const soundToggleButtons = document.querySelectorAll(".sound-toggle");
  const gameStatus = document.getElementById("game-status");
  const canvasWrapper = document.querySelector(".canvas-wrapper");
  const canvas = document.getElementById("game-canvas");

  // Game state (navigation, answer validation, and score system)
  const pointsPerCorrect = 10;
  let targetShapeId = null;
  let currentLevel = 1;
  let currentStage = 1;
  let currentRoundIndex = 0;
  let currentScore = 0;
  let puzzleSolved = false;
  let selectedOptionIndex = null;
  let hoveredOptionIndex = null;
  let statusTimeoutId = null;
  let expertLightAnimationFrame = null;
  const soundPreferenceKey = "shadow-code-sound-enabled-v1";

  function loadSoundPreference() {
    try {
      return localStorage.getItem(soundPreferenceKey) !== "false";
    } catch (error) {
      console.warn("SHADOW CODE: Could not load sound preference.", error);
      return true;
    }
  }

  let soundEnabled = loadSoundPreference();
  let audioContext = null;

  // Ensure the Canvas has proper internal dimensions
  canvas.width = 800;
  canvas.height = 500;

  // Get the 2D drawing context from the HTML5 Canvas
  const ctx = canvas.getContext("2d");

  // Layout definitions for the clickable shadow options below the current target
  let shadowOptions = [];
  function generateShadowOptions() {
    const cardWidth = 168;
    const sidePadding = 40;
    const shuffledObjects = [...puzzleObjects];
    for (let index = shuffledObjects.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [shuffledObjects[index], shuffledObjects[randomIndex]] = [
        shuffledObjects[randomIndex],
        shuffledObjects[index]
      ];
    }
    const optionCount = shuffledObjects.length;
    const gap = optionCount > 1
      ? (canvas.width - sidePadding * 2 - cardWidth * optionCount) / (optionCount - 1)
      : 0;
    const startX = sidePadding;
    shadowOptions = shuffledObjects.map((obj, i) => ({
      id: obj.id,
      label: `OPTION ${i + 1}`,
      x: startX + i * (cardWidth + gap),
      y: 268,
      width: cardWidth,
      height: 192
    }));
  }

  // Update the Level and Score displays in the game header
  function updateHud() {
    const levelStageLabel = currentLevel === 1
      ? ""
      : `Level ${currentLevel} · Stage ${currentStage} · `;
    levelDisplay.textContent = `${levelStageLabel}Round ${currentRoundIndex + 1} / ${totalRounds}`;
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

  // Trace a regular polygon path (used for Triangle, Hexagon, etc.)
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

  // Reusable puzzle object registry — add new objects here for future levels
  const puzzleObjects = [
    {
      id: "star",
      label: "Star",
      gradientColors: ["#fde047", "#f59e0b", "#ec4899"],
      borderColor: "#fef08a",
      glowColor: "rgba(251, 191, 36, 0.55)",
      tracePath(cx, cy, size) {
        traceStarPath(cx, cy, size, size * 0.45, 5);
      }
    },
    {
      id: "circle",
      label: "Circle",
      gradientColors: ["#67e8f9", "#38bdf8", "#3b82f6"],
      borderColor: "#bae6fd",
      glowColor: "rgba(56, 189, 248, 0.55)",
      tracePath(cx, cy, size) {
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.9, 0, Math.PI * 2);
        ctx.closePath();
      }
    },
    {
      id: "square",
      label: "Square",
      gradientColors: ["#6ee7b7", "#10b981", "#0d9488"],
      borderColor: "#a7f3d0",
      glowColor: "rgba(16, 185, 129, 0.5)",
      tracePath(cx, cy, size) {
        const half = size * 0.82;
        const cornerRadius = Math.max(4, size * 0.24);
        traceRoundedRect(cx - half, cy - half, half * 2, half * 2, cornerRadius);
      }
    },
    {
      id: "triangle",
      label: "Triangle",
      gradientColors: ["#e879f9", "#a855f7", "#6366f1"],
      borderColor: "#f3e8ff",
      glowColor: "rgba(168, 85, 247, 0.55)",
      tracePath(cx, cy, size) {
        tracePolygonPath(cx, cy + size * 0.16, size * 0.98, 3);
      }
    }
  ];

  // Each object in the registry defines one reusable puzzle round.
  const puzzleRounds = puzzleObjects.map((puzzleObject) => puzzleObject.id);
  const totalRounds = puzzleRounds.length;
  const completedRounds = new Set();
  const achievementDefinitions = [
    { id: "first-victory", name: "First Victory", description: "Complete your first puzzle.", icon: "1" },
    { id: "perfect-match", name: "Perfect Match", description: "Match a target with its shadow.", icon: "\u2713" },
    { id: "puzzle-master", name: "Puzzle Master", description: "Complete all four rounds.", icon: "\u2726" },
    { id: "perfect-score", name: "Perfect Score", description: "Earn all 40 points.", icon: "40" }
  ];
  const achievementStorageKey = "shadow-code-unlocked-achievements-v1";
  const unlockedAchievementIds = loadUnlockedAchievementIds();
  const achievementNotificationQueue = [];
  let achievementNotificationTimeout = null;
  targetShapeId = puzzleRounds[currentRoundIndex];

  // Look up a puzzle object definition by its id
  function getPuzzleObjectById(objectId) {
    return puzzleObjects.find((item) => item.id === objectId) || null;
  }

  // Trace any registered puzzle object or distractor silhouette at (cx, cy)
  function traceShapeById(shapeId, cx, cy, size) {
    const registeredObject = getPuzzleObjectById(shapeId);
    if (registeredObject) {
      registeredObject.tracePath(cx, cy, size);
      return;
    }

    if (shapeId === "hexagon") {
      tracePolygonPath(cx, cy, size, 6);
    }
  }

  // Generic renderer for any object defined in puzzleObjects
  function drawPuzzleObject(puzzleObject, cx, cy, size, rotation = 0) {
    ctx.save();
    if (rotation !== 0) {
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      cx = 0;
      cy = 0;
    }

    // Soft glow behind the object
    ctx.shadowColor = puzzleObject.glowColor;
    ctx.shadowBlur = 18;

    // Distinct colour gradient fill
    const fillGradient = ctx.createLinearGradient(
      cx - size,
      cy - size,
      cx + size,
      cy + size
    );
    fillGradient.addColorStop(0, puzzleObject.gradientColors[0]);
    fillGradient.addColorStop(0.55, puzzleObject.gradientColors[1]);
    fillGradient.addColorStop(1, puzzleObject.gradientColors[2]);

    puzzleObject.tracePath(cx, cy, size);
    ctx.fillStyle = fillGradient;
    ctx.fill();

    // Crisp outer border
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = puzzleObject.borderColor;
    ctx.stroke();

    // Subtle inner highlight for depth
    puzzleObject.tracePath(cx, cy, size * 0.55);
    ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
    ctx.fill();

    ctx.restore();
  }

  function drawExpertMovingLight() {
    const lightX = canvas.width / 2 + Math.sin(performance.now() / 620) * 112;
    const beam = ctx.createLinearGradient(lightX, 65, canvas.width / 2, 185);
    beam.addColorStop(0, "rgba(253, 230, 138, 0.26)");
    beam.addColorStop(1, "rgba(253, 230, 138, 0.015)");

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lightX, 64);
    ctx.lineTo(canvas.width / 2 + 95, 188);
    ctx.lineTo(canvas.width / 2 - 95, 188);
    ctx.closePath();
    ctx.fillStyle = beam;
    ctx.fill();

    ctx.shadowColor = "rgba(253, 230, 138, 0.9)";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(lightX, 64, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#fde68a";
    ctx.fill();
    ctx.restore();
  }

  // Draw only the current round's target prominently above the shadow choices.
  function drawCurrentTarget() {
    const targetObject = getPuzzleObjectById(targetShapeId);
    if (!targetObject) {
      return;
    }

    ctx.save();
    traceRoundedRect(250, 28, 300, 194, 18);
    ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(167, 139, 250, 0.55)";
    ctx.stroke();

    if (currentLevel === 7 && currentStage === 1) {
      drawExpertMovingLight();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#c4b5fd";
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("CURRENT TARGET", canvas.width / 2, 52);
    ctx.restore();

    const targetRotation = currentLevel === 7 && currentStage >= 3
      ? (currentRoundIndex + 1) * Math.PI / 14
      : 0;
    drawPuzzleObject(targetObject, canvas.width / 2, 120, 58, targetRotation);

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f8fafc";
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(targetObject.label, canvas.width / 2, 194);
    ctx.restore();
  }

  // Draw one clickable shadow option card below the current target
  function drawShadowOptionCard(option, isSelected, isHovered, optionIndex) {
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

    const complexShadow = currentLevel === 7 && (currentStage === 2 || currentStage === 4);
    if (complexShadow) {
      const projectionCount = currentStage === 4 ? 3 : 2;
      for (let layer = projectionCount; layer > 0; layer -= 1) {
        ctx.save();
        const offsetX = layer * (currentStage === 4 ? 5 : 4);
        const offsetY = layer * (currentStage === 4 ? 3 : 2);
        ctx.translate(centerX + offsetX, shapeCenterY + offsetY);
        if (currentStage === 4) {
          ctx.rotate((optionIndex - currentRoundIndex) * Math.PI / 36);
        }
        ctx.translate(-centerX, -shapeCenterY);
        traceShapeById(option.id, centerX, shapeCenterY, 54);
        ctx.fillStyle = `rgba(10, 7, 22, ${0.22 + layer * 0.08})`;
        ctx.fill();
        ctx.restore();
      }
    }

    // Dark shadow silhouette
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    const optionRotation = currentLevel === 7 && currentStage >= 3
      ? (optionIndex + currentRoundIndex + 1) * Math.PI / 12
      : 0;
    ctx.save();
    ctx.translate(centerX, shapeCenterY);
    ctx.rotate(optionRotation);
    ctx.translate(-centerX, -shapeCenterY);
    traceShapeById(option.id, centerX, shapeCenterY, 54);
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
    ctx.restore();

    // Option label at the bottom of the card
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isSelected ? "#f3e8ff" : "#cbd5e1";
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(option.label, centerX, option.y + option.height - 22);

    ctx.restore();
  }

  // Draw the current target and all four registered shadow options.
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
    traceRoundedRect(24, 16, canvas.width - 48, canvas.height - 32, 20);
    ctx.fillStyle = "rgba(15, 23, 42, 0.36)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
    ctx.stroke();

    // Top section: only the current round's target object
    drawCurrentTarget();

    // Middle prompt label
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e2e8f0";
    ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
    const stagePrompts = ["MOVING LIGHT", "COMPLEX SHADOWS", "SHADOW ROTATION", "EXPERT SHADOW MASTER"];
    const prompt = currentLevel === 7
      ? stagePrompts[currentStage - 1]
      : "MATCH THE SHADOW";
    ctx.fillText(prompt, canvas.width / 2, 247);
    ctx.restore();

    // Bottom section: four separate clickable shadow options
    shadowOptions.forEach((option, index) => {
      drawShadowOptionCard(
        option,
        selectedOptionIndex === index,
        hoveredOptionIndex === index,
        index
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

  function loadUnlockedAchievementIds() {
    try {
      const savedIds = JSON.parse(localStorage.getItem(achievementStorageKey) || "[]");
      if (!Array.isArray(savedIds)) {
        return new Set();
      }
      return new Set(
        savedIds.filter((id) => achievementDefinitions.some((achievement) => achievement.id === id))
      );
    } catch (error) {
      console.warn("SHADOW CODE: Could not load saved achievements.", error);
      return new Set();
    }
  }

  function saveUnlockedAchievementIds() {
    try {
      localStorage.setItem(achievementStorageKey, JSON.stringify([...unlockedAchievementIds]));
    } catch (error) {
      console.warn("SHADOW CODE: Could not save achievements.", error);
    }
  }

  function showNextAchievementNotification() {
    if (achievementNotificationTimeout !== null) {
      return;
    }

    const achievement = achievementNotificationQueue.shift();
    if (!achievement) {
      achievementNotification.classList.add("hidden");
      return;
    }

    achievementNotification.textContent = `Achievement unlocked: ${achievement.name}`;
    achievementNotification.classList.remove("hidden", "achievement-notification-show");
    void achievementNotification.offsetWidth;
    achievementNotification.classList.add("achievement-notification-show");
    achievementNotificationTimeout = setTimeout(() => {
      achievementNotification.classList.remove("achievement-notification-show");
      achievementNotificationTimeout = null;
      showNextAchievementNotification();
    }, 2600);
  }

  function unlockAchievement(achievementId) {
    const achievement = achievementDefinitions.find((item) => item.id === achievementId);
    if (!achievement || unlockedAchievementIds.has(achievementId)) {
      return;
    }

    unlockedAchievementIds.add(achievementId);
    saveUnlockedAchievementIds();
    achievementNotificationQueue.push(achievement);
    showNextAchievementNotification();
  }

  function renderAchievementRewards() {
    achievementList.replaceChildren();
    achievementDefinitions.forEach((achievement) => {
      const unlocked = unlockedAchievementIds.has(achievement.id);
      const card = document.createElement("article");
      card.className = `achievement-card${unlocked ? " is-unlocked" : ""}`;

      const icon = document.createElement("span");
      icon.className = "achievement-icon";
      icon.textContent = achievement.icon;
      icon.setAttribute("aria-hidden", "true");

      const copy = document.createElement("div");
      copy.className = "achievement-copy";
      const name = document.createElement("strong");
      name.textContent = achievement.name;
      const description = document.createElement("span");
      description.textContent = achievement.description;
      copy.append(name, description);

      const status = document.createElement("span");
      status.className = "achievement-status";
      status.textContent = unlocked ? "Unlocked" : "Locked";
      card.append(icon, copy, status);
      achievementList.append(card);
    });
  }

  function renderStarRating(starCount) {
    const stars = [...completionStars.querySelectorAll(".completion-star")];
    stars.forEach((star, index) => {
      star.classList.toggle("is-earned", index < starCount);
      star.style.setProperty("--star-index", index);
    });
    completionStars.setAttribute("aria-label", `${starCount} ${starCount === 1 ? "star" : "stars"} earned`);
    starRatingLabel.textContent = `${starCount} ${starCount === 1 ? "Star" : "Stars"}`;
  }

  // Validate the selected shadow against the current round target.
  function checkAnswer() {
    if (selectedOptionIndex === null) {
      setStatusMessage("Please select a shadow first.", "status-warning");
      console.log("SHADOW CODE: Check Answer clicked with no selection.");
      return;
    }

    const selectedOption = shadowOptions[selectedOptionIndex];
    if (selectedOption.id === targetShapeId) {
      if (!puzzleSolved) {
        puzzleSolved = true;
        if (!completedRounds.has(currentRoundIndex)) {
          const isFirstCompletedPuzzle = completedRounds.size === 0;
          completedRounds.add(currentRoundIndex);
          currentScore += pointsPerCorrect;
          updateHud();
          triggerResetFlash(scoreDisplay);
          if (isFirstCompletedPuzzle) {
            unlockAchievement("first-victory");
          }
        }
        unlockAchievement("perfect-match");
        nextPuzzleButton.classList.remove("hidden");
      }
      setStatusMessage("Correct! Great job!", "status-success");
      console.log(`SHADOW CODE: Correct shadow selected. Score: ${currentScore}`);
    } else {
      setStatusMessage("Wrong answer! Try again!", "status-error");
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
    memoryStageSelectScreen,
    advancedStageSelectScreen,
    shadowStageSelectScreen,
    stageSelectionGroups.find((group) => group.level === 7).screen,
    gameScreen,
    completionScreen
  ];

  function animateExpertMovingLight() {
    if (
      gameScreen.classList.contains("hidden") ||
      currentLevel !== 7 ||
      currentStage !== 1
    ) {
      expertLightAnimationFrame = null;
      return;
    }
    drawPuzzleScene();
    expertLightAnimationFrame = requestAnimationFrame(animateExpertMovingLight);
  }

  function syncExpertLightAnimation() {
    const shouldAnimate =
      !gameScreen.classList.contains("hidden") &&
      currentLevel === 7 &&
      currentStage === 1;

    if (shouldAnimate && expertLightAnimationFrame === null) {
      expertLightAnimationFrame = requestAnimationFrame(animateExpertMovingLight);
    } else if (!shouldAnimate && expertLightAnimationFrame !== null) {
      cancelAnimationFrame(expertLightAnimationFrame);
      expertLightAnimationFrame = null;
    }
  }

  // Show one screen view at a time and hide all others
  function showScreen(targetScreen) {
    clearStatusMessage();
    hoveredOptionIndex = null;
    allScreens.forEach((screen) => {
      if (screen) {
        screen.classList.toggle("hidden", screen !== targetScreen);
      }
    });
    syncExpertLightAnimation();
  }

  function triggerRoundTransition() {
    canvasWrapper.classList.remove("round-transition");
    void canvasWrapper.offsetWidth;
    canvasWrapper.classList.add("round-transition");
  }

  function loadCurrentRound(animate = false) {
    targetShapeId = puzzleRounds[currentRoundIndex];
    puzzleSolved = completedRounds.has(currentRoundIndex);
    selectedOptionIndex = null;
    hoveredOptionIndex = null;
    nextPuzzleButton.classList.toggle("hidden", !puzzleSolved);
    clearStatusMessage();
    generateShadowOptions();
    updateHud();
    drawPuzzleScene();
    if (animate) {
      triggerRoundTransition();
    }
  }

  // Start or replay the four-round game.
  function startGame(level = 1, stage = 1) {
    currentLevel = level;
    currentStage = stage;
    currentRoundIndex = 0;
    currentScore = 0;
    completedRounds.clear();
    loadCurrentRound();
    showScreen(gameScreen);
    console.log("SHADOW CODE: Game Screen opened.");
  }

  function openSelectedLevel(level) {
    const stageGroup = stageSelectionGroups.find((group) => group.level === level);
    if (stageGroup) {
      showScreen(stageGroup.screen);
      return;
    }
    startGame(level, 1);
  }

  function showCompletionScreen() {
    const expertStageNames = [
      "Moving Light",
      "Complex Shadows",
      "Shadow Rotation",
      "Expert Shadow Master"
    ];
    const isExpertChallenge = currentLevel === 7;
    completionScore.textContent = `${currentScore} / ${totalRounds * pointsPerCorrect}`;
    completionCount.textContent = `${completedRounds.size} / ${totalRounds}`;
    completionBadge.textContent = isExpertChallenge
      ? `Level 7 · Stage ${currentStage} Complete`
      : "All Rounds Complete";
    completionTitle.textContent = isExpertChallenge
      ? `${expertStageNames[currentStage - 1]} Complete!`
      : "Congratulations!";
    completionSubtitle.textContent = isExpertChallenge
      ? currentStage < expertStageNames.length
        ? `Next up: ${expertStageNames[currentStage]}.`
        : "You completed all four expert shadow stages!"
      : "You completed all puzzles!";
    nextStageButton.classList.toggle(
      "hidden",
      !isExpertChallenge || currentStage >= expertStageNames.length
    );
    renderStarRating(getShadowCodeStarRating(currentScore));
    if (completedRounds.size === totalRounds) {
      unlockAchievement("puzzle-master");
    }
    if (currentScore === totalRounds * pointsPerCorrect) {
      unlockAchievement("perfect-score");
    }
    renderAchievementRewards();
    showScreen(completionScreen);
    completionScreen.classList.remove("results-enter");
    void completionScreen.offsetWidth;
    completionScreen.classList.add("results-enter");
  }

  function nextPuzzle() {
    if (!puzzleSolved) {
      return;
    }
    if (currentRoundIndex + 1 >= totalRounds) {
      showCompletionScreen();
      return;
    }
    currentRoundIndex += 1;
    loadCurrentRound(true);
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

  // Restart the active round without clearing the overall score or completed rounds
  function restartGame() {
    loadCurrentRound();

    // Show clear visual confirmation that Restart worked
    triggerResetFlash(levelDisplay);
    triggerResetFlash(scoreDisplay);
    triggerResetFlash(canvasWrapper);

    setStatusMessage(
      `Round ${currentRoundIndex + 1} restarted. Score preserved: ${currentScore}.`,
      null,
      2500
    );

    console.log(`SHADOW CODE: Round ${currentRoundIndex + 1} restarted. Score: ${currentScore}.`);
  }

  // Return to the Main Menu from any screen (Home or Back)
  function goHome() {
    showScreen(welcomeScreen);
    console.log("SHADOW CODE: Returned to Main Menu.");
  }

  // Initialize shadow options before the first render
  generateShadowOptions();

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
  levelPlayButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (!button.disabled) {
        openSelectedLevel(Number(button.dataset.level));
      }
    });
  });
  stageSelectionGroups.forEach((group) => {
    group.screen.querySelectorAll(`[id^="${group.stageButtonPrefix}"]`).forEach((button) => {
      const stageMatch = button.id.match(/-(\d+)-button$/);
      if (!stageMatch) {
        return;
      }
      const stage = Number(stageMatch[1]);
      button.addEventListener("click", () => startGame(group.level, stage));
    });
    if (group.backButton) {
      group.backButton.addEventListener("click", () => showScreen(levelSelectScreen));
    }
  });
  if (checkButton) {
    checkButton.addEventListener("click", checkAnswer);
  }
  if (nextPuzzleButton) {
    nextPuzzleButton.addEventListener("click", nextPuzzle);
  }
  if (restartButton) {
    restartButton.addEventListener("click", restartGame);
  }
  if (homeButton) {
    homeButton.addEventListener("click", goHome);
  }
  if (gameBackButton) {
    gameBackButton.addEventListener("click", () => {
      const stageGroup = stageSelectionGroups.find((group) => group.level === currentLevel);
      showScreen(stageGroup ? stageGroup.screen : levelSelectScreen);
    });
  }
  if (playAgainButton) {
    playAgainButton.addEventListener("click", () => {
      startGame(currentLevel === 7 ? 7 : 1, 1);
    });
  }
  if (nextStageButton) {
    nextStageButton.addEventListener("click", () => {
      if (currentLevel === 7 && currentStage < 4) {
        startGame(7, currentStage + 1);
      }
    });
  }
  if (completionRestartButton) {
    completionRestartButton.addEventListener("click", () => {
      startGame(currentLevel, currentStage);
    });
  }
  if (completionBackButton) {
    completionBackButton.addEventListener("click", () => {
      const stageGroup = stageSelectionGroups.find((group) => group.level === currentLevel);
      showScreen(stageGroup ? stageGroup.screen : levelSelectScreen);
    });
  }
  if (completionHomeButton) {
    completionHomeButton.addEventListener("click", goHome);
  }

  console.log("SHADOW CODE: Reusable puzzle objects and game systems loaded successfully.");
});
