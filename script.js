"use strict";

// Wait until the HTML document has finished loading
document.addEventListener("DOMContentLoaded", () => {
  // Get references to the DOM elements
  const welcomeScreen = document.getElementById("welcome-screen");
  const gameScreen = document.getElementById("game-screen");
  const startButton = document.getElementById("start-button");
  const homeButton = document.getElementById("home-button");
  const canvas = document.getElementById("game-canvas");

  // Ensure the Canvas has proper internal dimensions
  canvas.width = 800;
  canvas.height = 500;

  // Get the 2D drawing context from the HTML5 Canvas
  const ctx = canvas.getContext("2d");

  // Draw the dark purple gradient background and placeholder messages on the Canvas
  function drawGameAreaPlaceholder() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dark purple gradient background
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#1a0b2e");
    gradient.addColorStop(0.55, "#2e1065");
    gradient.addColorStop(1, "#172554");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle inner frame inside the Canvas
    ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    // Main placeholder message
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f1f5f9";
    ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("SHADOW CODE GAME AREA", canvas.width / 2, canvas.height / 2 - 24);

    // Secondary message
    ctx.fillStyle = "#38bdf8";
    ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      "Get Ready for the Shadow Challenge!",
      canvas.width / 2,
      canvas.height / 2 + 26
    );
  }

  // Switch from the welcome screen to the game area
  function startGame() {
    welcomeScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");
    drawGameAreaPlaceholder();
    console.log("SHADOW CODE: Canvas game area opened.");
  }

  // Return from the game area to the main menu
  function goHome() {
    gameScreen.classList.add("hidden");
    welcomeScreen.classList.remove("hidden");
    console.log("SHADOW CODE: Returned to main menu.");
  }

  // Draw placeholder once on load and listen for button clicks
  drawGameAreaPlaceholder();
  startButton.addEventListener("click", startGame);
  homeButton.addEventListener("click", goHome);

  console.log("SHADOW CODE: Phase 1 setup loaded successfully.");
});
