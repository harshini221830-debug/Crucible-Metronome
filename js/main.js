
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const mainMenu = document.getElementById("mainMenu");
const levelMenu = document.getElementById("levelMenu");
const instructions = document.getElementById("instructions");
const gameScreen = document.getElementById("gameScreen");
const resultScreen = document.getElementById("resultScreen");
const levelGrid = document.getElementById("levelGrid");

const levelName = document.getElementById("levelName");
const scoreDisplay = document.getElementById("scoreDisplay");
const livesDisplay = document.getElementById("livesDisplay");
const message = document.getElementById("message");

const WIDTH = 1000;
const HEIGHT = 550;

let player;
let platformManager;

let gameRunning = false;
let levelCompleted = false;
let currentScore = 0;
let lives = 3;
let animationFrame = null;
let lastTime = 0;

let hazards = [];
let portal = {
    x: 900,
    y: 425,
    width: 45,
    height: 75
};

// --------------------------------
// SCREEN MANAGEMENT
// --------------------------------

function showScreen(screen) {

    const screens = [
        mainMenu,
        levelMenu,
        gameScreen,
        resultScreen
    ];

    screens.forEach(item => {
        item.classList.add("hidden");
        item.style.display = "none";
    });

    instructions.classList.add("hidden");
    instructions.style.display = "none";

    if (screen === instructions) {
        mainMenu.classList.remove("hidden");
        mainMenu.style.display = "block";

        instructions.classList.remove("hidden");
        instructions.style.display = "block";
        return;
    }

    screen.classList.remove("hidden");
    screen.style.display = "block";
}

function showMainMenu() {
    gameRunning = false;
    showScreen(mainMenu);
}

function showLevelMenu() {
    gameRunning = false;

    createLevelButtons();

    showScreen(levelMenu);

    console.log("LEVEL MENU OPENED");
    console.log("LEVEL COUNT:", levelGrid.children.length);
}

// --------------------------------
// LEVEL SELECTION
// --------------------------------

function createLevelButtons() {

    levelGrid.innerHTML = "";

    LEVELS.forEach(level => {

        const unlocked = level.id <= getUnlockedLevel();

        const button = document.createElement("button");

        button.className = "level-card";

        button.disabled = !unlocked;

        button.innerHTML = `
            <span class="level-number">
                LEVEL ${level.id}
            </span>

            <h3>${level.name}</h3>

            <p>${level.difficulty}</p>

            <span>
                ${unlocked ? "PLAY LEVEL" : "🔒 LOCKED"}
            </span>
        `;

        if (unlocked) {
            button.addEventListener("click", () => {
                if (selectLevel(level.id)) {
                    startLevel();
                }
            });
        }

        levelGrid.appendChild(button);
    });
}

// --------------------------------
// START LEVEL
// --------------------------------

function startLevel() {

    const level = getCurrentLevel();

    gameRunning = false;
    levelCompleted = false;

    currentScore = 0;
    lives = 3;

    player = new Player(40, 440);

    platformManager = new PlatformManager();

    platformManager.createForLevel(level);

    createHazards(level);

    portal.x = 900;
    portal.y = 425;

    levelName.textContent =
        "LEVEL " + level.id + " - " + level.name;

    scoreDisplay.textContent = "SCORE: 0";
    livesDisplay.textContent = "LIVES: 3";

    message.textContent = "Reach the glowing exit!";

    showScreen(gameScreen);

    gameRunning = true;

    lastTime = performance.now();

    if (!animationFrame) {
        animationFrame = requestAnimationFrame(gameLoop);
    }
}

// --------------------------------
// HAZARDS
// --------------------------------

function createHazards(level) {

    hazards = [];

    const positions = [
        [300, 475],
        [470, 475],
        [600, 475],
        [720, 475],
        [820, 475],
        [900, 475]
    ];

    for (let i = 0; i < level.hazards; i++) {

        hazards.push({
            x: positions[i][0],
            y: positions[i][1],
            width: 35,
            height: 25
        });
    }
}

// --------------------------------
// RESTART
// --------------------------------

function restartLevel() {
    startLevel();
}

// --------------------------------
// PLAYER MOVEMENT
// --------------------------------

function updatePlayer(deltaTime) {

    if (Input.left) {
        player.x -= player.speed * deltaTime;
    }

    if (Input.right) {
        player.x += player.speed * deltaTime;
    }

    player.x = Math.max(
        0,
        Math.min(WIDTH - player.width, player.x)
    );

    if (Input.jump && player.grounded) {
        player.velocityY = -player.jumpPower;
        player.grounded = false;
    }

    Input.resetJump();

    Physics.updatePlayer(
        player,
        platformManager.platforms,
        deltaTime
    );
}

// --------------------------------
// COLLISION
// --------------------------------

function checkHazardCollision() {

    for (const hazard of hazards) {

        const collision =
            player.x < hazard.x + hazard.width &&
            player.x + player.width > hazard.x &&
            player.y < hazard.y + hazard.height &&
            player.y + player.height > hazard.y;

        if (collision) {
            loseLife();
            return;
        }
    }
}

function checkPortalCollision() {

    const touchingPortal =
        player.x < portal.x + portal.width &&
        player.x + player.width > portal.x &&
        player.y < portal.y + portal.height &&
        player.y + player.height > portal.y;

    if (touchingPortal && gameRunning) {
        completeLevel();
        return true;
    }

    return false;
}
// --------------------------------
// LIVES
// --------------------------------

