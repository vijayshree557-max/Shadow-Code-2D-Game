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
    },
    {
      level: 8,
      screen: document.getElementById("light-detective-stage-select-screen"),
      backButton: document.getElementById("light-detective-stages-back-button"),
      stageButtonPrefix: "light-detective-stage-"
    },
    {
      level: 9,
      screen: document.getElementById("shadow-combination-stage-select-screen"),
      backButton: document.getElementById("shadow-combination-stages-back-button"),
      stageButtonPrefix: "shadow-combination-stage-"
    },
    {
      level: 10,
      screen: document.getElementById("hidden-silhouette-stage-select-screen"),
      backButton: document.getElementById("hidden-silhouette-stages-back-button"),
      stageButtonPrefix: "hidden-silhouette-stage-"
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
  const puzzleInstruction = document.getElementById("puzzle-instruction");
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
  function shuffleItems(items) {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
    }
    return shuffled;
  }

  function generateShadowOptions() {
    const cardWidth = 168;
    const sidePadding = 40;
    const startX = sidePadding;

    if (currentLevel === 8) {
      const stage = lightSourceStages[currentStage - 1];
      const round = stage.rounds[currentRoundIndex];
      const candidateIds = [
        round.directionId,
        ...shuffleItems(stage.directions.filter((directionId) => directionId !== round.directionId)).slice(0, 3)
      ];
      const directions = shuffleItems(candidateIds)
        .map((directionId) => lightDirections.find((direction) => direction.id === directionId));
      const decoyLengths = shuffleItems([18, 26, 34, 42, 50, 58, 66])
        .filter((length) => Math.abs(length - round.length) >= 10);

      shadowOptions = directions.map((direction, index) => {
        const isCorrectDirection = direction.id === round.directionId;
        const shadowLength = currentStage === 1 || isCorrectDirection
          ? round.length
          : decoyLengths[index % decoyLengths.length];
        return {
          id: direction.id,
          directionId: direction.id,
          directionX: direction.x,
          directionY: direction.y,
          shadowLength,
          label: direction.label,
          x: startX + index * (cardWidth + (canvas.width - sidePadding * 2 - cardWidth * 4) / 3),
          y: 268,
          width: cardWidth,
          height: 192
        };
      });
      return;
    }

    if (currentLevel === 9) {
      const round = getCurrentCombinationRound();
      if (round) {
        const correctIds = round.parts.map((part) => part.objectId);
        const correctKey = getCombinationKey(correctIds);
        const allCombos = buildShapeCombinations(correctIds.length);
        const wrongCombos = shuffleItems(
          allCombos.filter((comboIds) => getCombinationKey(comboIds) !== correctKey)
        ).slice(0, 3);
        const optionCombos = shuffleItems([correctIds, ...wrongCombos]);
        const gap = (canvas.width - sidePadding * 2 - cardWidth * 4) / 3;

        shadowOptions = optionCombos.map((comboIds, index) => {
          const comboKey = getCombinationKey(comboIds);
          const labels = comboIds.map((id) => {
            const obj = getPuzzleObjectById(id);
            return obj ? obj.label : id;
          });
          return {
            id: comboKey,
            comboKey,
            objectIds: comboIds,
            label: labels.join(" + "),
            x: startX + index * (cardWidth + gap),
            y: 268,
            width: cardWidth,
            height: 192
          };
        });
        return;
      }
    }

    if (currentLevel === 3) {
      const round = levelThreeRounds[currentRoundIndex];
      if (round) {
        const shuffledOptions = shuffleItems(
          round.options.map((option) => ({ ...option, shapeIds: [...option.shapeIds] }))
        );
        const gap = (canvas.width - sidePadding * 2 - cardWidth * 4) / 3;
        shadowOptions = shuffledOptions.map((option, i) => ({
          id: option.id,
          shapeIds: option.shapeIds,
          label: `OPTION ${i + 1}`,
          x: startX + i * (cardWidth + gap),
          y: 268,
          width: cardWidth,
          height: 192
        }));
        return;
      }
    }

    const shuffledObjects = shuffleItems(puzzleObjects);
    const optionCount = shuffledObjects.length;
    const gap = optionCount > 1
      ? (canvas.width - sidePadding * 2 - cardWidth * optionCount) / (optionCount - 1)
      : 0;
    shadowOptions = shuffledObjects.map((obj, i) => ({
      id: obj.id,
      label: currentLevel === 10 ? obj.label : `OPTION ${i + 1}`,
      x: startX + i * (cardWidth + gap),
      y: 268,
      width: cardWidth,
      height: 192
    }));
  }

  // Update the Level and Score displays in the game header
  function updateHud() {
    let levelStageLabel = "";
    if (currentLevel === 3) {
      levelStageLabel = "Level 3 · ";
    } else if (currentLevel !== 1) {
      levelStageLabel = `Level ${currentLevel} · Stage ${currentStage} · `;
    }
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
  const lightDirections = [
    { id: "top", label: "TOP", x: 0, y: -1 },
    { id: "top-right", label: "TOP RIGHT", x: Math.SQRT1_2, y: -Math.SQRT1_2 },
    { id: "right", label: "RIGHT", x: 1, y: 0 },
    { id: "bottom-right", label: "BOTTOM RIGHT", x: Math.SQRT1_2, y: Math.SQRT1_2 },
    { id: "bottom", label: "BOTTOM", x: 0, y: 1 },
    { id: "bottom-left", label: "BOTTOM LEFT", x: -Math.SQRT1_2, y: Math.SQRT1_2 },
    { id: "left", label: "LEFT", x: -1, y: 0 },
    { id: "top-left", label: "TOP LEFT", x: -Math.SQRT1_2, y: -Math.SQRT1_2 }
  ];
  const lightSourceStages = [
    {
      name: "Direction Finder",
      directions: ["top", "right", "bottom", "left"],
      rounds: [
        { objectId: "star", directionId: "top", length: 28 },
        { objectId: "circle", directionId: "right", length: 34 },
        { objectId: "square", directionId: "bottom", length: 30 },
        { objectId: "triangle", directionId: "left", length: 36 }
      ]
    },
    {
      name: "Long Shadow Case",
      directions: ["top", "right", "bottom", "left"],
      rounds: [
        { objectId: "circle", directionId: "bottom", length: 58 },
        { objectId: "triangle", directionId: "top", length: 64 },
        { objectId: "star", directionId: "left", length: 56 },
        { objectId: "square", directionId: "right", length: 62 }
      ]
    },
    {
      name: "Angle Analysis",
      directions: ["top-right", "bottom-right", "bottom-left", "top-left"],
      rounds: [
        { objectId: "square", directionId: "top-left", length: 42 },
        { objectId: "star", directionId: "bottom-right", length: 48 },
        { objectId: "triangle", directionId: "top-right", length: 44 },
        { objectId: "circle", directionId: "bottom-left", length: 50 }
      ]
    },
    {
      name: "Detective Finale",
      directions: lightDirections.map((direction) => direction.id),
      rounds: [
        { objectId: "triangle", directionId: "top-right", length: 60 },
        { objectId: "square", directionId: "bottom", length: 24 },
        { objectId: "circle", directionId: "top-left", length: 54 },
        { objectId: "star", directionId: "right", length: 32 }
      ]
    }
  ];
  const shadowCombinationStages = [
    {
      name: "Twin Shadows",
      rounds: [
        {
          parts: [
            { objectId: "star", dx: -25, dy: 0, size: 36 },
            { objectId: "circle", dx: 25, dy: 0, size: 34 }
          ]
        },
        {
          parts: [
            { objectId: "square", dx: -25, dy: 4, size: 34 },
            { objectId: "triangle", dx: 25, dy: -4, size: 36 }
          ]
        },
        {
          parts: [
            { objectId: "circle", dx: -25, dy: 2, size: 34 },
            { objectId: "triangle", dx: 25, dy: -2, size: 36 }
          ]
        },
        {
          parts: [
            { objectId: "star", dx: -25, dy: 0, size: 36 },
            { objectId: "square", dx: 25, dy: 0, size: 34 }
          ]
        }
      ]
    },
    {
      name: "Offset Merge",
      rounds: [
        {
          parts: [
            { objectId: "triangle", dx: -20, dy: -16, size: 35 },
            { objectId: "star", dx: 20, dy: 16, size: 35 }
          ]
        },
        {
          parts: [
            { objectId: "circle", dx: 0, dy: -21, size: 33 },
            { objectId: "square", dx: 0, dy: 21, size: 33 }
          ]
        },
        {
          parts: [
            { objectId: "square", dx: 20, dy: -14, size: 33 },
            { objectId: "star", dx: -20, dy: 16, size: 35 }
          ]
        },
        {
          parts: [
            { objectId: "triangle", dx: 0, dy: -22, size: 34 },
            { objectId: "circle", dx: 0, dy: 20, size: 33 }
          ]
        }
      ]
    },
    {
      name: "Triple Stack",
      rounds: [
        {
          parts: [
            { objectId: "star", dx: 0, dy: -23, size: 32 },
            { objectId: "circle", dx: -26, dy: 16, size: 30 },
            { objectId: "square", dx: 26, dy: 16, size: 30 }
          ]
        },
        {
          parts: [
            { objectId: "triangle", dx: 0, dy: -24, size: 32 },
            { objectId: "circle", dx: -26, dy: 16, size: 30 },
            { objectId: "square", dx: 26, dy: 16, size: 30 }
          ]
        },
        {
          parts: [
            { objectId: "star", dx: -26, dy: -12, size: 31 },
            { objectId: "square", dx: 26, dy: -12, size: 30 },
            { objectId: "triangle", dx: 0, dy: 22, size: 32 }
          ]
        },
        {
          parts: [
            { objectId: "circle", dx: -26, dy: -12, size: 30 },
            { objectId: "star", dx: 26, dy: -12, size: 31 },
            { objectId: "triangle", dx: 0, dy: 22, size: 32 }
          ]
        }
      ]
    },
    {
      name: "Combination Master",
      rounds: [
        {
          parts: [
            { objectId: "square", dx: -28, dy: -10, size: 30 },
            { objectId: "star", dx: 24, dy: -14, size: 33 },
            { objectId: "circle", dx: 0, dy: 22, size: 30 }
          ]
        },
        {
          parts: [
            { objectId: "triangle", dx: -28, dy: 12, size: 32 },
            { objectId: "circle", dx: 0, dy: -22, size: 30 },
            { objectId: "star", dx: 28, dy: 14, size: 31 }
          ]
        },
        {
          parts: [
            { objectId: "triangle", dx: 0, dy: -22, size: 33 },
            { objectId: "square", dx: -28, dy: 14, size: 30 },
            { objectId: "circle", dx: 28, dy: 14, size: 30 }
          ]
        },
        {
          parts: [
            { objectId: "star", dx: -28, dy: 14, size: 32 },
            { objectId: "triangle", dx: 26, dy: -16, size: 31 },
            { objectId: "square", dx: 18, dy: 18, size: 29 }
          ]
        }
      ]
    }
  ];
  const hiddenSilhouetteStages = [
    {
      name: "Hidden Silhouette",
      rounds: [
        { objectId: "triangle", maskStyle: "horizontal-band", rotation: 0 },
        { objectId: "star", maskStyle: "center-veil", rotation: 0 },
        { objectId: "circle", maskStyle: "top-bottom-veil", rotation: 0 },
        { objectId: "square", maskStyle: "center-curtain", rotation: 0 }
      ]
    },
    {
      name: "Shadow Rotation",
      rounds: [
        { objectId: "square", maskStyle: "none", rotation: Math.PI / 4 },
        { objectId: "triangle", maskStyle: "none", rotation: Math.PI },
        { objectId: "star", maskStyle: "none", rotation: Math.PI / 5 },
        { objectId: "circle", maskStyle: "none", rotation: Math.PI / 3 }
      ]
    },
    {
      name: "Shadow Mystery",
      rounds: [
        { objectId: "star", maskStyle: "diagonal-split", rotation: 0 },
        { objectId: "square", maskStyle: "eclipse-edge", rotation: 0 },
        { objectId: "triangle", maskStyle: "twin-slit", rotation: 0 },
        { objectId: "circle", maskStyle: "cross-mist", rotation: 0 }
      ]
    },
    {
      name: "Ultimate Shadow Master",
      rounds: [
        { objectId: "triangle", maskStyle: "center-veil", rotation: Math.PI / 2, hasGhostEcho: true },
        { objectId: "square", maskStyle: "horizontal-band", rotation: Math.PI / 4, hasGhostEcho: true },
        { objectId: "circle", maskStyle: "diagonal-split", rotation: Math.PI / 6, hasGhostEcho: true },
        { objectId: "star", maskStyle: "top-bottom-veil", rotation: Math.PI / 5, hasGhostEcho: true }
      ]
    }
  ];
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

  // Extra shape definitions used by Level 3 mixed-shape rounds (keeps puzzleObjects unchanged for other levels)
  const levelThreeExtraObjects = [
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

  // Level 3 mixed-shape rounds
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

  // Look up a puzzle object definition by its id
  function getPuzzleObjectById(objectId) {
    return (
      puzzleObjects.find((item) => item.id === objectId) ||
      levelThreeExtraObjects.find((item) => item.id === objectId) ||
      null
    );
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

  function drawDirectionalShadow(objectId, centerX, centerY, directionX, directionY, length, size) {
    const shadowCenterX = centerX - directionX * length;
    const shadowCenterY = centerY - directionY * length;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.38)";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 3;
    traceShapeById(objectId, shadowCenterX, shadowCenterY, size);
    ctx.fillStyle = "rgba(5, 4, 17, 0.88)";
    ctx.fill();
    ctx.restore();
  }

  function getCurrentLightRound() {
    const stage = lightSourceStages[currentStage - 1];
    return stage ? stage.rounds[currentRoundIndex] : null;
  }

  function getCombinationKey(objectIds) {
    return [...objectIds].sort().join("+");
  }

  function buildShapeCombinations(comboSize) {
    const shapeIds = puzzleObjects.map((obj) => obj.id);
    const combos = [];

    function pick(startIndex, currentCombo) {
      if (currentCombo.length === comboSize) {
        combos.push([...currentCombo]);
        return;
      }
      for (let i = startIndex; i < shapeIds.length; i += 1) {
        currentCombo.push(shapeIds[i]);
        pick(i + 1, currentCombo);
        currentCombo.pop();
      }
    }

    pick(0, []);
    return combos;
  }

  function getCurrentCombinationRound() {
    const stage = shadowCombinationStages[currentStage - 1];
    if (!stage) {
      return null;
    }
    const round = stage.rounds[currentRoundIndex];
    if (!round) {
      return null;
    }
    return {
      ...round,
      comboKey: getCombinationKey(round.parts.map((part) => part.objectId))
    };
  }

  function drawCombinedShadow(parts, centerX, centerY) {
    // Pass 1: subtle purple outer glow & rim around the merged silhouette
    ctx.save();
    ctx.shadowColor = "rgba(167, 139, 250, 0.55)";
    ctx.shadowBlur = 14;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(192, 132, 252, 0.45)";
    parts.forEach((part) => {
      traceShapeById(part.objectId, centerX + part.dx, centerY + part.dy, part.size);
      ctx.stroke();
    });
    ctx.restore();

    // Pass 2: solid dark fill across all parts so they merge into one combined shadow
    ctx.save();
    ctx.fillStyle = "#060411";
    parts.forEach((part) => {
      traceShapeById(part.objectId, centerX + part.dx, centerY + part.dy, part.size);
      ctx.fill();
    });
    ctx.restore();
  }

  function getCurrentHiddenSilhouetteRound() {
    const stage = hiddenSilhouetteStages[currentStage - 1];
    return stage ? stage.rounds[currentRoundIndex] : null;
  }

  function drawHiddenSilhouette(
    objectId,
    centerX,
    centerY,
    size,
    maskStyle,
    rotation = 0,
    hasGhostEcho = false
  ) {
    ctx.save();

    // Soft spotlight behind the hidden silhouette
    const spotlight = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, 78);
    spotlight.addColorStop(0, "rgba(167, 139, 250, 0.3)");
    spotlight.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = spotlight;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 78, 0, Math.PI * 2);
    ctx.fill();

    // Subtle dashed rotation arc indicator when a shadow is rotated
    if (rotation !== 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(192, 132, 252, 0.48)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, size + 13, -Math.PI * 0.78, -Math.PI * 0.12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Optional ghost echo shadow behind the rotated silhouette (Stage 4)
    if (hasGhostEcho) {
      ctx.save();
      ctx.translate(centerX + 9, centerY + 7);
      ctx.rotate(rotation);
      ctx.translate(-(centerX + 9), -(centerY + 7));
      traceShapeById(objectId, centerX + 9, centerY + 7, size);
      ctx.fillStyle = "rgba(15, 10, 38, 0.45)";
      ctx.fill();
      ctx.restore();
    }

    // Draw the dark silhouette (rotated if needed) with a crisp subtle violet rim
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);
    ctx.translate(-centerX, -centerY);
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 12;
    traceShapeById(objectId, centerX, centerY, size);
    ctx.fillStyle = "#060411";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(192, 132, 252, 0.48)";
    ctx.stroke();
    ctx.restore();

    // Overlay sleek shadow curtains so part of the silhouette is hidden
    ctx.fillStyle = "rgba(22, 16, 56, 0.94)";
    ctx.strokeStyle = "rgba(139, 92, 246, 0.5)";
    ctx.lineWidth = 1.5;

    if (maskStyle === "none") {
      ctx.restore();
      return;
    }

    if (maskStyle === "horizontal-band") {
      traceRoundedRect(centerX - 88, centerY - 17, 176, 34, 8);
      ctx.fill();
      ctx.stroke();
    } else if (maskStyle === "center-veil") {
      ctx.beginPath();
      ctx.arc(centerX, centerY, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (maskStyle === "top-bottom-veil") {
      traceRoundedRect(centerX - 82, centerY - 62, 164, 34, 8);
      ctx.fill();
      ctx.stroke();
      traceRoundedRect(centerX - 82, centerY + 28, 164, 34, 8);
      ctx.fill();
      ctx.stroke();
    } else if (maskStyle === "diagonal-split") {
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(-Math.PI / 4);
      traceRoundedRect(-74, -15, 148, 30, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (maskStyle === "eclipse-edge") {
      ctx.beginPath();
      ctx.arc(centerX + 20, centerY + 12, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (maskStyle === "twin-slit") {
      traceRoundedRect(centerX - 58, centerY - 58, 30, 116, 8);
      ctx.fill();
      ctx.stroke();
      traceRoundedRect(centerX + 28, centerY - 58, 30, 116, 8);
      ctx.fill();
      ctx.stroke();
    } else if (maskStyle === "cross-mist") {
      traceRoundedRect(centerX - 66, centerY - 11, 132, 22, 6);
      ctx.fill();
      ctx.stroke();
      traceRoundedRect(centerX - 11, centerY - 60, 22, 120, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      // "center-curtain"
      traceRoundedRect(centerX - 24, centerY - 64, 48, 128, 8);
      ctx.fill();
      ctx.stroke();
    }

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

  function drawShadowShape(shapeId, centerX, centerY, size, isSelected) {
    ctx.save();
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

  function drawShapeComposition(shapeIds, centerX, centerY, maxSpan, baseSize, isSelected) {
    getShapeCompositionLayout(shapeIds, centerX, centerY, maxSpan, baseSize)
      .forEach(({ shapeId, x, size }) => {
        drawShadowShape(shapeId, x, centerY, size, isSelected);
      });
  }

  // Draw only the current round's target prominently above the shadow choices.
  function drawCurrentTarget() {
    const targetObject = getPuzzleObjectById(targetShapeId);
    if (!targetObject && currentLevel !== 3 && currentLevel !== 9 && currentLevel !== 10) {
      return;
    }

    ctx.save();
    traceRoundedRect(250, 28, 300, 194, 18);
    ctx.fillStyle = "rgba(30, 27, 75, 0.76)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(167, 139, 250, 0.55)";
    ctx.stroke();

    if (currentLevel === 3) {
      const mixedRound = levelThreeRounds[currentRoundIndex];
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#c4b5fd";
      ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText("CURRENT TARGET", canvas.width / 2, 52);

      if (mixedRound) {
        getShapeCompositionLayout(mixedRound.targetShapeIds, canvas.width / 2, 120, 154, 58)
          .forEach(({ shapeId, x, size }) => {
            const obj = getPuzzleObjectById(shapeId);
            if (obj) {
              drawPuzzleObject(obj, x, 120, size);
            }
          });
        ctx.fillStyle = "#f8fafc";
        ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
        const targetLabel = mixedRound.targetShapeIds
          .map((shapeId) => {
            const obj = getPuzzleObjectById(shapeId);
            return obj ? obj.label : shapeId;
          })
          .join(" + ");
        ctx.fillText(targetLabel, canvas.width / 2, 194, 272);
      }
      ctx.restore();
      return;
    }

    if (currentLevel === 10) {
      const round = getCurrentHiddenSilhouetteRound();
      const centerX = canvas.width / 2;
      const level10Titles = [
        "HIDDEN SILHOUETTE",
        "ROTATED SHADOW",
        "SHADOW MYSTERY",
        "ULTIMATE SHADOW"
      ];
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#c4b5fd";
      ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(level10Titles[currentStage - 1] || "HIDDEN SILHOUETTE", centerX, 52);

      if (round) {
        drawHiddenSilhouette(
          round.objectId,
          centerX,
          138,
          52,
          round.maskStyle,
          round.rotation || 0,
          Boolean(round.hasGhostEcho)
        );
      }
      ctx.restore();
      return;
    }

    if (currentLevel === 9) {
      const round = getCurrentCombinationRound();
      const centerX = canvas.width / 2;
      const centerY = 134;

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#c4b5fd";
      ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText("COMBINED SHADOW", centerX, 52);

      // Soft backlight behind the merged shadow so edges stay crisp
      const spotlight = ctx.createRadialGradient(centerX, centerY, 12, centerX, centerY, 82);
      spotlight.addColorStop(0, "rgba(167, 139, 250, 0.28)");
      spotlight.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = spotlight;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 82, 0, Math.PI * 2);
      ctx.fill();

      if (round) {
        drawCombinedShadow(round.parts, centerX, centerY);
      }
      ctx.restore();
      return;
    }

    if (currentLevel === 8) {
      const round = getCurrentLightRound();
      const lightDirection = lightDirections.find((direction) => direction.id === round.directionId);
      const centerX = canvas.width / 2;
      const centerY = 120;
      drawDirectionalShadow(
        targetObject.id,
        centerX,
        centerY,
        lightDirection.x,
        lightDirection.y,
        round.length,
        34
      );
      drawPuzzleObject(targetObject, centerX, centerY, 42);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f8fafc";
      ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(targetObject.label, centerX, 194);
      ctx.restore();
      return;
    }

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

    // Dark shadow silhouette (or Level 3 mixed-shape composition, Level 8 light preview, Level 9 combos, Level 10 objects)
    if (currentLevel === 3 && Array.isArray(option.shapeIds)) {
      drawShapeComposition(
        option.shapeIds,
        centerX,
        shapeCenterY,
        option.width - 44,
        54,
        isSelected
      );
    } else if (currentLevel === 10) {
      const optionObject = getPuzzleObjectById(option.id);
      if (optionObject) {
        drawPuzzleObject(optionObject, centerX, shapeCenterY, 44);
      }
    } else if (currentLevel === 9 && Array.isArray(option.objectIds)) {
      if (option.objectIds.length === 2) {
        const leftObj = getPuzzleObjectById(option.objectIds[0]);
        const rightObj = getPuzzleObjectById(option.objectIds[1]);
        if (leftObj) {
          drawPuzzleObject(leftObj, centerX - 36, shapeCenterY, 24);
        }
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#c4b5fd";
        ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("+", centerX, shapeCenterY);
        ctx.restore();
        if (rightObj) {
          drawPuzzleObject(rightObj, centerX + 36, shapeCenterY, 24);
        }
      } else {
        const triPositions = [
          { x: centerX, y: shapeCenterY - 26 },
          { x: centerX - 33, y: shapeCenterY + 22 },
          { x: centerX + 33, y: shapeCenterY + 22 }
        ];
        option.objectIds.forEach((objectId, idx) => {
          const obj = getPuzzleObjectById(objectId);
          const pos = triPositions[idx];
          if (obj && pos) {
            drawPuzzleObject(obj, pos.x, pos.y, 20);
          }
        });
      }
    } else if (currentLevel === 8) {
      const previewLength = Math.min((option.shadowLength || 32) * 0.36, 22);
      const lightOrbX = centerX + option.directionX * 38;
      const lightOrbY = shapeCenterY + option.directionY * 38;

      drawDirectionalShadow(
        targetShapeId,
        centerX,
        shapeCenterY,
        option.directionX,
        option.directionY,
        previewLength,
        18
      );

      // Small reference object in the center
      const targetObject = getPuzzleObjectById(targetShapeId);
      if (targetObject) {
        drawPuzzleObject(targetObject, centerX, shapeCenterY, 17);
      }

      // Glowing light source indicator showing the option's direction
      ctx.save();
      ctx.shadowColor = "rgba(253, 224, 71, 0.9)";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(lightOrbX, lightOrbY, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = "#fde047";
      ctx.fill();
      ctx.restore();
    } else {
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
    }

    // Option label at the bottom of the card
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isSelected ? "#f3e8ff" : "#cbd5e1";
    ctx.font = currentLevel === 9
      ? 'bold 13px "Segoe UI", system-ui, sans-serif'
      : 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(option.label, centerX, option.y + option.height - 22, option.width - 16);

    ctx.restore();
  }

  // Draw the current target and all four registered shadow options.
  function drawPuzzleScene() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dark purple gradient background
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    if (currentLevel === 3) {
      gradient.addColorStop(0, "#231044");
      gradient.addColorStop(0.55, "#3b176f");
      gradient.addColorStop(1, "#161b4c");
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
    const stagePrompts = ["MOVING LIGHT", "COMPLEX SHADOWS", "SHADOW ROTATION", "EXPERT SHADOW MASTER"];
    let prompt = "MATCH THE SHADOW";
    if (currentLevel === 3) {
      prompt = "MIXED SHAPES • MATCH THE ARRANGEMENT";
    } else if (currentLevel === 7) {
      prompt = stagePrompts[currentStage - 1];
    } else if (currentLevel === 9) {
      prompt = "WHICH OBJECTS MAKE THIS SHADOW?";
    } else if (currentLevel === 10) {
      const level10Prompts = [
        "WHICH OBJECT IS HIDING?",
        "WHICH ROTATED OBJECT MATCHES?",
        "SOLVE THE SHADOW MYSTERY",
        "IDENTIFY THE MASTER SHADOW"
      ];
      prompt = level10Prompts[currentStage - 1] || "WHICH OBJECT IS HIDING?";
    }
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
      drawPuzzleScene();
      console.log(`SHADOW CODE: Selected ${shadowOptions[clickedIndex].label}.`);

      if (currentLevel === 8) {
        evaluateAnswer();
      } else {
        clearStatusMessage();
      }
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

  // Shared answer evaluation for both immediate Level 8 selection and Check Answer
  function evaluateAnswer() {
    const selectedOption = shadowOptions[selectedOptionIndex];
    if (!selectedOption) {
      return;
    }

    const isLevel8 = currentLevel === 8;
    const isLevel9 = currentLevel === 9;
    const currentLightRound = isLevel8 ? getCurrentLightRound() : null;
    const currentCombinationRound = isLevel9 ? getCurrentCombinationRound() : null;
    let isCorrect = selectedOption.id === targetShapeId;
    if (isLevel8) {
      isCorrect = Boolean(currentLightRound && selectedOption.directionId === currentLightRound.directionId);
    } else if (isLevel9) {
      isCorrect = Boolean(
        currentCombinationRound && selectedOption.comboKey === currentCombinationRound.comboKey
      );
    }

    if (isCorrect) {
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
      setStatusMessage(isLevel8 ? "Correct!" : "Correct! Great job!", "status-success");
      console.log(`SHADOW CODE: Correct shadow selected. Score: ${currentScore}`);
    } else {
      setStatusMessage(
        isLevel8 ? "Wrong! Try Again" : "Wrong answer! Try again!",
        "status-error"
      );
      console.log(`SHADOW CODE: Wrong shadow selected. Score: ${currentScore}`);
    }
  }

  // Validate the selected shadow against the current round target.
  function checkAnswer() {
    if (selectedOptionIndex === null) {
      setStatusMessage("Please select a shadow first.", "status-warning");
      console.log("SHADOW CODE: Check Answer clicked with no selection.");
      return;
    }

    evaluateAnswer();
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
    stageSelectionGroups.find((group) => group.level === 8).screen,
    stageSelectionGroups.find((group) => group.level === 9).screen,
    stageSelectionGroups.find((group) => group.level === 10).screen,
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
    const mixedRound = currentLevel === 3 ? levelThreeRounds[currentRoundIndex] : null;
    const lightRound = currentLevel === 8 ? getCurrentLightRound() : null;
    const combinationRound = currentLevel === 9 ? getCurrentCombinationRound() : null;
    const hiddenRound = currentLevel === 10 ? getCurrentHiddenSilhouetteRound() : null;
    if (mixedRound) {
      targetShapeId = mixedRound.correctOptionId;
    } else if (lightRound) {
      targetShapeId = lightRound.objectId;
    } else if (combinationRound) {
      targetShapeId = combinationRound.parts[0].objectId;
    } else if (hiddenRound) {
      targetShapeId = hiddenRound.objectId;
    } else {
      targetShapeId = puzzleRounds[currentRoundIndex];
    }
    if (puzzleInstruction) {
      puzzleInstruction.textContent = mixedRound ? mixedRound.instruction : "";
      puzzleInstruction.classList.toggle("hidden", !mixedRound);
    }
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
    gameScreen.classList.toggle("level-three-theme", currentLevel === 3);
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
    const detectiveStageNames = lightSourceStages.map((stage) => stage.name);
    const combinationStageNames = shadowCombinationStages.map((stage) => stage.name);
    const hiddenStageNames = hiddenSilhouetteStages.map((stage) => stage.name);
    const isExpertChallenge = currentLevel === 7;
    const isLightDetective = currentLevel === 8;
    const isShadowCombination = currentLevel === 9;
    const isHiddenSilhouette = currentLevel === 10;
    const isLevel3 = currentLevel === 3;
    const hasStages = isExpertChallenge || isLightDetective || isShadowCombination || isHiddenSilhouette;
    let stageNames = detectiveStageNames;
    if (isExpertChallenge) {
      stageNames = expertStageNames;
    } else if (isShadowCombination) {
      stageNames = combinationStageNames;
    } else if (isHiddenSilhouette) {
      stageNames = hiddenStageNames;
    }

    completionScore.textContent = `${currentScore} / ${totalRounds * pointsPerCorrect}`;
    completionCount.textContent = `${completedRounds.size} / ${totalRounds}`;
    if (isLevel3) {
      completionBadge.textContent = completedRounds.size === totalRounds ? "Level 3 Completed" : "All Rounds Complete";
      completionTitle.textContent = completedRounds.size === totalRounds ? "Mixed Shapes Complete!" : "Congratulations!";
      completionSubtitle.textContent = completedRounds.size === totalRounds
        ? `You completed all ${totalRounds} mixed-shape challenges!`
        : "You completed all puzzles!";
    } else {
      completionBadge.textContent = hasStages
        ? `Level ${currentLevel} · Stage ${currentStage} Complete`
        : "All Rounds Complete";
      completionTitle.textContent = hasStages
        ? `${stageNames[currentStage - 1]} Complete!`
        : "Congratulations!";
      let stageCompleteSummary = "You completed all four expert shadow stages!";
      if (isLightDetective) {
        stageCompleteSummary = "You solved all four light source cases!";
      } else if (isShadowCombination) {
        stageCompleteSummary = "You mastered all four shadow combination stages!";
      } else if (isHiddenSilhouette) {
        stageCompleteSummary = "You mastered all four Level 10 shadow stages!";
      }
      completionSubtitle.textContent = hasStages
        ? currentStage < stageNames.length
          ? `Next up: ${stageNames[currentStage]}.`
          : stageCompleteSummary
        : "You completed all puzzles!";
    }
    nextStageButton.classList.toggle(
      "hidden",
      !hasStages || currentStage >= stageNames.length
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
      const replayLevel = currentLevel === 3 || (currentLevel >= 7 && currentLevel <= 10)
        ? currentLevel
        : 1;
      startGame(replayLevel, 1);
    });
  }
  if (nextStageButton) {
    nextStageButton.addEventListener("click", () => {
      if (currentLevel >= 7 && currentLevel <= 10 && currentStage < 4) {
        startGame(currentLevel, currentStage + 1);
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
