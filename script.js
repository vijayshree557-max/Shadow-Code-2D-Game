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
  const puzzleInstruction = document.getElementById("puzzle-instruction");

  const checkButton = document.getElementById("check-button");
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
      : currentLevelId === "level4" || currentLevelId === "level5"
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
        : `Level ${levelNumber} • Puzzle ${currentRoundIndex + 1} / ${totalRounds}`;
    scoreDisplay.textContent = `Score: ${currentScore}`;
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
    }
  };
  let puzzleRounds = levelDefinitions.level1.rounds;
  let totalRounds = puzzleRounds.length;
  const unlockedLevels = loadUnlockedLevels();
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

  function loadUnlockedLevels() {
    try {
      const savedLevels = JSON.parse(localStorage.getItem(unlockedLevelsStorageKey) || '["level1","level2"]');
      const validLevels = Array.isArray(savedLevels)
        ? savedLevels.filter((levelId) => ["level1", "level2", "level3", "level4", "level5"].includes(levelId))
        : [];
      return new Set(["level1", "level2", "level4", "level5", ...validLevels]);
    } catch (error) {
      console.warn("SHADOW CODE: Could not load unlocked levels.", error);
      return new Set(["level1", "level2", "level4", "level5"]);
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

    if (currentLevelId === "level5" && (currentStageIndex === 2 || currentStageIndex === 3)) {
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
        : "MATCH THE SHADOW";
    ctx.fillText(prompt, canvas.width / 2, 247);
    ctx.restore();

    // Bottom section: four separate clickable shadow options
    if (currentLevelId !== "level4" || !memoryTargetVisible) {
      shadowOptions.forEach((option, index) => {
        const sequenceOrder = currentLevelId === "level4" && currentStageIndex >= 1
          ? memorySequenceSelection.indexOf(index)
          : -1;
        const displayedOption = sequenceOrder >= 0
          ? {
            ...option,
            label: currentStageIndex >= 2
              ? `Shadow ${sequenceOrder + 1}: ${option.label}`
              : `${sequenceOrder + 1}. ${option.label}`
          }
          : option;
        drawShadowOptionCard(
          displayedOption,
          currentLevelId === "level4" && currentStageIndex >= 1
            ? sequenceOrder >= 0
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
    if (currentLevelId === "level4" && memoryTargetVisible) {
      return;
    }
    const point = getCanvasCoordinates(event);
    const clickedIndex = findOptionAtPoint(point.x, point.y);

    if (clickedIndex !== null) {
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
    const isMissingShapeSequence = currentLevelId === "level5" && currentStageIndex === 1;
    const isOddShadowOut = currentLevelId === "level5" && currentStageIndex === 2;
    const isFinalChallenge = currentLevelId === "level5" && currentStageIndex === 3;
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
    if (!isOrderedMemoryMatch && selectedOptionIndex === null) {
      setStatusMessage(
        isMissingShapeSequence
          ? "Please select a shape first."
          : isOddShadowOut ? "Please select the shadow that looks different." : "Please select a shadow first.",
        "status-warning"
      );
      console.log(`SHADOW CODE: Check Answer clicked with no ${isMissingShapeSequence ? "shape" : "shadow"} selected.`);
      return;
    }

    const isCorrect = isOrderedMemoryMatch
      ? memorySequenceSelection.every((optionIndex, index) => shadowOptions[optionIndex].id === expectedSequence[index])
      : shadowOptions[selectedOptionIndex].id === targetShapeId;
    if (isCorrect) {
      if (!puzzleSolved) {
        puzzleSolved = true;
        playGameSound("correct");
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
      setStatusMessage(
        isMissingShapeSequence
          ? "Correct! You found the missing shape in the sequence."
          : isOddShadowOut
            ? "Correct! You found the odd shadow out."
            : isFinalChallenge
              ? "Correct! The missing shape and rotated shadow match."
          : isColorRecall
          ? "Correct matches! You remembered every color."
          : isMemoryMaster
            ? "Perfect mix! You matched all four shapes."
            : isMemorySequence ? "Correct sequence! Great memory!" : "Correct! Great job!",
        "status-success"
      );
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
    selectedOptionIndex = null;
    hoveredOptionIndex = null;
    generateShadowOptions();
    drawPuzzleScene();
  }

  function loadCurrentRound(animate = false) {
    if (memoryRevealTimeoutId !== null) {
      clearTimeout(memoryRevealTimeoutId);
      memoryRevealTimeoutId = null;
    }
    const round = puzzleRounds[currentRoundIndex];
    targetShapeId = currentLevelId === "level3" || currentLevelId === "level5"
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
    puzzleInstruction.textContent = currentLevelId === "level3"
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
    puzzleInstruction.classList.toggle("hidden", currentLevelId !== "level3" && currentLevelId !== "level5" && !isMemoryStage);
    puzzleSolved = completedRounds.has(currentRoundIndex);
    selectedOptionIndex = null;
    hoveredOptionIndex = null;
    checkButton.disabled = isMemoryStage;
    nextPuzzleButton.classList.toggle("hidden", !puzzleSolved);
    clearStatusMessage();
    generateShadowOptions();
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
    if (!levelDefinitions[levelId] || (levelId === "level3" && !unlockedLevels.has("level3"))) {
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
    gameScreen.classList.add("level-five-theme");
    loadCurrentRound();
    showScreen(gameScreen);
    console.log(`SHADOW CODE: Level 5 Stage ${stageIndex + 1} opened.`);
  }

  function startGame() {
    startLevel("level1");
  }

  function showCompletionScreen() {
    completionScore.textContent = `${currentScore} / ${totalRounds * pointsPerCorrect}`;
    completionCount.textContent = `${completedRounds.size} / ${totalRounds}`;
    const completedLevel = completedRounds.size === totalRounds;
    const isMixedLevelCompletion = ["level2", "level3", "level4", "level5"].includes(currentLevelId);
    const levelName = currentLevelId === "level2"
      ? "Shape Challenge"
      : currentLevelId === "level3"
        ? "Mixed Shapes"
        : currentLevelId === "level4"
          ? "Memory Challenge"
          : currentLevelId === "level5"
            ? "Advanced Puzzle"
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

  function nextPuzzle() {
    if (!puzzleSolved) {
      return;
    }
    playGameSound("puzzle-complete");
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

  function goBackFromGame() {
    if (currentLevelId === "level4") {
      openMemoryStageSelect();
      return;
    }
    if (currentLevelId === "level5") {
      openAdvancedStageSelect();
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
    goToLevelSelect();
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
