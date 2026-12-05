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
  const level1Button = document.getElementById("level-1-button");
  const level2Button = document.getElementById("level-2-button");
  const level3Button = document.getElementById("level-3-button");
  const level4Button = document.getElementById("level-4-button");
  const level5Button = document.getElementById("level-5-button");
  const level6Button = document.getElementById("level-6-button");
  const levelSelectStatus = document.getElementById("level-select-status");
  const memoryStage1Button = document.getElementById("memory-stage-1-button");
  const memoryStage2Button = document.getElementById("memory-stage-2-button");
  const memoryStage3Button = document.getElementById("memory-stage-3-button");
  const memoryStage4Button = document.getElementById("memory-stage-4-button");
  const memoryStagesBackButton = document.getElementById("memory-stages-back-button");
  const memoryStageSelectStatus = document.getElementById("memory-stage-select-status");
  const advancedStage1Button = document.getElementById("advanced-stage-1-button");
  const advancedStage2Button = document.getElementById("advanced-stage-2-button");
  const advancedStage3Button = document.getElementById("advanced-stage-3-button");
  const advancedStage4Button = document.getElementById("advanced-stage-4-button");
  const advancedStagesBackButton = document.getElementById("advanced-stages-back-button");
  const advancedStageSelectStatus = document.getElementById("advanced-stage-select-status");
  const shadowStageButtons = [1, 2, 3, 4].map((stage) => document.getElementById(`shadow-stage-${stage}-button`));
  const shadowStagesBackButton = document.getElementById("shadow-stages-back-button");
  const shadowStageSelectStatus = document.getElementById("shadow-stage-select-status");
  const puzzleInstruction = document.getElementById("puzzle-instruction");

  const checkButton = document.getElementById("check-button");
  const level6HintButton = document.getElementById("level6-hint-button");
  const nextPuzzleButton = document.getElementById("next-puzzle-button");
  const backButton = document.getElementById("back-button");
  const restartButton = document.getElementById("restart-button");
  const homeButton = document.getElementById("home-button");
  const playAgainButton = document.getElementById("play-again-button");
  const nextStageButton = document.getElementById("next-stage-button");
  const completionRestartButton = document.getElementById("completion-restart-button");
  const completionBackButton = document.getElementById("completion-back-button");
  const completionHomeButton = document.getElementById("completion-home-button");
  const levelDisplay = document.getElementById("level-display");
  const scoreDisplay = document.getElementById("score-display");
  const completionScore = document.getElementById("completion-score");
  const completionCount = document.getElementById("completion-count");
  const completionStars = document.getElementById("completion-stars");
  const starRatingLabel = document.getElementById("star-rating-label");
  const completionBadge = document.getElementById("completion-badge");
  const completionTitle = document.getElementById("completion-title");
  const completionSubtitle = document.getElementById("completion-subtitle");
  const achievementList = document.getElementById("achievement-list");
  const achievementNotification = document.getElementById("achievement-notification");
  const soundToggleButtons = document.querySelectorAll(".sound-toggle");
  const gameStatus = document.getElementById("game-status");
  const canvasWrapper = document.querySelector(".canvas-wrapper");
  const canvas = document.getElementById("game-canvas");

  // Game state (navigation, answer validation, and score system)
  const pointsPerCorrect = 10;
  const unlockedLevelsStorageKey = "shadow-code-unlocked-levels-v1";
  const level6ProgressStorageKey = "shadow-code-level6-shadow-progress-v4";
  let currentLevelId = "level1";
  let currentStageIndex = 0;
  let memoryTargetVisible = false;
  let memorySequenceShapeIndex = -1;
  let memorySequenceSelection = [];
  let memoryRevealTimeoutId = null;
  let targetShapeId = null;
  let currentRoundIndex = 0;
  let currentScore = 0;
  let puzzleSolved = false;
  let selectedOptionIndex = null;
  let hoveredOptionIndex = null;
  let statusTimeoutId = null;
  let level6HintUsed = false;
  let level6PartArrangement = [];
  let level6ActivePartSlot = 0;
  const soundPreferenceKey = "shadow-code-sound-enabled-v1";
  let soundEnabled = loadSoundPreference();
  let audioContext = null;
  let isCompactCanvas = window.matchMedia("(max-width: 560px)").matches;

  // Ensure the Canvas has proper internal dimensions
  canvas.width = 800;
  canvas.height = isCompactCanvas ? 640 : 500;

  // Get the 2D drawing context from the HTML5 Canvas
  const ctx = canvas.getContext("2d");

  // Layout definitions for the clickable shadow options below the current target
  let shadowOptions = [];
  function generateShadowOptions() {
    const cardWidth = isCompactCanvas ? 300 : 168;
    const sidePadding = isCompactCanvas ? 86 : 40;
    const levelDefinition = levelDefinitions[currentLevelId];
    const currentRound = currentLevelId === "level3"
      ? levelDefinition.rounds[currentRoundIndex]
      : currentLevelId === "level4" || currentLevelId === "level5" || currentLevelId === "level6"
        ? levelDefinition.stages[currentStageIndex].rounds[currentRoundIndex]
        : null;
    const options = currentRound
      ? currentRound.options.map((option) => typeof option === "string"
        ? { id: option, shapeIds: [option] }
        : {
          ...option,
          shapeIds: option.shapeIds
            ? [...option.shapeIds]
            : [option.shapeId || option.id]
        })
      : levelDefinition.optionShapeIds.map((id) => ({ id, shapeIds: [id] }));
    for (let index = options.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [options[index], options[randomIndex]] = [
        options[randomIndex],
        options[index]
      ];
    }
    const optionCount = options.length;
    const gap = optionCount > 1
      ? (canvas.width - sidePadding * 2 - cardWidth * optionCount) / (optionCount - 1)
      : 0;
    const startX = sidePadding;
    shadowOptions = options.map((option, i) => ({
      ...option,
      id: option.id,
      shapeIds: option.shapeIds,
      label: currentLevelId === "level4" && currentStageIndex >= 1
        ? getPuzzleObjectById(option.id).label
        : currentLevelId === "level6" && currentStageIndex === 1
          ? `PIECE ${i + 1}`
          : currentLevelId === "level5"
            ? `OPTION ${i + 1}`
            : `OPTION ${i + 1}`,
      x: isCompactCanvas ? startX + (i % 2) * 328 : startX + i * (cardWidth + gap),
      y: isCompactCanvas ? 280 + Math.floor(i / 2) * 168 : 268,
      width: cardWidth,
      height: isCompactCanvas ? 156 : 192,
      shapeSize: isCompactCanvas ? 37 : 54,
      shapeOffsetY: isCompactCanvas ? 58 : 84,
      labelFontSize: isCompactCanvas ? 24 : 15,
      labelOffset: isCompactCanvas ? 18 : 22
    }));
  }

  // Update the Level and Score displays in the game header
  function updateHud() {
    const levelNumber = Number(currentLevelId.slice(-1));
    levelDisplay.textContent = currentLevelId === "level1"
      ? `Round ${currentRoundIndex + 1} / ${totalRounds}`
      : currentLevelId === "level4"
        ? `Level 4 • Stage ${currentStageIndex + 1} • ${currentRoundIndex + 1} / ${totalRounds}`
        : currentLevelId === "level5"
          ? `Level 5 • Stage ${currentStageIndex + 1} • Puzzle ${currentRoundIndex + 1} / ${totalRounds}`
          : currentLevelId === "level6"
              ? `Level 6 • Stage ${currentStageIndex + 1} • Round ${currentRoundIndex + 1} / ${totalRounds}`
        : `Level ${levelNumber} • Puzzle ${currentRoundIndex + 1} / ${totalRounds}`;
    scoreDisplay.textContent = `Score: ${currentScore}`;
  }

  function showLevel6Hint() {
    if (currentLevelId !== "level6" || puzzleSolved || level6HintUsed) {
      return;
    }

    level6HintUsed = true;
    level6HintButton.disabled = true;
    level6HintButton.textContent = "Hint Used";
    setStatusMessage(
      `Hint: ${puzzleRounds[currentRoundIndex].hint} Using it reduces this round's score by 2 points.`,
      "status-warning"
    );
  }

  function loadSoundPreference() {
    try {
      return localStorage.getItem(soundPreferenceKey) !== "false";
    } catch (error) {
      return true;
    }
  }

  function updateSoundToggleButtons() {
    soundToggleButtons.forEach((button) => {
      button.textContent = `Sound: ${soundEnabled ? "On" : "Off"}`;
      button.setAttribute("aria-pressed", String(soundEnabled));
      button.setAttribute("aria-label", `Sound effects ${soundEnabled ? "on" : "off"}`);
    });
  }

  function setSoundEnabled(enabled) {
    soundEnabled = enabled;
    updateSoundToggleButtons();
    try {
      localStorage.setItem(soundPreferenceKey, String(soundEnabled));
    } catch (error) {
      console.warn("SHADOW CODE: Could not save sound preference.", error);
    }
    if (soundEnabled) {
      playGameSound("button");
    }
  }

  function playTone(frequency, duration, waveform, offset, volume) {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      return;
    }

    try {
      if (!audioContext) {
        audioContext = new AudioContextConstructor();
      }
      if (audioContext.state === "suspended") {
        audioContext.resume().catch(() => {});
      }

      const startTime = audioContext.currentTime + offset;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(frequency, startTime);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(startTime);
      oscillator.stop(startTime + duration + 0.01);
    } catch (error) {
      console.warn("SHADOW CODE: Audio playback is unavailable.", error);
    }
  }

  function playGameSound(soundName) {
    if (!soundEnabled) {
      return;
    }

    const soundNotes = {
      button: [[520, 0.045, "sine", 0, 0.025]],
      correct: [[660, 0.075, "sine", 0, 0.04], [880, 0.11, "sine", 0.07, 0.04]],
      incorrect: [[245, 0.16, "triangle", 0, 0.035]],
      "puzzle-complete": [[523, 0.08, "sine", 0, 0.035], [659, 0.08, "sine", 0.075, 0.035], [784, 0.13, "sine", 0.15, 0.035]],
      achievement: [[740, 0.08, "sine", 0, 0.035], [988, 0.12, "sine", 0.075, 0.04]],
      "game-complete": [[523, 0.11, "sine", 0, 0.035], [659, 0.11, "sine", 0.1, 0.035], [784, 0.11, "sine", 0.2, 0.035], [1046, 0.2, "sine", 0.3, 0.04]]
    };

    (soundNotes[soundName] || []).forEach((note) => {
      playTone(...note);
    });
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
    },
    {
      id: "rectangle",
      label: "Rectangle",
      gradientColors: ["#5eead4", "#14b8a6", "#0f766e"],
      borderColor: "#99f6e4",
      glowColor: "rgba(45, 212, 191, 0.55)",
      tracePath(cx, cy, size) {
        traceRoundedRect(cx - size * 1.15, cy - size * 0.72, size * 2.3, size * 1.44, size * 0.12);
      }
    },
    {
      id: "diamond",
      label: "Diamond",
      gradientColors: ["#f0abfc", "#c026d3", "#7e22ce"],
      borderColor: "#fae8ff",
      glowColor: "rgba(217, 70, 239, 0.55)",
      tracePath(cx, cy, size) {
        tracePolygonPath(cx, cy, size, 4);
      }
    },
    {
      id: "pentagon",
      label: "Pentagon",
      gradientColors: ["#fdba74", "#f97316", "#c2410c"],
      borderColor: "#ffedd5",
      glowColor: "rgba(249, 115, 22, 0.55)",
      tracePath(cx, cy, size) {
        tracePolygonPath(cx, cy, size, 5);
      }
    },
    {
      id: "hexagon",
      label: "Hexagon",
      gradientColors: ["#a5b4fc", "#6366f1", "#4338ca"],
      borderColor: "#e0e7ff",
      glowColor: "rgba(99, 102, 241, 0.55)",
      tracePath(cx, cy, size) {
        tracePolygonPath(cx, cy, size, 6);
      }
    }
  ];

  const levelThreeRounds = [
    {
      id: "level3-pair-one",
      instruction: "Match the pair in order: triangle on the left, circle on the right.",
      targetShapeIds: ["triangle", "circle"],
      correctOptionId: "level3-pair-one-correct",
      options: [
        { id: "level3-pair-one-correct", shapeIds: ["triangle", "circle"] },
        { id: "level3-pair-one-reversed", shapeIds: ["circle", "triangle"] },
        { id: "level3-pair-one-square", shapeIds: ["triangle", "square"] },
        { id: "level3-pair-one-star", shapeIds: ["star", "circle"] }
      ]
    },
    {
      id: "level3-pair-two",
      instruction: "Match the pair in order: pentagon first, diamond second.",
      targetShapeIds: ["pentagon", "diamond"],
      correctOptionId: "level3-pair-two-correct",
      options: [
        { id: "level3-pair-two-correct", shapeIds: ["pentagon", "diamond"] },
        { id: "level3-pair-two-reversed", shapeIds: ["diamond", "pentagon"] },
        { id: "level3-pair-two-hexagon", shapeIds: ["pentagon", "hexagon"] },
        { id: "level3-pair-two-circle", shapeIds: ["circle", "diamond"] }
      ]
    },
    {
      id: "level3-trio-one",
      instruction: "Match all three, from left to right: star, circle, then triangle.",
      targetShapeIds: ["star", "circle", "triangle"],
      correctOptionId: "level3-trio-one-correct",
      options: [
        { id: "level3-trio-one-correct", shapeIds: ["star", "circle", "triangle"] },
        { id: "level3-trio-one-reordered", shapeIds: ["star", "triangle", "circle"] },
        { id: "level3-trio-one-square", shapeIds: ["star", "square", "triangle"] },
        { id: "level3-trio-one-circle", shapeIds: ["circle", "star", "triangle"] }
      ]
    },
    {
      id: "level3-trio-two",
      instruction: "Match all three, from left to right: hexagon, diamond, then square.",
      targetShapeIds: ["hexagon", "diamond", "square"],
      correctOptionId: "level3-trio-two-correct",
      options: [
        { id: "level3-trio-two-correct", shapeIds: ["hexagon", "diamond", "square"] },
        { id: "level3-trio-two-reversed", shapeIds: ["hexagon", "square", "diamond"] },
        { id: "level3-trio-two-triangle", shapeIds: ["hexagon", "triangle", "square"] },
        { id: "level3-trio-two-pentagon", shapeIds: ["pentagon", "diamond", "square"] }
      ]
    }
  ];

  const levelFourStages = [
    {
      id: "remember-the-shape",
      title: "Remember the Shape",
      available: true,
      rounds: [
        { targetShapeId: "star", options: ["star", "circle", "square", "triangle"] },
        { targetShapeId: "diamond", options: ["diamond", "rectangle", "pentagon", "hexagon"] },
        { targetShapeId: "circle", options: ["circle", "star", "square", "pentagon"] },
        { targetShapeId: "triangle", options: ["triangle", "rectangle", "diamond", "hexagon"] }
      ]
    },
    {
      id: "shape-sequence",
      title: "Shape Sequence",
      available: true,
      rounds: [
        { targetShapeIds: ["star", "circle", "triangle"], options: ["star", "circle", "triangle", "square"] },
        { targetShapeIds: ["diamond", "pentagon", "hexagon"], options: ["diamond", "pentagon", "hexagon", "rectangle"] },
        { targetShapeIds: ["square", "rectangle", "circle"], options: ["square", "rectangle", "circle", "triangle"] },
        { targetShapeIds: ["triangle", "hexagon", "star"], options: ["triangle", "hexagon", "star", "pentagon"] }
      ]
    },
    {
      id: "color-recall",
      title: "Color Recall",
      available: true,
      rounds: [
        { targetShapeIds: ["star", "circle", "triangle"], options: ["star", "circle", "triangle", "square"] },
        { targetShapeIds: ["diamond", "pentagon", "hexagon"], options: ["diamond", "pentagon", "hexagon", "rectangle"] },
        { targetShapeIds: ["square", "rectangle", "circle"], options: ["square", "rectangle", "circle", "triangle"] },
        { targetShapeIds: ["triangle", "hexagon", "star"], options: ["triangle", "hexagon", "star", "pentagon"] }
      ]
    },
    {
      id: "memory-master",
      title: "Memory Master",
      available: true,
      rounds: [
        { targetShapeIds: ["star", "circle", "triangle", "square"], options: ["star", "circle", "triangle", "square"] },
        { targetShapeIds: ["diamond", "pentagon", "hexagon", "rectangle"], options: ["diamond", "pentagon", "hexagon", "rectangle"] },
        { targetShapeIds: ["square", "star", "rectangle", "circle"], options: ["square", "star", "rectangle", "circle"] },
        { targetShapeIds: ["triangle", "diamond", "circle", "hexagon"], options: ["triangle", "diamond", "circle", "hexagon"] }
      ]
    }
  ];

  const levelDefinitions = {
    level1: {
      rounds: ["star", "circle", "square", "triangle"],
      optionShapeIds: ["star", "circle", "square", "triangle"]
    },
    level2: {
      rounds: ["rectangle", "diamond", "pentagon", "hexagon"],
      optionShapeIds: ["rectangle", "diamond", "pentagon", "hexagon"]
    },
    level3: {
      rounds: levelThreeRounds
    },
    level4: {
      stages: levelFourStages
    },
    level5: {
      stages: [
        {
          id: "rotated-shapes",
          title: "Rotated Shapes",
          available: true,
          rounds: [
            {
              targetShapeId: "triangle",
              targetRotation: Math.PI / 2,
              correctOptionId: "level5-triangle-rotated",
              options: [
                { id: "level5-triangle-upright", shapeId: "triangle", rotation: 0 },
                { id: "level5-triangle-rotated", shapeId: "triangle", rotation: Math.PI / 2 },
                { id: "level5-triangle-inverted", shapeId: "triangle", rotation: Math.PI },
                { id: "level5-triangle-reversed", shapeId: "triangle", rotation: Math.PI * 1.5 }
              ]
            },
            {
              targetShapeId: "rectangle",
              targetRotation: Math.PI / 3,
              correctOptionId: "level5-rectangle-rotated",
              options: [
                { id: "level5-rectangle-upright", shapeId: "rectangle", rotation: 0 },
                { id: "level5-rectangle-tilt-one", shapeId: "rectangle", rotation: Math.PI / 6 },
                { id: "level5-rectangle-rotated", shapeId: "rectangle", rotation: Math.PI / 3 },
                { id: "level5-rectangle-tilt-three", shapeId: "rectangle", rotation: Math.PI / 2 }
              ]
            },
            {
              targetShapeId: "pentagon",
              targetRotation: Math.PI / 5,
              correctOptionId: "level5-pentagon-rotated",
              options: [
                { id: "level5-pentagon-upright", shapeId: "pentagon", rotation: 0 },
                { id: "level5-pentagon-rotated", shapeId: "pentagon", rotation: Math.PI / 5 },
                { id: "level5-pentagon-tilt-two", shapeId: "pentagon", rotation: Math.PI / 3 },
                { id: "level5-pentagon-tilt-three", shapeId: "pentagon", rotation: Math.PI / 2 }
              ]
            },
            {
              targetShapeId: "star",
              targetRotation: Math.PI / 4,
              correctOptionId: "level5-star-rotated",
              options: [
                { id: "level5-star-upright", shapeId: "star", rotation: 0 },
                { id: "level5-star-rotated", shapeId: "star", rotation: Math.PI / 4 },
                { id: "level5-star-inverted", shapeId: "star", rotation: Math.PI / 2 },
                { id: "level5-star-reversed", shapeId: "star", rotation: Math.PI * 1.5 }
              ]
            }
          ]
        },
        {
          id: "missing-shape",
          title: "Missing Shape",
          available: true,
          rounds: [
            {
              sequence: ["triangle", "circle", null, "circle", "triangle"],
              correctOptionId: "level5-stage2-round1-triangle",
              options: [
                { id: "level5-stage2-round1-triangle", shapeId: "triangle" },
                { id: "level5-stage2-round1-square", shapeId: "square" },
                { id: "level5-stage2-round1-star", shapeId: "star" },
                { id: "level5-stage2-round1-diamond", shapeId: "diamond" }
              ]
            },
            {
              sequence: ["square", null, "triangle", "circle", "square"],
              correctOptionId: "level5-stage2-round2-circle",
              options: [
                { id: "level5-stage2-round2-circle", shapeId: "circle" },
                { id: "level5-stage2-round2-square", shapeId: "square" },
                { id: "level5-stage2-round2-hexagon", shapeId: "hexagon" },
                { id: "level5-stage2-round2-pentagon", shapeId: "pentagon" }
              ]
            },
            {
              sequence: ["diamond", "hexagon", null, "hexagon", "diamond"],
              correctOptionId: "level5-stage2-round3-diamond",
              options: [
                { id: "level5-stage2-round3-triangle", shapeId: "triangle" },
                { id: "level5-stage2-round3-rectangle", shapeId: "rectangle" },
                { id: "level5-stage2-round3-diamond", shapeId: "diamond" },
                { id: "level5-stage2-round3-star", shapeId: "star" }
              ]
            },
            {
              sequence: ["star", "pentagon", "star", null, "star"],
              correctOptionId: "level5-stage2-round4-pentagon",
              options: [
                { id: "level5-stage2-round4-circle", shapeId: "circle" },
                { id: "level5-stage2-round4-triangle", shapeId: "triangle" },
                { id: "level5-stage2-round4-rectangle", shapeId: "rectangle" },
                { id: "level5-stage2-round4-pentagon", shapeId: "pentagon" }
              ]
            }
          ]
        },
        {
          id: "odd-shadow-out",
          title: "Odd Shadow Out",
          available: true,
          rounds: [
            {
              correctOptionId: "level5-stage3-round1-diamond",
              options: [
                { id: "level5-stage3-round1-triangle-a", shapeId: "triangle" },
                { id: "level5-stage3-round1-triangle-b", shapeId: "triangle" },
                { id: "level5-stage3-round1-diamond", shapeId: "diamond" },
                { id: "level5-stage3-round1-triangle-c", shapeId: "triangle" }
              ]
            },
            {
              correctOptionId: "level5-stage3-round2-pentagon",
              options: [
                { id: "level5-stage3-round2-hexagon-a", shapeId: "hexagon" },
                { id: "level5-stage3-round2-hexagon-b", shapeId: "hexagon" },
                { id: "level5-stage3-round2-pentagon", shapeId: "pentagon" },
                { id: "level5-stage3-round2-hexagon-c", shapeId: "hexagon" }
              ]
            },
            {
              correctOptionId: "level5-stage3-round3-pentagon",
              options: [
                { id: "level5-stage3-round3-hexagon-a", shapeId: "hexagon" },
                { id: "level5-stage3-round3-pentagon", shapeId: "pentagon" },
                { id: "level5-stage3-round3-hexagon-b", shapeId: "hexagon" },
                { id: "level5-stage3-round3-hexagon-c", shapeId: "hexagon" }
              ]
            },
            {
              correctOptionId: "level5-stage3-round4-rectangle",
              options: [
                { id: "level5-stage3-round4-square-a", shapeId: "square" },
                { id: "level5-stage3-round4-rectangle", shapeId: "rectangle" },
                { id: "level5-stage3-round4-square-b", shapeId: "square" },
                { id: "level5-stage3-round4-square-c", shapeId: "square" }
              ]
            }
          ]
        },
        {
          id: "final-challenge",
          title: "Final Challenge",
          available: true,
          rounds: [
            {
              sequence: ["triangle", "square", null, "triangle"],
              shadowShapeId: "square",
              shadowRotation: Math.PI / 4,
              correctOptionId: "level5-stage4-round1-square-rotated",
              options: [
                { id: "level5-stage4-round1-triangle", shapeId: "triangle", rotation: Math.PI / 4 },
                { id: "level5-stage4-round1-square-upright", shapeId: "square", rotation: 0 },
                { id: "level5-stage4-round1-square-rotated", shapeId: "square", rotation: Math.PI / 4 },
                { id: "level5-stage4-round1-diamond", shapeId: "diamond", rotation: Math.PI / 4 }
              ]
            },
            {
              sequence: ["circle", "star", null, "circle"],
              shadowShapeId: "star",
              shadowRotation: Math.PI / 5,
              correctOptionId: "level5-stage4-round2-star-rotated",
              options: [
                { id: "level5-stage4-round2-star-upright", shapeId: "star", rotation: 0 },
                { id: "level5-stage4-round2-pentagon", shapeId: "pentagon", rotation: Math.PI / 5 },
                { id: "level5-stage4-round2-star-rotated", shapeId: "star", rotation: Math.PI / 5 },
                { id: "level5-stage4-round2-star-tilted", shapeId: "star", rotation: Math.PI / 2 }
              ]
            },
            {
              sequence: ["hexagon", "diamond", "hexagon", null],
              shadowShapeId: "diamond",
              shadowRotation: Math.PI / 6,
              correctOptionId: "level5-stage4-round3-diamond-rotated",
              options: [
                { id: "level5-stage4-round3-diamond-upright", shapeId: "diamond", rotation: 0 },
                { id: "level5-stage4-round3-hexagon", shapeId: "hexagon", rotation: Math.PI / 6 },
                { id: "level5-stage4-round3-diamond-rotated", shapeId: "diamond", rotation: Math.PI / 6 },
                { id: "level5-stage4-round3-diamond-tilted", shapeId: "diamond", rotation: Math.PI / 3 }
              ]
            },
            {
              sequence: ["pentagon", "rectangle", "pentagon", null],
              shadowShapeId: "rectangle",
              shadowRotation: Math.PI / 3,
              correctOptionId: "level5-stage4-round4-rectangle-rotated",
              options: [
                { id: "level5-stage4-round4-rectangle-upright", shapeId: "rectangle", rotation: 0 },
                { id: "level5-stage4-round4-hexagon", shapeId: "hexagon", rotation: Math.PI / 3 },
                { id: "level5-stage4-round4-rectangle-rotated", shapeId: "rectangle", rotation: Math.PI / 3 },
                { id: "level5-stage4-round4-rectangle-tilted", shapeId: "rectangle", rotation: Math.PI / 2 }
              ]
            }
          ]
        }
      ]
    },
    level6: {
      stages: [
        {
          title: "Light Direction",
          rounds: [
            {
              objectShapeId: "triangle",
              lightFromAngle: -2 * Math.PI / 3,
              lightToAngle: -Math.PI / 3,
              hint: "The light moved from the upper-left to the upper-right, so the shadow shifts to the opposite side.",
              correctOptionId: "level6-stage1-round1-left",
              options: [
                { id: "level6-stage1-round1-left", shapeId: "triangle", shadowRotation: 0, shadowOffsetX: -34, shadowOffsetY: 0, shadowScaleX: 1.15 },
                { id: "level6-stage1-round1-right", shapeId: "triangle", shadowRotation: 0, shadowOffsetX: 34, shadowOffsetY: 0, shadowScaleX: 1.15 },
                { id: "level6-stage1-round1-turned", shapeId: "triangle", shadowRotation: Math.PI / 3, shadowOffsetX: 0, shadowOffsetY: 0, shadowScaleX: 1.15 },
                { id: "level6-stage1-round1-near", shapeId: "triangle", shadowRotation: 0, shadowOffsetX: 8, shadowOffsetY: 0, shadowScaleX: 1.15 }
              ]
            },
            {
              objectShapeId: "star",
              lightFromAngle: -3 * Math.PI / 4,
              lightToAngle: Math.PI / 4,
              hint: "The new light is low on the right. Look for the long shadow cast up and to the left.",
              correctOptionId: "level6-stage1-round2-upper-left",
              options: [
                { id: "level6-stage1-round2-upper-left", shapeId: "star", shadowRotation: -Math.PI / 5, shadowOffsetX: -32, shadowOffsetY: -28, shadowScaleX: 1.35 },
                { id: "level6-stage1-round2-lower-left", shapeId: "star", shadowRotation: Math.PI / 5, shadowOffsetX: -32, shadowOffsetY: 28, shadowScaleX: 1.35 },
                { id: "level6-stage1-round2-right", shapeId: "star", shadowRotation: 0, shadowOffsetX: 32, shadowOffsetY: 0, shadowScaleX: 1.35 },
                { id: "level6-stage1-round2-short", shapeId: "star", shadowRotation: -Math.PI / 5, shadowOffsetX: -8, shadowOffsetY: -7, shadowScaleX: 1.1 }
              ]
            },
            {
              objectShapeId: "rectangle",
              lightFromAngle: Math.PI / 4,
              lightToAngle: Math.PI / 3,
              hint: "The light moves only a little, but the long rectangle's cast edge pivots with it. Compare the subtle tilt.",
              correctOptionId: "level6-stage1-round3-correct",
              options: [
                { id: "level6-stage1-round3-correct", shapeId: "rectangle", shadowRotation: Math.PI / 12, shadowOffsetX: 24, shadowOffsetY: -10, shadowScaleX: 1.42 },
                { id: "level6-stage1-round3-left", shapeId: "rectangle", shadowRotation: -Math.PI / 12, shadowOffsetX: -24, shadowOffsetY: -10, shadowScaleX: 1.42 },
                { id: "level6-stage1-round3-flat", shapeId: "rectangle", shadowRotation: 0, shadowOffsetX: 24, shadowOffsetY: 0, shadowScaleX: 1.42 },
                { id: "level6-stage1-round3-stretched", shapeId: "rectangle", shadowRotation: Math.PI / 12, shadowOffsetX: 24, shadowOffsetY: -10, shadowScaleX: 1.1 }
              ]
            },
            {
              objectShapeId: "pentagon",
              lightFromAngle: -Math.PI / 6,
              lightToAngle: Math.PI / 8,
              hint: "The source crosses above the object, so the final shadow shifts up-left and rotates slightly clockwise.",
              correctOptionId: "level6-stage1-round4-correct",
              options: [
                { id: "level6-stage1-round4-correct", shapeId: "pentagon", shadowRotation: Math.PI / 10, shadowOffsetX: -27, shadowOffsetY: -26, shadowScaleX: 1.55 },
                { id: "level6-stage1-round4-shift", shapeId: "pentagon", shadowRotation: Math.PI / 10, shadowOffsetX: 27, shadowOffsetY: -26, shadowScaleX: 1.55 },
                { id: "level6-stage1-round4-angle", shapeId: "pentagon", shadowRotation: -Math.PI / 10, shadowOffsetX: -27, shadowOffsetY: -26, shadowScaleX: 1.55 },
                { id: "level6-stage1-round4-size", shapeId: "pentagon", shadowRotation: Math.PI / 10, shadowOffsetX: -27, shadowOffsetY: -26, shadowScaleX: 1.25 }
              ]
            }
          ]
        },
        {
          title: "Shadow Reconstruction",
          rounds: [
            {
              originalShapeId: "diamond",
              targetParts: ["level6-stage2-round1-top", "level6-stage2-round1-bottom"],
              hint: "The diamond is split into two halves. Place one triangle in the upper slot and its mirror below.",
              correctOptionId: "level6-stage2-round1-top",
              options: [
                { id: "level6-stage2-round1-top", shapeId: "triangle", rotation: 0 },
                { id: "level6-stage2-round1-bottom", shapeId: "triangle", rotation: Math.PI },
                { id: "level6-stage2-round1-decoy", shapeId: "triangle", rotation: Math.PI / 2 },
                { id: "level6-stage2-round1-flat", shapeId: "diamond", rotation: 0 }
              ]
            },
            {
              originalShapeId: "house",
              targetParts: ["level6-stage2-round2-base", "level6-stage2-round2-roof", "level6-stage2-round2-door"],
              hint: "The square fills the lower blueprint, the triangle caps the top, and the slim rectangle sits low in the center.",
              correctOptionId: "level6-stage2-round2-base",
              options: [
                { id: "level6-stage2-round2-base", shapeId: "square", rotation: 0 },
                { id: "level6-stage2-round2-roof", shapeId: "triangle", rotation: 0 },
                { id: "level6-stage2-round2-door", shapeId: "rectangle", rotation: 0 },
                { id: "level6-stage2-round2-decoy", shapeId: "circle", rotation: 0 }
              ]
            },
            {
              originalShapeId: "star",
              targetParts: ["level6-stage2-round3-center", "level6-stage2-round3-upper", "level6-stage2-round3-lower-left", "level6-stage2-round3-lower-right"],
              hint: "The pentagon belongs in the center. The unrotated triangle points up; the other two angle outward below.",
              correctOptionId: "level6-stage2-round3-center",
              options: [
                { id: "level6-stage2-round3-center", shapeId: "pentagon", rotation: 0 },
                { id: "level6-stage2-round3-upper", shapeId: "triangle", rotation: 0 },
                { id: "level6-stage2-round3-lower-left", shapeId: "triangle", rotation: -Math.PI * 0.8 },
                { id: "level6-stage2-round3-lower-right", shapeId: "triangle", rotation: Math.PI * 0.8 }
              ]
            },
            {
              originalShapeId: "rocket",
              targetParts: ["level6-stage2-round4-nose", "level6-stage2-round4-body", "level6-stage2-round4-fin-left", "level6-stage2-round4-fin-right"],
              hint: "Put the nose at the top and the vertical rectangle in the middle; the two rotated fins mirror each other below.",
              correctOptionId: "level6-stage2-round4-nose",
              options: [
                { id: "level6-stage2-round4-nose", shapeId: "triangle", rotation: 0 },
                { id: "level6-stage2-round4-body", shapeId: "rectangle", rotation: Math.PI / 2 },
                { id: "level6-stage2-round4-fin-left", shapeId: "triangle", rotation: -Math.PI / 2 },
                { id: "level6-stage2-round4-fin-right", shapeId: "triangle", rotation: Math.PI / 2 }
              ]
            }
          ]
        },
        {
          title: "Double Shadow",
          rounds: [
            {
              objectShapeId: "circle",
              lightAngles: [-Math.PI, 0],
              hint: "The two lights sit on opposite sides. The combined shadow must split evenly left and right.",
              correctOptionId: "level6-stage3-round1-correct",
              options: [
                { id: "level6-stage3-round1-correct", offsets: [[-24, 10], [24, 10]], rotation: 0, scale: 1.15 },
                { id: "level6-stage3-round1-left", offsets: [[-34, 12], [8, 12]], rotation: 0, scale: 1.15 },
                { id: "level6-stage3-round1-right", offsets: [[-8, 12], [34, 12]], rotation: 0, scale: 1.15 },
                { id: "level6-stage3-round1-single", offsets: [[0, 0], [0, 0]], rotation: 0, scale: 1.15 }
              ]
            },
            {
              objectShapeId: "triangle",
              lightAngles: [-3 * Math.PI / 4, Math.PI / 4],
              hint: "The upper-left light throws down-right; the lower-right light throws up-left. Check both shadow tips.",
              correctOptionId: "level6-stage3-round2-correct",
              options: [
                { id: "level6-stage3-round2-correct", offsets: [[25, 28], [-25, -24]], rotation: Math.PI / 8, scale: 1.32 },
                { id: "level6-stage3-round2-reverse", offsets: [[-25, 30], [25, -30]], rotation: Math.PI / 8, scale: 1.32 },
                { id: "level6-stage3-round2-close", offsets: [[15, 16], [-15, -14]], rotation: Math.PI / 8, scale: 1.12 },
                { id: "level6-stage3-round2-angle", offsets: [[25, 28], [-25, -24]], rotation: -Math.PI / 8, scale: 1.32 }
              ]
            },
            {
              objectShapeId: "star",
              lightAngles: [-3 * Math.PI / 4, Math.PI / 4],
              hint: "Both lights create elongated star shadows. One lies lower-left and the other upper-right with a small rotation.",
              correctOptionId: "level6-stage3-round3-correct",
              options: [
                { id: "level6-stage3-round3-correct", offsets: [[-28, -22], [26, 24]], rotation: Math.PI / 10, scale: 1.38 },
                { id: "level6-stage3-round3-offset", offsets: [[-26, -24], [28, 22]], rotation: Math.PI / 10, scale: 1.38 },
                { id: "level6-stage3-round3-angle", offsets: [[-28, -22], [26, 24]], rotation: -Math.PI / 10, scale: 1.38 },
                { id: "level6-stage3-round3-size", offsets: [[-28, -22], [26, 24]], rotation: Math.PI / 10, scale: 1.18 }
              ]
            },
            {
              objectShapeId: "hexagon",
              lightAngles: [-2 * Math.PI / 3, -Math.PI / 3],
              hint: "The two shadows overlap near the center but keep distinct tips. Check the longer projection and the exact hexagon orientation.",
              correctOptionId: "level6-stage3-round4-correct",
              options: [
                { id: "level6-stage3-round4-correct", offsets: [[-22, 22], [24, 20]], rotation: Math.PI / 12, scale: 1.5 },
                { id: "level6-stage3-round4-angle", offsets: [[-22, 22], [24, 20]], rotation: -Math.PI / 12, scale: 1.5 },
                { id: "level6-stage3-round4-gap", offsets: [[-34, 30], [36, 28]], rotation: Math.PI / 12, scale: 1.5 },
                { id: "level6-stage3-round4-short", offsets: [[-22, 22], [24, 20]], rotation: Math.PI / 12, scale: 1.25 }
              ]
            }
          ]
        },
        {
          title: "Shadow Detective",
          rounds: [
            {
              sceneObjects: ["star", "circle"],
              shadowBank: ["circle", "star"],
              hint: "The star has five points and the circle has no corners. Follow each outline, not the shadow position.",
              correctOptionId: "level6-stage4-round1-correct",
              options: [
                { id: "level6-stage4-round1-correct", mapping: [1, 0] },
                { id: "level6-stage4-round1-reversed", mapping: [0, 1] },
                { id: "level6-stage4-round1-repeat", mapping: [1, 1] },
                { id: "level6-stage4-round1-cross", mapping: [0, 0] }
              ]
            },
            {
              sceneObjects: ["triangle", "square", "star"],
              shadowBank: ["square", "star", "triangle"],
              hint: "The square is the only four-sided object with equal edges. Match the star's points and triangle's single apex.",
              correctOptionId: "level6-stage4-round2-correct",
              options: [
                { id: "level6-stage4-round2-correct", mapping: [2, 0, 1] },
                { id: "level6-stage4-round2-two-swapped", mapping: [0, 2, 1] },
                { id: "level6-stage4-round2-shifted", mapping: [2, 1, 0] },
                { id: "level6-stage4-round2-mix", mapping: [1, 0, 2] }
              ]
            },
            {
              sceneObjects: ["diamond", "pentagon", "circle", "hexagon"],
              shadowBank: ["circle", "hexagon", "diamond", "pentagon"],
              hint: "Count the vertices carefully: the diamond has four, the pentagon five, and the hexagon six.",
              correctOptionId: "level6-stage4-round3-correct",
              options: [
                { id: "level6-stage4-round3-correct", mapping: [2, 3, 0, 1] },
                { id: "level6-stage4-round3-two-swapped", mapping: [3, 2, 0, 1] },
                { id: "level6-stage4-round3-rotate", mapping: [2, 0, 3, 1] },
                { id: "level6-stage4-round3-cross", mapping: [1, 3, 2, 0] }
              ]
            },
            {
              sceneObjects: ["star", "rectangle", "triangle", "circle", "pentagon"],
              shadowBank: ["circle", "star", "pentagon", "triangle", "rectangle"],
              hint: "Five-object scene: separate the star from the pentagon, then use the rectangle's long sides and circle's curve.",
              correctOptionId: "level6-stage4-round4-correct",
              options: [
                { id: "level6-stage4-round4-correct", mapping: [1, 4, 3, 0, 2] },
                { id: "level6-stage4-round4-cross", mapping: [4, 1, 3, 0, 2] },
                { id: "level6-stage4-round4-rotate", mapping: [1, 4, 0, 3, 2] },
                { id: "level6-stage4-round4-reverse", mapping: [2, 3, 0, 4, 1] }
              ]
            }
          ]
        }
      ]
    }
  };
  let puzzleRounds = levelDefinitions.level1.rounds;
  let totalRounds = puzzleRounds.length;
  const unlockedLevels = loadUnlockedLevels();
  let level6Progress = loadLevel6Progress();
  const completedRounds = new Set();
  const achievementDefinitions = [
    { id: "first-victory", name: "First Victory", description: "Complete your first puzzle.", icon: "1" },
    { id: "perfect-match", name: "Perfect Match", description: "Match a target with its shadow.", icon: "\u2713" },
    { id: "puzzle-master", name: "Puzzle Master", description: "Complete all four rounds in a level.", icon: "\u2726" },
    { id: "perfect-score", name: "Perfect Score", description: "Earn all 40 points in a level.", icon: "40" }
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

  function createEmptyLevel6Progress() {
    return {
      stageIndex: 0,
      roundIndex: 0,
      score: 0,
      completedRounds: [],
      correctRounds: [],
      completed: false
    };
  }

  function loadLevel6Progress() {
    try {
      const savedProgress = JSON.parse(localStorage.getItem(level6ProgressStorageKey) || "null");
      if (!savedProgress || typeof savedProgress !== "object") {
        return createEmptyLevel6Progress();
      }

      const isValidRoundKey = (roundKey) => {
          if (typeof roundKey !== "string") {
            return false;
          }
          const [stageIndex, roundIndex] = roundKey.split(":").map(Number);
          return Number.isInteger(stageIndex)
            && stageIndex >= 0
            && stageIndex < levelDefinitions.level6.stages.length
            && Number.isInteger(roundIndex)
            && roundIndex >= 0
            && roundIndex < 4;
      };
      const validRoundKeys = Array.isArray(savedProgress.completedRounds)
        ? savedProgress.completedRounds.filter(isValidRoundKey)
        : [];
      const validCorrectRoundKeys = Array.isArray(savedProgress.correctRounds)
        ? savedProgress.correctRounds.filter((roundKey) => isValidRoundKey(roundKey) && validRoundKeys.includes(roundKey))
        : [];
      const stageIndex = Number.isInteger(savedProgress.stageIndex)
        && savedProgress.stageIndex >= 0
        && savedProgress.stageIndex < levelDefinitions.level6.stages.length
        ? savedProgress.stageIndex
        : 0;
      const roundIndex = Number.isInteger(savedProgress.roundIndex)
        && savedProgress.roundIndex >= 0
        && savedProgress.roundIndex < 4
        ? savedProgress.roundIndex
        : 0;
      const score = Number.isFinite(savedProgress.score) && savedProgress.score >= 0
        ? Math.min(savedProgress.score, levelDefinitions.level6.stages.length * 4 * pointsPerCorrect)
        : 0;

      return {
        stageIndex,
        roundIndex,
        score,
        completedRounds: [...new Set(validRoundKeys)],
        correctRounds: [...new Set(validCorrectRoundKeys)],
        completed: savedProgress.completed === true && new Set(validRoundKeys).size === 16
      };
    } catch (error) {
      console.warn("SHADOW CODE: Could not load Level 6 progress.", error);
      return createEmptyLevel6Progress();
    }
  }

  function saveLevel6Progress() {
    try {
      localStorage.setItem(level6ProgressStorageKey, JSON.stringify(level6Progress));
    } catch (error) {
      console.warn("SHADOW CODE: Could not save Level 6 progress.", error);
    }
  }

  function loadUnlockedLevels() {
    try {
      const savedLevels = JSON.parse(localStorage.getItem(unlockedLevelsStorageKey) || '["level1","level2"]');
      const validLevels = Array.isArray(savedLevels)
        ? savedLevels.filter((levelId) => ["level1", "level2", "level3", "level4", "level5", "level6"].includes(levelId))
        : [];
      return new Set(["level1", "level2", "level4", "level5", "level6", ...validLevels]);
    } catch (error) {
      console.warn("SHADOW CODE: Could not load unlocked levels.", error);
      return new Set(["level1", "level2", "level4", "level5", "level6"]);
    }
  }

  function saveUnlockedLevels() {
    try {
      localStorage.setItem(unlockedLevelsStorageKey, JSON.stringify([...unlockedLevels]));
    } catch (error) {
      console.warn("SHADOW CODE: Could not save unlocked levels.", error);
    }
  }

  function unlockLevel(levelId) {
    if (unlockedLevels.has(levelId)) {
      return false;
    }

    unlockedLevels.add(levelId);
    saveUnlockedLevels();
    refreshLevelSelection();
    return true;
  }

  function refreshLevelSelection() {
    const level3Unlocked = unlockedLevels.has("level3");
    if (level3Button) {
      level3Button.disabled = !level3Unlocked;
      level3Button.classList.toggle("level-unlocked", level3Unlocked);
      level3Button.classList.toggle("level-locked", !level3Unlocked);
      level3Button.querySelector(".level-name").textContent = level3Unlocked ? "Mixed Shapes" : "Locked";
      level3Button.querySelector(".level-tag").textContent = level3Unlocked ? "Play" : "Coming Soon";
    }
    const level4Unlocked = unlockedLevels.has("level4");
    if (level4Button) {
      level4Button.disabled = !level4Unlocked;
      level4Button.classList.toggle("level-unlocked", level4Unlocked);
      level4Button.classList.toggle("level-locked", !level4Unlocked);
      level4Button.querySelector(".level-name").textContent = level4Unlocked ? "Memory Challenge" : "Locked";
      level4Button.querySelector(".level-tag").textContent = level4Unlocked ? "Play" : "Coming Soon";
    }
    const level5Unlocked = unlockedLevels.has("level5");
    if (level5Button) {
      level5Button.disabled = !level5Unlocked;
      level5Button.classList.toggle("level-unlocked", level5Unlocked);
      level5Button.classList.toggle("level-locked", !level5Unlocked);
      level5Button.querySelector(".level-name").textContent = level5Unlocked ? "Advanced Puzzle" : "Locked";
      level5Button.querySelector(".level-tag").textContent = level5Unlocked ? "Play" : "Coming Soon";
    }
    const level6Unlocked = unlockedLevels.has("level6");
    if (level6Button) {
      level6Button.disabled = !level6Unlocked;
      level6Button.classList.toggle("level-unlocked", level6Unlocked);
      level6Button.classList.toggle("level-locked", !level6Unlocked);
      level6Button.querySelector(".level-name").textContent = level6Unlocked ? "Shadow Mastery" : "Locked";
      level6Button.querySelector(".level-tag").textContent = level6Unlocked ? "Play" : "Coming Soon";
    }
  }

  // Trace any registered puzzle object or distractor silhouette at (cx, cy)
  function traceShapeById(shapeId, cx, cy, size) {
    const registeredObject = getPuzzleObjectById(shapeId);
    if (registeredObject) {
      registeredObject.tracePath(cx, cy, size);
      return;
    }

  }

  // Generic renderer for any object defined in puzzleObjects
  function drawPuzzleObject(puzzleObject, cx, cy, size, rotation = 0) {
    ctx.save();
    if (rotation !== 0) {
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.translate(-cx, -cy);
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

  // Draw only the current round's target prominently above the shadow choices.
  function drawCurrentTarget() {
    if (currentLevelId === "level6") {
      const round = puzzleRounds[currentRoundIndex];
      const stage = levelDefinitions.level6.stages[currentStageIndex];
      ctx.save();
      traceRoundedRect(150, 28, 500, 194, 18);
      ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#c4b5fd";
      ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`STAGE ${currentStageIndex + 1} • ${stage.title.toUpperCase()}`, canvas.width / 2, 52);
      ctx.restore();

      if (currentStageIndex === 0) {
        drawLevel6LightSource(round.lightFromAngle, canvas.width / 2, 127, "FROM", "#fbbf24");
        drawLevel6LightSource(round.lightToAngle, canvas.width / 2, 127, "TO", "#67e8f9");
        drawPuzzleObject(getPuzzleObjectById(round.objectShapeId), canvas.width / 2, 127, 34);
      } else if (currentStageIndex === 1) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#e9d5ff";
        ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("BLUEPRINT • BUILD FROM SHADOW PARTS", canvas.width / 2, 76);
        ctx.restore();
        if (puzzleSolved) {
          drawLevel6OriginalObject(round, canvas.width / 2, 130, 50, false);
          ctx.save();
          ctx.fillStyle = "#86efac";
          ctx.textAlign = "center";
          ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
          ctx.fillText("ORIGINAL RECONSTRUCTED", canvas.width / 2, 193);
          ctx.restore();
        } else {
          drawLevel6OriginalObject(round, canvas.width / 2, 132, 43, true);
          getLevel6ReconstructionSlots(round).forEach((slot, index) => {
            const optionIndex = level6PartArrangement[index];
            traceRoundedRect(slot.x - 18, slot.y - 16, 36, 32, 7);
            ctx.save();
            ctx.fillStyle = optionIndex === null ? "rgba(76, 29, 149, 0.26)" : "rgba(76, 29, 149, 0.54)";
            ctx.fill();
            ctx.lineWidth = level6ActivePartSlot === index ? 2.5 : 1.5;
            ctx.strokeStyle = level6ActivePartSlot === index ? "#e9d5ff" : "rgba(192, 132, 252, 0.65)";
            ctx.setLineDash(optionIndex === null ? [4, 3] : []);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
            if (optionIndex !== null && optionIndex >= 0) {
              const option = shadowOptions[optionIndex];
              drawShadowShape(option.shapeId, slot.x, slot.y, 13, true, option.rotation || 0);
            }
            ctx.save();
            ctx.textAlign = "center";
            ctx.fillStyle = "#c4b5fd";
            ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
            ctx.fillText(String(index + 1), slot.x, slot.y + 26);
            ctx.restore();
          });
        }
      } else if (currentStageIndex === 2) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#e9d5ff";
        ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("TWO LIGHTS • TWO CAST SHADOWS", canvas.width / 2, 76);
        ctx.restore();
        drawPuzzleObject(getPuzzleObjectById(round.objectShapeId), canvas.width / 2, 132, 31);
        drawLevel6LightSource(round.lightAngles[0], canvas.width / 2, 132, "LIGHT A", "#fbbf24");
        drawLevel6LightSource(round.lightAngles[1], canvas.width / 2, 132, "LIGHT B", "#67e8f9");
      } else {
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#e9d5ff";
        ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("SCENE OBJECTS", canvas.width / 2, 75);
        ctx.restore();
        const sceneSpacing = Math.min(82, 360 / round.sceneObjects.length);
        const sceneStartX = canvas.width / 2 - sceneSpacing * (round.sceneObjects.length - 1) / 2;
        round.sceneObjects.forEach((shapeId, index) => {
          const x = sceneStartX + sceneSpacing * index;
          drawPuzzleObject(getPuzzleObjectById(shapeId), x, 112, Math.min(22, 100 / round.sceneObjects.length));
          ctx.save();
          ctx.textAlign = "center";
          ctx.fillStyle = "#e9d5ff";
          ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
          ctx.fillText(String.fromCharCode(65 + index), x, 139);
          ctx.restore();
        });
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#e9d5ff";
        ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("SHADOW EVIDENCE", canvas.width / 2, 151);
        ctx.restore();
        const shadowSpacing = Math.min(82, 360 / round.shadowBank.length);
        const shadowStartX = canvas.width / 2 - shadowSpacing * (round.shadowBank.length - 1) / 2;
        round.shadowBank.forEach((shapeId, index) => {
          const x = shadowStartX + shadowSpacing * index;
          drawShadowShape(shapeId, x, 174, Math.min(17, 75 / round.shadowBank.length), false);
          ctx.save();
          ctx.textAlign = "center";
          ctx.fillStyle = "#e9d5ff";
          ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
          ctx.fillText(String(index + 1), x, 195);
          ctx.restore();
        });
      }

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f8fafc";
      ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        currentStageIndex === 0 ? "PREDICT THE SHADOW FROM THE NEW LIGHT"
          : currentStageIndex === 1 ? "SELECT PARTS IN ASSEMBLY ORDER"
            : currentStageIndex === 2 ? "IDENTIFY THE CORRECT DOUBLE SHADOW"
              : "MATCH EACH OBJECT TO ITS SHADOW",
        canvas.width / 2,
        currentStageIndex === 3 ? 211 : 204
      );
      ctx.restore();
      return;
    }

    if (currentLevelId === "level5") {
      const round = puzzleRounds[currentRoundIndex];
      if (currentStageIndex === 3) {
        ctx.save();
        traceRoundedRect(250, 28, 300, 194, 18);
        ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#c4b5fd";
        ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("FINAL CHALLENGE", canvas.width / 2, 48);

        const sequenceStartX = canvas.width / 2 - 60;
        round.sequence.forEach((shapeId, index) => {
          const centerX = sequenceStartX + index * 40;
          traceRoundedRect(centerX - 18, 66, 36, 44, 8);
          ctx.fillStyle = shapeId ? "rgba(76, 29, 149, 0.4)" : "rgba(126, 34, 206, 0.24)";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = shapeId ? "rgba(167, 139, 250, 0.55)" : "rgba(232, 121, 249, 0.9)";
          if (!shapeId) {
            ctx.setLineDash([4, 3]);
          }
          ctx.stroke();
          ctx.setLineDash([]);

          if (shapeId) {
            drawPuzzleObject(getPuzzleObjectById(shapeId), centerX, 88, 17, index * Math.PI / 8);
          } else {
            ctx.fillStyle = "#f0abfc";
            ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
            ctx.fillText("?", centerX, 88);
          }
          ctx.fillStyle = "#c4b5fd";
          ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
          ctx.fillText(String(index + 1), centerX, 118);
        });

        ctx.fillStyle = "#e9d5ff";
        ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("Match the rotated shadow below", canvas.width / 2, 138);
        drawShadowShape(round.shadowShapeId, canvas.width / 2, 174, 24, false, round.shadowRotation);
        ctx.fillStyle = "#e9d5ff";
        ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("TARGET SHADOW", canvas.width / 2, 207);
        ctx.restore();
        return;
      }

      if (currentStageIndex === 2) {
        ctx.save();
        traceRoundedRect(250, 28, 300, 194, 18);
        ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#c4b5fd";
        ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("ODD SHADOW OUT", canvas.width / 2, 70);
        ctx.fillStyle = "#f8fafc";
        ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("Which shadow is different?", canvas.width / 2, 122);
        ctx.fillStyle = "#e9d5ff";
        ctx.font = '15px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("Select one of the four silhouettes below.", canvas.width / 2, 174);
        ctx.restore();
        return;
      }

      if (currentStageIndex === 1) {
        ctx.save();
        traceRoundedRect(250, 28, 300, 194, 18);
        ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#c4b5fd";
        ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("COMPLETE THE SHAPE SEQUENCE", canvas.width / 2, 52);

        const sequenceStartX = canvas.width / 2 - 100;
        round.sequence.forEach((shapeId, index) => {
          const centerX = sequenceStartX + index * 50;
          traceRoundedRect(centerX - 22, 82, 44, 76, 10);
          ctx.fillStyle = shapeId ? "rgba(76, 29, 149, 0.4)" : "rgba(126, 34, 206, 0.24)";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = shapeId ? "rgba(167, 139, 250, 0.55)" : "rgba(232, 121, 249, 0.9)";
          if (!shapeId) {
            ctx.setLineDash([5, 4]);
          }
          ctx.stroke();
          ctx.setLineDash([]);

          if (shapeId) {
            drawPuzzleObject(getPuzzleObjectById(shapeId), centerX, 120, 25);
          } else {
            ctx.fillStyle = "#f0abfc";
            ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
            ctx.fillText("?", centerX, 121);
          }
          ctx.fillStyle = "#c4b5fd";
          ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
          ctx.fillText(String(index + 1), centerX, 172);
        });
        ctx.fillStyle = "#f8fafc";
        ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("Which shape belongs in the empty space?", canvas.width / 2, 202);
        ctx.restore();
        return;
      }

      const targetObject = getPuzzleObjectById(round.targetShapeId);
      ctx.save();
      traceRoundedRect(250, 28, 300, 194, 18);
      ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#c4b5fd";
      ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText("ROTATED TARGET", canvas.width / 2, 52);
      ctx.restore();
      drawPuzzleObject(targetObject, canvas.width / 2, 120, 58, round.targetRotation);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f8fafc";
      ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${targetObject.label} • MATCH ITS ROTATION`, canvas.width / 2, 194);
      ctx.restore();
      return;
    }

    if (currentLevelId === "level4" && currentStageIndex === 3) {
      const targetShapeIds = puzzleRounds[currentRoundIndex].targetShapeIds;
      ctx.save();
      traceRoundedRect(250, 28, 300, 194, 18);
      ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#c4b5fd";
      ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        memoryTargetVisible ? "MEMORIZE THE MIX" : "MATCH THE MIX",
        canvas.width / 2,
        48
      );
      ctx.restore();

      const positions = [280, 360, 440, 520];
      targetShapeIds.forEach((shapeId, index) => {
        if (memoryTargetVisible) {
          drawPuzzleObject(getPuzzleObjectById(shapeId), positions[index], 94, 27);
        }
        drawShadowShape("circle", positions[index], 151, 28, false);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#e9d5ff";
        ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`SHADOW ${index + 1}`, positions[index], 196);
        ctx.restore();
      });
      return;
    }

    if (currentLevelId === "level4" && currentStageIndex === 2) {
      const targetShapeIds = puzzleRounds[currentRoundIndex].targetShapeIds;
      ctx.save();
      traceRoundedRect(250, 28, 300, 194, 18);
      ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#c4b5fd";
      ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        memoryTargetVisible ? "MEMORIZE EACH COLOR" : "MATCH EACH SHADOW",
        canvas.width / 2,
        52
      );
      ctx.restore();

      const positions = [320, 400, 480];
      targetShapeIds.forEach((shapeId, index) => {
        if (memoryTargetVisible) {
          drawPuzzleObject(getPuzzleObjectById(shapeId), positions[index], 103, 32);
        }
        drawShadowShape(shapeId, positions[index], 157, 34, false);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#e9d5ff";
        ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`SHADOW ${index + 1}`, positions[index], 203);
        ctx.restore();
      });
      return;
    }

    if (currentLevelId === "level4" && currentStageIndex === 1 && memoryTargetVisible) {
      const currentShapeId = puzzleRounds[currentRoundIndex].targetShapeIds[memorySequenceShapeIndex];
      ctx.save();
      traceRoundedRect(250, 28, 300, 194, 18);
      ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#c4b5fd";
      ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`SHAPE ${memorySequenceShapeIndex + 1} OF 3`, canvas.width / 2, 52);
      ctx.restore();
      drawPuzzleObject(getPuzzleObjectById(currentShapeId), canvas.width / 2, 120, 58);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f8fafc";
      ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(getPuzzleObjectById(currentShapeId).label, canvas.width / 2, 194);
      ctx.restore();
      return;
    }

    if (currentLevelId === "level4" && !memoryTargetVisible) {
      ctx.save();
      traceRoundedRect(250, 28, 300, 194, 18);
      ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#e9d5ff";
      ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText("SHAPE HIDDEN", canvas.width / 2, 125);
      ctx.restore();
      return;
    }

    const mixedRound = currentLevelId === "level3"
      ? levelThreeRounds[currentRoundIndex]
      : null;
    const targetObject = mixedRound ? null : getPuzzleObjectById(targetShapeId);
    if (!mixedRound && !targetObject) {
      return;
    }

    ctx.save();
    traceRoundedRect(250, 28, 300, 194, 18);
    ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(167, 139, 250, 0.55)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#c4b5fd";
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("CURRENT TARGET", canvas.width / 2, 52);
    ctx.restore();

    const targetShapeIds = mixedRound ? mixedRound.targetShapeIds : [targetObject.id];
    if (mixedRound) {
      getShapeCompositionLayout(targetShapeIds, canvas.width / 2, 120, 154, 58)
        .forEach(({ shapeId, x, size }) => {
          drawPuzzleObject(getPuzzleObjectById(shapeId), x, 120, size);
        });
    } else {
      drawPuzzleObject(targetObject, canvas.width / 2, 120, 58);
    }

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f8fafc";
    ctx.font = `bold ${mixedRound ? 15 : 18}px "Segoe UI", system-ui, sans-serif`;
    const targetLabel = targetShapeIds
      .map((shapeId) => getPuzzleObjectById(shapeId).label)
      .join(" + ");
    ctx.fillText(targetLabel, canvas.width / 2, 194);
    ctx.restore();
  }

  function drawShapeComposition(shapeIds, centerX, centerY, maxSpan, baseSize, isSelected) {
    getShapeCompositionLayout(shapeIds, centerX, centerY, maxSpan, baseSize)
      .forEach(({ shapeId, x, size }) => {
        drawShadowShape(shapeId, x, centerY, size, isSelected);
      });
  }

  function drawLevel6OriginalObject(round, centerX, centerY, size, isShadow) {
    if (round.originalShapeId === "house") {
      const drawPart = isShadow ? drawShadowShape : (shapeId, x, y, partSize) =>
        drawPuzzleObject(getPuzzleObjectById(shapeId), x, y, partSize);
      drawPart("square", centerX, centerY + size * 0.18, size * 0.52);
      drawPart("triangle", centerX, centerY - size * 0.34, size * 0.52);
      drawPart("rectangle", centerX, centerY + size * 0.32, size * 0.16);
      return;
    }
    if (round.originalShapeId === "rocket") {
      const drawPart = isShadow ? drawShadowShape : (shapeId, x, y, partSize, selected, rotation) =>
        drawPuzzleObject(getPuzzleObjectById(shapeId), x, y, partSize, rotation);
      drawPart("rectangle", centerX, centerY, size * 0.34, false, Math.PI / 2);
      drawPart("triangle", centerX, centerY - size * 0.48, size * 0.32);
      drawPart("triangle", centerX - size * 0.24, centerY + size * 0.18, size * 0.24, false, -Math.PI / 2);
      drawPart("triangle", centerX + size * 0.24, centerY + size * 0.18, size * 0.24, false, Math.PI / 2);
      return;
    }
    if (isShadow) {
      drawShadowShape(round.originalShapeId, centerX, centerY, size, false);
    } else {
      drawPuzzleObject(getPuzzleObjectById(round.originalShapeId), centerX, centerY, size);
    }
  }

  function getLevel6ReconstructionSlots(round) {
    const centerX = canvas.width / 2;
    const centerY = 132;
    if (round.originalShapeId === "diamond") {
      return [{ x: centerX, y: centerY - 25 }, { x: centerX, y: centerY + 25 }];
    }
    if (round.originalShapeId === "house") {
      return [
        { x: centerX, y: centerY + 16 },
        { x: centerX, y: centerY - 17 },
        { x: centerX, y: centerY + 27 }
      ];
    }
    if (round.originalShapeId === "star") {
      return [
        { x: centerX, y: centerY },
        { x: centerX, y: centerY - 27 },
        { x: centerX - 23, y: centerY + 18 },
        { x: centerX + 23, y: centerY + 18 }
      ];
    }
    return [
      { x: centerX, y: centerY - 30 },
      { x: centerX, y: centerY },
      { x: centerX - 20, y: centerY + 18 },
      { x: centerX + 20, y: centerY + 18 }
    ];
  }

  function findLevel6ReconstructionSlotAtPoint(x, y) {
    const round = puzzleRounds[currentRoundIndex];
    if (!round || !round.targetParts) {
      return -1;
    }
    let nearestSlot = -1;
    let nearestDistance = Infinity;
    getLevel6ReconstructionSlots(round).forEach((slot, index) => {
      const offsetX = x - slot.x;
      const offsetY = y - slot.y;
      if (Math.abs(offsetX) <= 20 && Math.abs(offsetY) <= 18) {
        const distance = offsetX * offsetX + offsetY * offsetY;
        if (distance < nearestDistance) {
          nearestSlot = index;
          nearestDistance = distance;
        }
      }
    });
    return nearestSlot;
  }

  function drawLevel6LightSource(angle, centerX, centerY, label, color) {
    const sourceX = centerX + Math.cos(angle) * 104;
    const sourceY = centerY + Math.sin(angle) * 44;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(sourceX, sourceY);
    ctx.lineTo(centerX, centerY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(sourceX, sourceY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(label, sourceX, sourceY + 18);
    ctx.restore();
  }

  function getShapeCompositionLayout(shapeIds, centerX, centerY, maxSpan, baseSize) {
    const shapeCount = shapeIds.length;
    const size = shapeCount === 1 ? baseSize : baseSize * (shapeCount === 2 ? 0.64 : 0.48);
    const spacing = shapeCount > 1 ? Math.min(baseSize * 1.24, maxSpan / (shapeCount - 1)) : 0;
    const firstX = centerX - (spacing * (shapeCount - 1)) / 2;
    return shapeIds.map((shapeId, index) => ({
      shapeId,
      x: firstX + spacing * index,
      size
    }));
  }

  function drawShadowShape(shapeId, centerX, centerY, size, isSelected, rotation = 0) {
    ctx.save();
    if (rotation !== 0) {
      ctx.translate(centerX, centerY);
      ctx.rotate(rotation);
      ctx.translate(-centerX, -centerY);
    }
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    traceShapeById(shapeId, centerX, centerY, size);
    ctx.fillStyle = "#060411";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = isSelected
      ? "rgba(216, 180, 254, 0.6)"
      : "rgba(167, 139, 250, 0.35)";
    ctx.stroke();
    ctx.restore();
  }

  // Draw one clickable shadow option card below the current target
  function drawShadowOptionCard(option, isSelected, isHovered) {
    const centerX = option.x + option.width / 2;
    const shapeSize = option.shapeSize || 54;
    const shapeCenterY = option.y + (option.shapeOffsetY || 84);
    const spotlightRadius = shapeSize + 14;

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
      spotlightRadius
    );
    spotlight.addColorStop(
      0,
      isSelected ? "rgba(216, 180, 254, 0.38)" : "rgba(167, 139, 250, 0.28)"
    );
    spotlight.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = spotlight;
    ctx.beginPath();
    ctx.arc(centerX, shapeCenterY, spotlightRadius, 0, Math.PI * 2);
    ctx.fill();

    if (currentLevelId === "level6" && currentStageIndex === 0) {
      drawShadowShape(
        option.shapeId,
        centerX + option.shadowOffsetX,
        shapeCenterY + option.shadowOffsetY,
        shapeSize * 0.72 * option.shadowScaleX,
        isSelected,
        option.shadowRotation
      );
    } else if (currentLevelId === "level6" && currentStageIndex === 2) {
      const shadowSize = shapeSize * 0.56 * option.scale;
      option.offsets.forEach((offset) => {
        drawShadowShape(
          puzzleRounds[currentRoundIndex].objectShapeId,
          centerX + offset[0],
          shapeCenterY + offset[1],
          shadowSize,
          isSelected,
          option.rotation
        );
      });
    } else if (currentLevelId === "level6" && currentStageIndex === 3) {
      const mapping = option.mapping;
      const rowHeight = Math.min(22, 104 / mapping.length);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isSelected ? "#f3e8ff" : "#e2e8f0";
      ctx.font = `bold ${isCompactCanvas ? 14 : 12}px "Segoe UI", system-ui, sans-serif`;
      mapping.forEach((shadowIndex, index) => {
        ctx.fillText(`${String.fromCharCode(65 + index)}  ->  ${shadowIndex + 1}`, centerX, option.y + 50 + index * rowHeight);
      });
    } else if (currentLevelId === "level6") {
      drawShadowShape(option.shapeId, centerX, shapeCenterY, shapeSize, isSelected, option.rotation || 0);
    } else if (currentLevelId === "level5" && (currentStageIndex === 2 || currentStageIndex === 3)) {
      drawShadowShape(option.shapeId, centerX, shapeCenterY, shapeSize, isSelected, option.rotation || 0);
    } else if (currentLevelId === "level5") {
      drawPuzzleObject(getPuzzleObjectById(option.shapeId), centerX, shapeCenterY, shapeSize, option.rotation);
    } else if (currentLevelId === "level4" && currentStageIndex >= 1) {
      drawPuzzleObject(getPuzzleObjectById(option.id), centerX, shapeCenterY, shapeSize);
    } else {
      drawShapeComposition(
        option.shapeIds || [option.id],
        centerX,
        shapeCenterY,
        option.width - 44,
        shapeSize,
        isSelected
      );
    }

    // Option label at the bottom of the card
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isSelected ? "#f3e8ff" : "#cbd5e1";
    ctx.font = `bold ${option.labelFontSize || 15}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(option.label, centerX, option.y + option.height - (option.labelOffset || 22));

    ctx.restore();
  }

  // Draw the current target and all four registered shadow options.
  function drawPuzzleScene() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    if (currentLevelId === "level2") {
      gradient.addColorStop(0, "#10263a");
      gradient.addColorStop(0.55, "#31205e");
      gradient.addColorStop(1, "#172554");
    } else if (currentLevelId === "level3") {
      gradient.addColorStop(0, "#231044");
      gradient.addColorStop(0.55, "#3b176f");
      gradient.addColorStop(1, "#161b4c");
    } else if (currentLevelId === "level5") {
      gradient.addColorStop(0, "#201044");
      gradient.addColorStop(0.55, "#46217a");
      gradient.addColorStop(1, "#18194f");
    } else if (currentLevelId === "level6") {
      gradient.addColorStop(0, "#1c1245");
      gradient.addColorStop(0.55, "#3b1b70");
      gradient.addColorStop(1, "#211044");
    } else {
      gradient.addColorStop(0, "#1a0b2e");
      gradient.addColorStop(0.55, "#2e1065");
      gradient.addColorStop(1, "#172554");
    }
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
    const prompt = currentLevelId === "level2"
      ? "SHAPE CHALLENGE • MATCH THE SHADOW"
      : currentLevelId === "level3"
        ? "MIXED SHAPES • MATCH THE ARRANGEMENT"
        : currentLevelId === "level4"
          ? currentStageIndex === 1
            ? memoryTargetVisible
              ? `WATCH THE SEQUENCE • ${memorySequenceShapeIndex + 1} / 3`
              : "REPEAT THE SEQUENCE"
            : currentStageIndex === 2
              ? memoryTargetVisible ? "REMEMBER THE COLOR MATCHES" : "MATCH THE SHADOWS"
              : currentStageIndex === 3
                ? memoryTargetVisible ? "MEMORIZE THE FOUR-SHAPE MIX" : "REBUILD THE MIX"
                : memoryTargetVisible ? "MEMORIZE THE SHAPE" : "WHICH SHAPE DID YOU SEE?"
        : currentLevelId === "level5"
          ? currentStageIndex === 1
            ? "MISSING SHAPE • COMPLETE THE SEQUENCE"
            : currentStageIndex === 2
              ? "ODD SHADOW OUT • FIND THE DIFFERENT SHAPE"
              : currentStageIndex === 3
                ? "FINAL CHALLENGE • ROTATE, COMPLETE, MATCH"
                : "ADVANCED PUZZLE • IDENTIFY THE ROTATION"
        : currentLevelId === "level6"
          ? currentStageIndex === 0
              ? "LIGHT DIRECTION • PREDICT THE SHADOW"
            : currentStageIndex === 1
                ? "SHADOW RECONSTRUCTION • REBUILD THE BROKEN SHADOW"
              : currentStageIndex === 2
                ? "DOUBLE SHADOW • COMPARE TWO LIGHT SOURCES"
                : "SHADOW DETECTIVE • MATCH THE SCENE"
          : "MATCH THE SHADOW";
    ctx.fillText(prompt, canvas.width / 2, 247);
    ctx.restore();

    // Bottom section: four separate clickable shadow options
    if (currentLevelId !== "level4" || !memoryTargetVisible) {
      shadowOptions.forEach((option, index) => {
        const sequenceOrder = currentLevelId === "level4" && currentStageIndex >= 1
          ? memorySequenceSelection.indexOf(index)
          : -1;
        const reconstructionSlot = currentLevelId === "level6" && currentStageIndex === 1
          ? level6PartArrangement.indexOf(index)
          : -1;
        const displayedOption = sequenceOrder >= 0
          ? {
            ...option,
            label: currentStageIndex >= 2
              ? `Shadow ${sequenceOrder + 1}: ${option.label}`
              : `${sequenceOrder + 1}. ${option.label}`
          }
          : reconstructionSlot >= 0
            ? { ...option, label: `Slot ${reconstructionSlot + 1}: ${option.label}` }
            : option;
        drawShadowOptionCard(
          displayedOption,
          currentLevelId === "level4" && currentStageIndex >= 1
            ? sequenceOrder >= 0
            : currentLevelId === "level6" && currentStageIndex === 1
              ? reconstructionSlot >= 0
            : selectedOptionIndex === index,
          hoveredOptionIndex === index
        );
      });
    }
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
    if (currentLevelId === "level6" && puzzleSolved) {
      return;
    }
    if (currentLevelId === "level4" && memoryTargetVisible) {
      return;
    }
    const point = getCanvasCoordinates(event);
    const clickedIndex = findOptionAtPoint(point.x, point.y);

    if (clickedIndex !== null) {
      if (currentLevelId === "level6" && currentStageIndex === 1) {
        const existingSlot = level6PartArrangement.indexOf(clickedIndex);
        if (existingSlot === level6ActivePartSlot) {
          level6PartArrangement[level6ActivePartSlot] = null;
        } else {
          if (existingSlot >= 0) {
            level6PartArrangement[existingSlot] = null;
          }
          level6PartArrangement[level6ActivePartSlot] = clickedIndex;
        }
        const nextEmptySlot = level6PartArrangement.indexOf(null);
        if (nextEmptySlot >= 0) {
          level6ActivePartSlot = nextEmptySlot;
        }
        clearStatusMessage();
        drawPuzzleScene();
        return;
      }
      if (currentLevelId === "level4" && currentStageIndex >= 1) {
        if (puzzleSolved) {
          return;
        }
        const selectedIndex = memorySequenceSelection.indexOf(clickedIndex);
        if (selectedIndex >= 0) {
          memorySequenceSelection.splice(selectedIndex, 1);
        } else if (memorySequenceSelection.length < puzzleRounds[currentRoundIndex].targetShapeIds.length) {
          memorySequenceSelection.push(clickedIndex);
        }
        clearStatusMessage();
        drawPuzzleScene();
        return;
      }
      selectedOptionIndex = clickedIndex;
      clearStatusMessage();
      drawPuzzleScene();
      console.log(`SHADOW CODE: Selected ${shadowOptions[clickedIndex].label}.`);
      return;
    }

    if (currentLevelId === "level6" && currentStageIndex === 1) {
      const clickedSlot = findLevel6ReconstructionSlotAtPoint(point.x, point.y);
      if (clickedSlot >= 0) {
        level6ActivePartSlot = clickedSlot;
        setStatusMessage(`Blueprint slot ${clickedSlot + 1} selected. Choose a piece to place it.`);
        drawPuzzleScene();
      }
    }
  }

  // Update cursor and subtle hover highlight when moving across shadow options
  function handleCanvasMouseMove(event) {
    const point = getCanvasCoordinates(event);
    const nextHoverIndex = findOptionAtPoint(point.x, point.y);
    const hoveringAssemblySlot = currentLevelId === "level6"
      && currentStageIndex === 1
      && findLevel6ReconstructionSlotAtPoint(point.x, point.y) >= 0;

    canvas.style.cursor = nextHoverIndex !== null || hoveringAssemblySlot ? "pointer" : "default";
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
    playGameSound("achievement");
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
    if (currentLevelId === "level6" && puzzleSolved) {
      return;
    }

    const isMissingShapeSequence = currentLevelId === "level5" && currentStageIndex === 1;
    const isOddShadowOut = currentLevelId === "level5" && currentStageIndex === 2;
    const isFinalChallenge = currentLevelId === "level5" && currentStageIndex === 3;
    const isLevel6Challenge = currentLevelId === "level6";
    const isLevel6Reconstruction = isLevel6Challenge && currentStageIndex === 1;
    const isMemorySequence = currentLevelId === "level4" && currentStageIndex === 1;
    const isColorRecall = currentLevelId === "level4" && currentStageIndex === 2;
    const isMemoryMaster = currentLevelId === "level4" && currentStageIndex === 3;
    const isOrderedMemoryMatch = isMemorySequence || isColorRecall || isMemoryMaster;
    const expectedSequence = isOrderedMemoryMatch ? puzzleRounds[currentRoundIndex].targetShapeIds : null;
    if (isOrderedMemoryMatch && memorySequenceSelection.length !== expectedSequence.length) {
      setStatusMessage(
        isColorRecall || isMemoryMaster
          ? `Match a shape to each of the ${expectedSequence.length} shadows before checking.`
          : "Select all three shapes in the order you remember.",
        "status-warning"
      );
      return;
    }
    const expectedParts = isLevel6Reconstruction ? puzzleRounds[currentRoundIndex].targetParts : null;
    if (isLevel6Reconstruction && level6PartArrangement.some((optionIndex) => optionIndex === null || optionIndex < 0)) {
      setStatusMessage(
        "Fill every blueprint slot with a shadow part before checking.",
        "status-warning"
      );
      return;
    }
    if (!isOrderedMemoryMatch && !isLevel6Reconstruction && selectedOptionIndex === null) {
      setStatusMessage(
        isMissingShapeSequence
          ? "Please select a shape first."
          : isOddShadowOut ? "Please select the shadow that looks different."
            : isLevel6Challenge ? "Please select an answer first." : "Please select a shadow first.",
        "status-warning"
      );
      console.log(`SHADOW CODE: Check Answer clicked with no ${isMissingShapeSequence ? "shape" : "shadow"} selected.`);
      return;
    }

    const isCorrect = isOrderedMemoryMatch
      ? memorySequenceSelection.every((optionIndex, index) => shadowOptions[optionIndex].id === expectedSequence[index])
      : isLevel6Reconstruction
        ? level6PartArrangement.every((optionIndex, index) => shadowOptions[optionIndex].id === expectedParts[index])
        : shadowOptions[selectedOptionIndex].id === targetShapeId;
    if (isCorrect) {
      if (!puzzleSolved) {
        puzzleSolved = true;
        playGameSound("correct");
        if (!completedRounds.has(currentRoundIndex)) {
          const isFirstCompletedPuzzle = completedRounds.size === 0;
          completedRounds.add(currentRoundIndex);
          if (isLevel6Challenge) {
            currentScore += Math.max(0, pointsPerCorrect - (level6HintUsed ? 2 : 0));
            const roundKey = getLevel6RoundKey(currentStageIndex, currentRoundIndex);
            if (!level6Progress.completedRounds.includes(roundKey)) {
              level6Progress.completedRounds.push(roundKey);
            }
            if (!level6Progress.correctRounds.includes(roundKey)) {
              level6Progress.correctRounds.push(roundKey);
            }
            level6Progress.stageIndex = currentStageIndex;
            level6Progress.roundIndex = currentRoundIndex;
            level6Progress.score = currentScore;
            saveLevel6Progress();
          } else {
            currentScore += pointsPerCorrect;
          }
          updateHud();
          triggerResetFlash(scoreDisplay);
          if (isFirstCompletedPuzzle) {
            unlockAchievement("first-victory");
          }
        }
        unlockAchievement("perfect-match");
        nextPuzzleButton.classList.remove("hidden");
      }
      const level6SuccessMessage = currentStageIndex === 0
        ? "Correct light reading! You predicted the shadow's new direction."
        : currentStageIndex === 1
          ? "Reconstruction complete! You placed the shadow parts in the blueprint to reveal the original."
          : currentStageIndex === 2
            ? "Double shadow solved! You matched the result from both light sources."
            : "Case solved! Every object is matched to its correct shadow.";
      const level6RoundPoints = Math.max(0, pointsPerCorrect - (level6HintUsed ? 2 : 0));
      setStatusMessage(
        isMissingShapeSequence
          ? "Correct! You found the missing shape in the sequence."
          : isOddShadowOut
            ? "Correct! You found the odd shadow out."
            : isFinalChallenge
              ? "Correct! The missing shape and rotated shadow match."
              : isLevel6Challenge
                ? `${level6SuccessMessage} +${level6RoundPoints} points${level6HintUsed ? " (hint used: -2)" : ""}.`
              : isColorRecall
          ? "Correct matches! You remembered every color."
          : isMemoryMaster
            ? "Perfect mix! You matched all four shapes."
            : isMemorySequence ? "Correct sequence! Great memory!" : "Correct! Great job!",
        "status-success"
      );
      if (isLevel6Reconstruction) {
        drawPuzzleScene();
      }
      console.log(`SHADOW CODE: Correct ${isMemoryMaster ? "mixed memory matches" : isColorRecall ? "color matches" : isMemorySequence ? "sequence" : "shadow"} selected. Score: ${currentScore}`);
    } else {
      playGameSound("incorrect");
      setStatusMessage(
        isMissingShapeSequence
          ? "Not quite. Look for the shape pattern and try again."
          : isOddShadowOut
            ? "Not quite. Compare the silhouettes and try again."
            : isFinalChallenge
              ? "Not quite. Check both the missing shape and its rotation."
              : isLevel6Challenge
                ? currentStageIndex === 0
                  ? "Not quite. The shadow moves away from the new light source."
                  : currentStageIndex === 1
                    ? "Not quite. Recheck each shadow part's blueprint position and orientation."
                    : currentStageIndex === 2
                      ? "Not quite. Compare both projections; a single shadow is not enough."
                      : "Not quite. Compare the object contours against the numbered shadows."
          : isColorRecall
          ? "Not quite. Recheck which color belongs to each shadow."
          : isMemoryMaster
            ? "Not quite. Recheck the four-shape order and try again."
            : isMemorySequence ? "Not quite. Adjust your sequence and try again." : "Wrong answer! Try again!",
        "status-error"
      );
      console.log(`SHADOW CODE: Wrong ${isMemoryMaster ? "mixed memory matches" : isColorRecall ? "color matches" : isMemorySequence ? "sequence" : "shadow"} selected. Score: ${currentScore}`);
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
    gameScreen,
    completionScreen
  ];

  // Show one screen view at a time and hide all others
  function showScreen(targetScreen) {
    if (targetScreen !== gameScreen && memoryRevealTimeoutId !== null) {
      clearTimeout(memoryRevealTimeoutId);
      memoryRevealTimeoutId = null;
      memoryTargetVisible = false;
      memorySequenceShapeIndex = -1;
      checkButton.disabled = false;
    }
    clearStatusMessage();
    hoveredOptionIndex = null;
    allScreens.forEach((screen) => {
      if (screen) {
        screen.classList.remove("screen-enter");
        screen.classList.toggle("hidden", screen !== targetScreen);
        if (screen === targetScreen) {
          void screen.offsetWidth;
          screen.classList.add("screen-enter");
        }
      }
    });
  }

  function triggerRoundTransition() {
    canvasWrapper.classList.remove("round-transition");
    void canvasWrapper.offsetWidth;
    canvasWrapper.classList.add("round-transition");
  }

  function handleCanvasResize() {
    const compactLayout = window.matchMedia("(max-width: 560px)").matches;
    if (compactLayout === isCompactCanvas) {
      return;
    }

    isCompactCanvas = compactLayout;
    canvas.height = isCompactCanvas ? 640 : 500;
    const selectedPartIds = currentLevelId === "level6" && currentStageIndex === 1
      ? level6PartArrangement.map((index) => index === null ? null : shadowOptions[index].id)
      : [];
    selectedOptionIndex = null;
    hoveredOptionIndex = null;
    generateShadowOptions();
    if (selectedPartIds.length > 0) {
      level6PartArrangement = selectedPartIds.map((id) =>
        id === null ? null : shadowOptions.findIndex((option) => option.id === id)
      );
    }
    drawPuzzleScene();
  }

  function loadCurrentRound(animate = false) {
    if (memoryRevealTimeoutId !== null) {
      clearTimeout(memoryRevealTimeoutId);
      memoryRevealTimeoutId = null;
    }
    const round = puzzleRounds[currentRoundIndex];
    targetShapeId = currentLevelId === "level3" || currentLevelId === "level5" || currentLevelId === "level6"
      ? round.correctOptionId
      : currentLevelId === "level4"
        ? round.targetShapeId || null
        : round;
    const isMemoryStage = currentLevelId === "level4";
    const isMemorySequence = isMemoryStage && currentStageIndex === 1;
    const isColorRecall = isMemoryStage && currentStageIndex === 2;
    const isMemoryMaster = isMemoryStage && currentStageIndex === 3;
    memoryTargetVisible = isMemoryStage;
    memorySequenceShapeIndex = isMemorySequence ? 0 : -1;
    memorySequenceSelection = [];
    level6PartArrangement = currentLevelId === "level6" && currentStageIndex === 1
      ? Array(round.targetParts.length).fill(null)
      : [];
    level6ActivePartSlot = 0;
    level6HintUsed = false;
    puzzleInstruction.textContent = currentLevelId === "level6"
      ? currentStageIndex === 0
        ? "Follow the two light positions. Choose the shadow cast after the source moves."
        : currentStageIndex === 1
          ? "Choose a numbered blueprint slot, then select a broken shadow piece to place it. Rebuild the silhouette."
          : currentStageIndex === 2
            ? "Two lamps cast at once. Compare the paired silhouettes and select the combined shadow."
            : "Inspect each object and the shuffled shadow evidence. Choose the mapping that matches every contour."
      : currentLevelId === "level3"
      ? round.instruction
      : currentLevelId === "level5"
        ? currentStageIndex === 1
          ? "Study the sequence and its repeating pattern. Select the shape that belongs in the empty space, then check your answer."
          : currentStageIndex === 2
            ? "Compare the four dark silhouettes and select the one that differs from the other three. Then check your answer."
            : currentStageIndex === 3
              ? "Use the sequence to identify the missing shape, then match the target shadow's shape and rotation from the four options."
              : "Compare the target shape's orientation with the four options. Select the option rotated the same way, then check your answer."
      : isMemoryStage
        ? isMemorySequence
          ? "Watch three shapes appear one at a time. Then select them in the same order."
          : isColorRecall
            ? "Study the three colored shapes and their shadows. After the colors disappear, choose the shape that matches each numbered shadow."
            : isMemoryMaster
              ? "Memorize the four colored shapes shown above the shadows. Once hidden, select the four shapes in the same left-to-right order."
              : "Remember the shape while it is shown. It will disappear after a few seconds."
        : "";
    puzzleInstruction.classList.toggle("hidden", currentLevelId !== "level3" && currentLevelId !== "level5" && currentLevelId !== "level6" && !isMemoryStage);
    puzzleSolved = completedRounds.has(currentRoundIndex);
    selectedOptionIndex = null;
    hoveredOptionIndex = null;
    checkButton.disabled = isMemoryStage;
    nextPuzzleButton.classList.toggle("hidden", !puzzleSolved);
    level6HintButton.classList.toggle("hidden", currentLevelId !== "level6" || puzzleSolved);
    level6HintButton.disabled = false;
    level6HintButton.textContent = "Show Hint (-2 pts)";
    clearStatusMessage();
    generateShadowOptions();
    if (currentLevelId === "level6" && puzzleSolved) {
      const roundKey = getLevel6RoundKey(currentStageIndex, currentRoundIndex);
      const correct = level6Progress.correctRounds.includes(roundKey);
      selectedOptionIndex = currentStageIndex === 1
        ? null
        : shadowOptions.findIndex((option) => option.id === targetShapeId);
      if (currentStageIndex === 1 && correct) {
        level6PartArrangement = round.targetParts.map((partId) =>
          shadowOptions.findIndex((option) => option.id === partId)
        );
      }
      setStatusMessage(
        correct
          ? "Correct! Progress saved."
          : "This round was completed without points.",
        correct ? "status-success" : "status-warning"
      );
    }
    nextPuzzleButton.textContent = currentLevelId !== "level6"
      ? "Next Puzzle"
      : currentRoundIndex < totalRounds - 1
        ? "Next Round"
        : currentStageIndex < levelDefinitions.level6.stages.length - 1
          ? "Next Stage"
          : "Finish Level 6";
    updateHud();
    drawPuzzleScene();
    if (isMemoryStage) {
      const showNextMemoryItem = () => {
        memoryRevealTimeoutId = setTimeout(() => {
          if (isMemorySequence && memorySequenceShapeIndex < round.targetShapeIds.length - 1) {
            memorySequenceShapeIndex += 1;
            drawPuzzleScene();
            showNextMemoryItem();
            return;
          }
          memoryRevealTimeoutId = null;
          memoryTargetVisible = false;
          memorySequenceShapeIndex = -1;
          puzzleInstruction.textContent = isMemorySequence
            ? "The sequence is hidden. Select the three shapes in the same order, then check your answer."
            : isColorRecall
              ? "The colors are hidden. Select the matching shapes for Shadows 1, 2, and 3, then check your answer."
              : isMemoryMaster
                ? "The shapes are hidden. Rebuild the four-shape mix from left to right, then check your answer."
                : "The shape is hidden. Select the shape you remember, then check your answer.";
          checkButton.disabled = false;
          drawPuzzleScene();
        }, isMemorySequence ? 1100 : isMemoryMaster ? 3600 : 2800);
      };
      showNextMemoryItem();
    }
    if (animate) {
      triggerRoundTransition();
    }
  }

  function getLevel6RoundKey(stageIndex, roundIndex) {
    return `${stageIndex}:${roundIndex}`;
  }

  function isLevel6StageUnlocked(stageIndex) {
    for (let previousStage = 0; previousStage < stageIndex; previousStage += 1) {
      for (let roundIndex = 0; roundIndex < 4; roundIndex += 1) {
        if (!level6Progress.completedRounds.includes(getLevel6RoundKey(previousStage, roundIndex))) {
          return false;
        }
      }
    }
    return true;
  }

  function refreshShadowStageSelection() {
    shadowStageButtons.forEach((button, index) => {
      const stage = levelDefinitions.level6.stages[index];
      const isUnlocked = isLevel6StageUnlocked(index);
      const isComplete = stage.rounds.every((round, roundIndex) =>
        level6Progress.completedRounds.includes(getLevel6RoundKey(index, roundIndex))
      );
      button.disabled = !isUnlocked;
      button.classList.toggle("level-unlocked", isUnlocked);
      button.classList.toggle("level-locked", !isUnlocked);
      button.querySelector(".level-name").textContent = stage.title;
      button.querySelector(".level-tag").textContent = isComplete
        ? "Replay"
        : index === level6Progress.stageIndex ? "Continue" : isUnlocked ? "Play" : "Locked";
    });
  }

  function startLevel6(stageIndex = level6Progress.stageIndex) {
    if (level6Progress.completed && stageIndex === 0) {
      level6Progress = createEmptyLevel6Progress();
      saveLevel6Progress();
    }
    if (!isLevel6StageUnlocked(stageIndex)) {
      shadowStageSelectStatus.textContent = "Complete the previous stage to unlock this challenge.";
      return;
    }
    currentLevelId = "level6";
    currentStageIndex = stageIndex;
    currentRoundIndex = stageIndex === level6Progress.stageIndex ? level6Progress.roundIndex : 0;
    currentScore = level6Progress.score;
    level6Progress.stageIndex = currentStageIndex;
    level6Progress.roundIndex = currentRoundIndex;
    saveLevel6Progress();
    puzzleRounds = levelDefinitions.level6.stages[currentStageIndex].rounds;
    totalRounds = puzzleRounds.length;
    completedRounds.clear();
    level6Progress.completedRounds.forEach((roundKey) => {
      const [stageIndex, roundIndex] = roundKey.split(":").map(Number);
      if (stageIndex === currentStageIndex) {
        completedRounds.add(roundIndex);
      }
    });
    gameScreen.classList.remove("level-two-theme", "level-three-theme", "memory-challenge-theme", "level-five-theme");
    gameScreen.classList.add("level-six-theme");
    loadCurrentRound();
    showScreen(gameScreen);
    console.log(`SHADOW CODE: Level 6 Stage ${currentStageIndex + 1} opened.`);
  }

  function advanceLevel6Stage() {
    if (currentStageIndex === levelDefinitions.level6.stages.length - 1) {
      level6Progress.completed = true;
      saveLevel6Progress();
      showLevel6CompletionScreen();
      return;
    }

    currentStageIndex += 1;
    currentRoundIndex = 0;
    puzzleRounds = levelDefinitions.level6.stages[currentStageIndex].rounds;
    totalRounds = puzzleRounds.length;
    level6Progress.stageIndex = currentStageIndex;
    level6Progress.roundIndex = currentRoundIndex;
    completedRounds.clear();
    saveLevel6Progress();
    loadCurrentRound(true);
  }

  function startLevel(levelId) {
    if (levelId === "level4") {
      if (unlockedLevels.has("level4")) {
        openMemoryStageSelect();
      }
      return;
    }
    if (levelId === "level5") {
      if (unlockedLevels.has("level5")) {
        openAdvancedStageSelect();
      }
      return;
    }
    if (levelId === "level6") {
      startLevel6(0);
      return;
    }
    if (!levelDefinitions[levelId] || (levelId === "level3" && !unlockedLevels.has(levelId))) {
      return;
    }
    currentLevelId = levelId;
    puzzleRounds = levelDefinitions[currentLevelId].rounds;
    totalRounds = puzzleRounds.length;
    currentRoundIndex = 0;
    currentScore = 0;
    completedRounds.clear();
    gameScreen.classList.toggle("level-two-theme", currentLevelId === "level2");
    gameScreen.classList.toggle("level-three-theme", currentLevelId === "level3");
    gameScreen.classList.toggle("level-six-theme", currentLevelId === "level6");
    gameScreen.classList.remove("memory-challenge-theme", "level-five-theme");
    loadCurrentRound();
    showScreen(gameScreen);
    console.log(`SHADOW CODE: Level ${currentLevelId.slice(-1)} opened.`);
  }

  function startMemoryStage(stageIndex) {
    const stage = levelFourStages[stageIndex];
    if (!unlockedLevels.has("level4") || !stage || !stage.available) {
      memoryStageSelectStatus.textContent = "This memory stage is coming soon.";
      return;
    }
    memoryStageSelectStatus.textContent = "";
    currentLevelId = "level4";
    currentStageIndex = stageIndex;
    puzzleRounds = stage.rounds;
    totalRounds = puzzleRounds.length;
    currentRoundIndex = 0;
    currentScore = 0;
    completedRounds.clear();
    gameScreen.classList.remove("level-two-theme", "level-three-theme", "level-five-theme");
    gameScreen.classList.remove("level-six-theme");
    gameScreen.classList.add("memory-challenge-theme");
    loadCurrentRound();
    showScreen(gameScreen);
    console.log(`SHADOW CODE: Level 4 Stage ${stageIndex + 1} opened.`);
  }

  function startAdvancedStage(stageIndex) {
    const stage = levelDefinitions.level5.stages[stageIndex];
    if (!unlockedLevels.has("level5") || !stage || !stage.available) {
      advancedStageSelectStatus.textContent = "This advanced stage is coming soon.";
      return;
    }
    advancedStageSelectStatus.textContent = "";
    currentLevelId = "level5";
    currentStageIndex = stageIndex;
    puzzleRounds = stage.rounds;
    totalRounds = puzzleRounds.length;
    currentRoundIndex = 0;
    currentScore = 0;
    completedRounds.clear();
    gameScreen.classList.remove("level-two-theme", "level-three-theme", "memory-challenge-theme");
    gameScreen.classList.remove("level-six-theme");
    gameScreen.classList.add("level-five-theme");
    loadCurrentRound();
    showScreen(gameScreen);
    console.log(`SHADOW CODE: Level 5 Stage ${stageIndex + 1} opened.`);
  }

  function startGame() {
    startLevel("level1");
  }

  function showCompletionScreen() {
    if (currentLevelId === "level6") {
      showLevel6CompletionScreen();
      return;
    }
    completionScore.textContent = `${currentScore} / ${totalRounds * pointsPerCorrect}`;
    completionCount.textContent = `${completedRounds.size} / ${totalRounds}`;
    const completedLevel = completedRounds.size === totalRounds;
    const isMixedLevelCompletion = ["level2", "level3", "level4", "level5", "level6"].includes(currentLevelId);
    const levelName = currentLevelId === "level2"
      ? "Shape Challenge"
      : currentLevelId === "level3"
        ? "Mixed Shapes"
        : currentLevelId === "level4"
          ? "Memory Challenge"
          : currentLevelId === "level5"
            ? "Advanced Puzzle"
            : currentLevelId === "level6"
                ? "Shadow Mastery"
          : "Star Shadow";
    completionBadge.textContent = completedLevel && isMixedLevelCompletion
        ? currentLevelId === "level4" || currentLevelId === "level5"
          ? currentLevelId === "level4" && currentStageIndex === 3
            ? "Level 4 Completed"
            : currentLevelId === "level5" && currentStageIndex === 3
              ? "Level 5 Completed"
            : `Stage ${currentStageIndex + 1} Completed`
          : `Level ${currentLevelId.slice(-1)} Completed`
        : "All Rounds Complete";
    completionTitle.textContent = completedLevel && isMixedLevelCompletion
        ? currentLevelId === "level4" || currentLevelId === "level5"
          ? currentLevelId === "level4" && currentStageIndex === 3
            ? "Level 4 Completed!"
            : currentLevelId === "level5" && currentStageIndex === 3
              ? "Level 5 Completed!"
            : `${(currentLevelId === "level4" ? levelFourStages : levelDefinitions.level5.stages)[currentStageIndex].title} Complete!`
          : `${levelName} Complete!`
        : "Congratulations!";
    completionSubtitle.textContent = completedLevel && currentLevelId === "level2"
      ? "You matched all four shapes!"
      : completedLevel && currentLevelId === "level6"
        ? "You matched all four shapes to their shadows!"
      : completedLevel && currentLevelId === "level3"
        ? `You completed all ${totalRounds} mixed-shape challenges!`
        : completedLevel && currentLevelId === "level5"
          ? currentStageIndex === 1
            ? "You completed all four missing-shape sequences!"
            : currentStageIndex === 2
              ? "You found the odd shadow in all four puzzles!"
              : currentStageIndex === 3
                ? "You completed the rotation, missing-shape, and shadow-matching final challenge!"
                : "You identified all four rotated shapes!"
        : completedLevel && currentLevelId === "level4"
          ? currentStageIndex === 1
            ? "You recalled all four shape sequences!"
            : currentStageIndex === 2
              ? "You matched all four sets of shadows to their colors!"
              : currentStageIndex === 3
                ? "You completed all four Memory Challenge stages!"
                : "You remembered all four shapes!"
        : "You completed all puzzles!";
    nextStageButton.classList.toggle("hidden", !["level4", "level5"].includes(currentLevelId) || !completedLevel);
    if (["level4", "level5"].includes(currentLevelId) && completedLevel) {
      const currentStages = currentLevelId === "level4" ? levelFourStages : levelDefinitions.level5.stages;
      nextStageButton.textContent = currentStageIndex === currentStages.length - 1
        ? "Back to Stages"
        : "Next Stage";
    }
    renderStarRating(getShadowCodeStarRating(currentScore));
    if (completedRounds.size === totalRounds) {
      unlockAchievement("puzzle-master");
    }
    if (currentScore === totalRounds * pointsPerCorrect) {
      unlockAchievement("perfect-score");
    }
    if (currentLevelId === "level2" && completedLevel) {
      unlockLevel("level3");
    }
    if (currentLevelId === "level3" && completedLevel) {
      unlockLevel("level4");
    }
    const unlockedLevel5 = currentLevelId === "level4"
      && currentStageIndex === levelFourStages.length - 1
      && completedLevel
      && unlockLevel("level5");
    if (unlockedLevel5) {
      completionSubtitle.textContent = "You completed all four Memory Challenge stages! Level 5 is now unlocked.";
    }
    playGameSound("game-complete");
    renderAchievementRewards();
    showScreen(completionScreen);
    completionScreen.classList.remove("results-enter");
    void completionScreen.offsetWidth;
    completionScreen.classList.add("results-enter");
  }

  function showLevel6CompletionScreen() {
    const totalLevel6Rounds = levelDefinitions.level6.stages.reduce(
      (total, stage) => total + stage.rounds.length,
      0
    );
    completionScore.textContent = `${currentScore} / ${totalLevel6Rounds * pointsPerCorrect}`;
    completionCount.textContent = `${level6Progress.completedRounds.length} / ${totalLevel6Rounds}`;
    completionBadge.textContent = "Level 6 Shadow Mastery Complete";
    completionTitle.textContent = "Shadow Mastery Complete!";
    completionSubtitle.textContent = "You solved all four unique shadow stages and 16 rounds!";
    nextStageButton.classList.add("hidden");
    renderStarRating(getShadowCodeStarRating(Math.round(currentScore / totalLevel6Rounds * 4)));
    unlockAchievement("puzzle-master");
    if (currentScore === totalLevel6Rounds * pointsPerCorrect) {
      unlockAchievement("perfect-score");
    }
    playGameSound("game-complete");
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
    playGameSound("puzzle-complete");
    if (currentRoundIndex + 1 >= totalRounds) {
      if (currentLevelId === "level6") {
        if (currentStageIndex < levelDefinitions.level6.stages.length - 1) {
          advanceLevel6Stage();
        } else {
          level6Progress.completed = true;
          saveLevel6Progress();
          showLevel6CompletionScreen();
        }
        return;
      }
      showCompletionScreen();
      return;
    }
    currentRoundIndex += 1;
    if (currentLevelId === "level6") {
      level6Progress.stageIndex = currentStageIndex;
      level6Progress.roundIndex = currentRoundIndex;
      saveLevel6Progress();
    }
    loadCurrentRound(true);
  }

  // Open the How to Play Screen
  function openHowToPlay() {
    showScreen(howToPlayScreen);
    console.log("SHADOW CODE: How to Play Screen opened.");
  }

  // Open the Level Selection Screen
  function openLevelSelect() {
    refreshLevelSelection();
    levelSelectStatus.textContent = "";
    showScreen(levelSelectScreen);
    console.log("SHADOW CODE: Level Selection Screen opened.");
  }

  function openMemoryStageSelect(message = "") {
    memoryStageSelectStatus.textContent = message;
    showScreen(memoryStageSelectScreen);
    console.log("SHADOW CODE: Memory Challenge stage selection opened.");
  }

  function openAdvancedStageSelect(message = "") {
    advancedStageSelectStatus.textContent = message;
    showScreen(advancedStageSelectScreen);
    console.log("SHADOW CODE: Advanced Puzzle stage selection opened.");
  }

  function openShadowStageSelect(message = "") {
    shadowStageSelectStatus.textContent = message;
    refreshShadowStageSelection();
    showScreen(shadowStageSelectScreen);
    console.log("SHADOW CODE: Shadow Mastery stage selection opened.");
  }

  function goBackFromGame() {
    if (currentLevelId === "level4") {
      openMemoryStageSelect();
      return;
    }
    if (currentLevelId === "level5") {
      openAdvancedStageSelect();
      return;
    }
    if (currentLevelId === "level6") {
      openShadowStageSelect();
      return;
    }
    goToLevelSelect();
  }

  function goBackFromCompletion() {
    if (currentLevelId === "level4") {
      openMemoryStageSelect();
      return;
    }
    if (currentLevelId === "level5") {
      openAdvancedStageSelect();
      return;
    }
    if (currentLevelId === "level6") {
      openShadowStageSelect();
      return;
    }
    goToLevelSelect();
  }

  // Restart the active round without clearing the overall score or completed rounds
  function restartGame() {
    const level6HintWasUsed = currentLevelId === "level6" && level6HintUsed;
    loadCurrentRound();
    if (level6HintWasUsed) {
      level6HintUsed = true;
      level6HintButton.disabled = true;
      level6HintButton.textContent = "Hint Used";
    }

    // Show clear visual confirmation that Restart worked
    triggerResetFlash(levelDisplay);
    triggerResetFlash(scoreDisplay);
    triggerResetFlash(canvasWrapper);

    setStatusMessage(
      `Round ${currentRoundIndex + 1} restarted. Score preserved: ${currentScore}.${level6HintWasUsed ? " Hint penalty remains for this round." : ""}`,
      level6HintWasUsed ? "status-warning" : null,
      2500
    );

    console.log(`SHADOW CODE: Round ${currentRoundIndex + 1} restarted. Score: ${currentScore}.`);
  }


  function goHome() {
    showScreen(welcomeScreen);
    console.log("SHADOW CODE: Returned to Main Menu.");
  }

  function goToLevelSelect() {
    refreshLevelSelection();
    levelSelectStatus.textContent = "";
    showScreen(levelSelectScreen);
    console.log("SHADOW CODE: Returned to Level Selection.");
  }

  generateShadowOptions();
  updateSoundToggleButtons();
  refreshLevelSelection();


  updateHud();
  drawPuzzleScene();
  showScreen(welcomeScreen);

  canvas.addEventListener("click", handleCanvasClick);
  canvas.addEventListener("mousemove", handleCanvasMouseMove);
  canvas.addEventListener("mouseleave", handleCanvasMouseLeave);
  window.addEventListener("resize", handleCanvasResize);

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
    level1Button.addEventListener("click", () => startLevel("level1"));
  }
  if (level2Button) {
    level2Button.addEventListener("click", () => startLevel("level2"));
  }
  if (level3Button) {
    level3Button.addEventListener("click", () => startLevel("level3"));
  }
  if (level4Button) {
    level4Button.addEventListener("click", () => startMemoryStage(0));
  }
  if (level5Button) {
    level5Button.addEventListener("click", () => startLevel("level5"));
  }
  if (level6Button) {
    level6Button.addEventListener("click", () => startLevel6(0));
  }
  shadowStageButtons.forEach((button, index) => {
    if (button) {
      button.addEventListener("click", () => startLevel6(index));
    }
  });
  if (shadowStagesBackButton) {
    shadowStagesBackButton.addEventListener("click", openLevelSelect);
  }
  if (memoryStage1Button) {
    memoryStage1Button.addEventListener("click", () => startMemoryStage(0));
  }
  if (memoryStage2Button) {
    memoryStage2Button.addEventListener("click", () => startMemoryStage(1));
  }
  if (memoryStage3Button) {
    memoryStage3Button.addEventListener("click", () => startMemoryStage(2));
  }
  if (memoryStage4Button) {
    memoryStage4Button.addEventListener("click", () => startMemoryStage(3));
  }
  if (memoryStagesBackButton) {
    memoryStagesBackButton.addEventListener("click", openLevelSelect);
  }
  if (advancedStage1Button) {
    advancedStage1Button.addEventListener("click", () => startAdvancedStage(0));
  }
  if (advancedStage2Button) {
    advancedStage2Button.addEventListener("click", () => startAdvancedStage(1));
  }
  if (advancedStage3Button) {
    advancedStage3Button.addEventListener("click", () => startAdvancedStage(2));
  }
  if (advancedStage4Button) {
    advancedStage4Button.addEventListener("click", () => startAdvancedStage(3));
  }
  if (advancedStagesBackButton) {
    advancedStagesBackButton.addEventListener("click", openLevelSelect);
  }
  if (checkButton) {
    checkButton.addEventListener("click", checkAnswer);
  }
  if (level6HintButton) {
    level6HintButton.addEventListener("click", showLevel6Hint);
  }
  if (nextPuzzleButton) {
    nextPuzzleButton.addEventListener("click", nextPuzzle);
  }
  if (restartButton) {
    restartButton.addEventListener("click", restartGame);
  }
  if (backButton) {
    backButton.addEventListener("click", goBackFromGame);
  }
  if (homeButton) {
    homeButton.addEventListener("click", goHome);
  }
  if (playAgainButton) {
    playAgainButton.addEventListener("click", () => {
      if (currentLevelId === "level4") {
        startMemoryStage(currentStageIndex);
      } else if (currentLevelId === "level5") {
        startAdvancedStage(currentStageIndex);
      } else {
        startLevel(currentLevelId);
      }
    });
  }
  if (nextStageButton) {
    nextStageButton.addEventListener("click", () => {
      const nextStageIndex = currentStageIndex + 1;
      const currentStages = currentLevelId === "level4" ? levelFourStages : levelDefinitions.level5.stages;
      const stageSelect = currentLevelId === "level4" ? openMemoryStageSelect : openAdvancedStageSelect;
      const startStage = currentLevelId === "level4" ? startMemoryStage : startAdvancedStage;
      if (currentStages[nextStageIndex] && currentStages[nextStageIndex].available) {
        startStage(nextStageIndex);
      } else if (currentStageIndex === currentStages.length - 1) {
        stageSelect(currentLevelId === "level4"
          ? "All four Memory Challenge stages are complete."
          : "All available Advanced Puzzle stages are complete.");
      } else {
        stageSelect(`Stage ${nextStageIndex + 1} is coming soon.`);
      }
    });
  }
  if (completionRestartButton) {
    completionRestartButton.addEventListener("click", () => {
      if (currentLevelId === "level4") {
        startMemoryStage(currentStageIndex);
      } else if (currentLevelId === "level5") {
        startAdvancedStage(currentStageIndex);
      } else {
        startLevel(currentLevelId);
      }
    });
  }
  if (completionBackButton) {
    completionBackButton.addEventListener("click", goBackFromCompletion);
  }
  if (completionHomeButton) {
    completionHomeButton.addEventListener("click", goHome);
  }
  soundToggleButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setSoundEnabled(!soundEnabled);
    });
  });

  document.addEventListener("click", (event) => {
    const clickedButton = event.target instanceof Element
      ? event.target.closest("button")
      : null;
    if (clickedButton && !clickedButton.classList.contains("sound-toggle")) {
      playGameSound("button");
    }
  });

  console.log("SHADOW CODE: Reusable puzzle objects and game systems loaded successfully.");
});