function loseLife() {

    lives--;

    livesDisplay.textContent = "LIVES: " + lives;

    if (lives <= 0) {

        gameRunning = false;

        showResult(
            "GAME OVER",
            "You lost all three lives. Try again!"
        );

    } else {

        player.reset(40, 440);

        message.textContent =
            "Careful! " + lives + " lives remaining.";
    }
}

// --------------------------------
// COMPLETE LEVEL
// --------------------------------


function completeLevel() {

    if (!gameRunning || levelCompleted) {
        return;
    }

    levelCompleted = true;
    gameRunning = false;

    const hasNextLevel = completeCurrentLevel();

    if (hasNextLevel) {

        showResult(
            "LEVEL COMPLETE!",
            "Excellent! The next level is now unlocked.",
            true
        );

    } else {

        showResult(
            "YOU WON!",
            "Congratulations! You completed all eight levels.",
            false
        );
    }
}

// --------------------------------
// RESULT SCREEN
// --------------------------------


function showResult(title, text, showNext = false) {

    document.getElementById("resultTitle").textContent = title;

    document.getElementById("resultMessage").textContent = text;

    document.getElementById("nextLevelBtn").style.display =
        showNext ? "block" : "none";

    showScreen(resultScreen);
}


// --------------------------------
// BACKGROUND
// --------------------------------

function drawBackground() {

    const gradient = ctx.createLinearGradient(
        0, 0, 0, HEIGHT
    );

    gradient.addColorStop(0, "#17121b");
    gradient.addColorStop(0.55, "#392019");
    gradient.addColorStop(1, "#100b0a");

    ctx.fillStyle = gradient;

    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Furnace glow
    ctx.fillStyle = "rgba(255, 75, 0, 0.12)";

    ctx.fillRect(0, 430, WIDTH, 120);

    // Decorative furnace lights
    for (let i = 0; i < 12; i++) {

        ctx.fillStyle = "rgba(255, 100, 20, 0.25)";

        ctx.beginPath();

        ctx.arc(
            i * 95 + 30,
            120 + Math.sin(performance.now() / 500 + i) * 10,
            5,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }
}

// --------------------------------
// DRAW HAZARDS
// --------------------------------

function drawHazards() {

    hazards.forEach(hazard => {

        ctx.fillStyle = "#ff2600";

        ctx.shadowColor = "#ff4500";
        ctx.shadowBlur = 15;

        ctx.fillRect(
            hazard.x,
            hazard.y,
            hazard.width,
            hazard.height
        );

        ctx.shadowBlur = 0;
    });
}

// --------------------------------
// DRAW PORTAL
// --------------------------------

function drawPortal() {

    ctx.save();

    ctx.shadowColor = "#00eaff";
    ctx.shadowBlur = 25;

    ctx.strokeStyle = "#00eaff";
    ctx.lineWidth = 5;

    ctx.beginPath();

    ctx.ellipse(
        portal.x + portal.width / 2,
        portal.y + portal.height / 2,
        portal.width / 2,
        portal.height / 2,
        0,
        0,
        Math.PI * 2
    );

    ctx.stroke();

    ctx.restore();
}

// --------------------------------
// UPDATE GAME
// --------------------------------


function updateGame(deltaTime) {

    if (!gameRunning) return;

    platformManager.update(deltaTime);

    updatePlayer(deltaTime);

    Effects.update(deltaTime);

    checkHazardCollision();

    if (!gameRunning) return;

    if (checkPortalCollision()) {
        return;
    }

    if (player.y > HEIGHT) {
        loseLife();
        return;
    }

    currentScore += Math.floor(deltaTime * 10);

    scoreDisplay.textContent = "SCORE: " + currentScore;
}

// --------------------------------
// DRAW GAME
// --------------------------------

function drawGame() {

    drawBackground();

    Effects.draw(ctx);

    platformManager.draw(ctx);

    drawHazards();

    drawPortal();

    if (player) {
        player.draw(ctx);
    }
}

// --------------------------------
// GAME LOOP
// --------------------------------

function gameLoop(timestamp) {

    const deltaTime = Math.min(
        (timestamp - lastTime) / 1000,
        0.033
    );

    lastTime = timestamp;

    if (gameRunning) {

        updateGame(deltaTime);

        drawGame();
    }

    animationFrame = requestAnimationFrame(gameLoop);
}

// --------------------------------
// BUTTON CONNECTIONS
// --------------------------------


function connectButtons() {

    document.getElementById("playBtn")
        .addEventListener("click", showLevelMenu);

    document.getElementById("instructionsBtn")
        .addEventListener("click", () => {
            showScreen(instructions);
        });

    document.getElementById("backBtn")
        .addEventListener("click", showMainMenu);

    document.getElementById("levelBackBtn")
        .addEventListener("click", showMainMenu);

    document.getElementById("restartBtn")
        .addEventListener("click", restartLevel);

    document.getElementById("homeBtn")
        .addEventListener("click", showMainMenu);

    document.getElementById("resultMenuBtn")
        .addEventListener("click", showLevelMenu);

    document.getElementById("nextLevelBtn")
        .addEventListener("click", () => {

            const nextLevelNumber = getCurrentLevel().id + 1;

            if (selectLevel(nextLevelNumber)) {
                startLevel();
            } else {
                showLevelMenu();
            }

        });
}


// --------------------------------
// INITIALIZE
// --------------------------------

function initializeGame() {

    Input.init();

    Effects.init();

    createLevelButtons();

    connectButtons();

    showMainMenu();

    lastTime = performance.now();

    animationFrame = requestAnimationFrame(gameLoop);
}

initializeGame();
