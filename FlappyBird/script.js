
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const aiButton = document.getElementById("aiButton");
const restartButton = document.getElementById("restartButton");
const pauseButton = document.getElementById("pauseButton");
const resumeButton = document.getElementById("resumeButton");

const replaySlider = document.getElementById("replaySlider");
const replayInfo = document.getElementById("replayInfo");
const gameStatus = document.getElementById("gameStatus");

const WIDTH = 480;
const HEIGHT = 640;

// Physics
const GRAVITY = 0.45;
const JUMP_FORCE = -7;

// Bird
let bird = {
    x: 100,
    y: 300,
    velocity: 0,
    radius: 15
};

// Pipes
let pipes = [];

let score = 0;
let frame = 0;

let aiEnabled = false;
let paused = false;
let gameOver = false;
let started = false;

// Replay history
let history = [];
let viewingHistory = false;


function flap() {
    if (gameOver) return;

    started = true;
    bird.velocity = JUMP_FORCE;
}

function updatePhysics() {

    if (!started || gameOver) return;

    // Gravity
    bird.velocity += GRAVITY;

    // Movement
    bird.y += bird.velocity;
}


function createPipe() {

    const gap = 160;

    const gapY = 180 + Math.random() * 260;

    pipes.push({
        x: WIDTH,
        gapY: gapY,
        gap: gap,
        passed: false
    });
}

function updatePipes() {

    if (!started || gameOver) return;

    // Generate pipe
    if (frame % 100 === 0) {
        createPipe();
    }

    // Move pipes
    for (let pipe of pipes) {
        pipe.x -= 3;

        // Score
        if (!pipe.passed && pipe.x + 60 < bird.x) {
            pipe.passed = true;
            score++;
        }
    }

    // Remove old pipes
    pipes = pipes.filter(pipe => pipe.x > -60);
}


function checkCollision() {

    // Screen boundaries
    if (bird.y - bird.radius < 0 ||
        bird.y + bird.radius > HEIGHT) {

        return true;
    }

    for (let pipe of pipes) {

        const pipeWidth = 60;

        const top = pipe.gapY - pipe.gap / 2;
        const bottom = pipe.gapY + pipe.gap / 2;

        const horizontal =
            bird.x + bird.radius > pipe.x &&
            bird.x - bird.radius < pipe.x + pipeWidth;

        const hitTop = bird.y - bird.radius < top;
        const hitBottom = bird.y + bird.radius > bottom;

        if (horizontal && (hitTop || hitBottom)) {
            return true;
        }
    }

    return false;
}


function saveHistory() {

    const snapshot = {
        bird: { ...bird },

        pipes: pipes.map(pipe => ({
            ...pipe
        })),

        score: score,
        frame: frame,

        gameOver: gameOver,
        started: started,
        aiEnabled: aiEnabled
    };

    history.push(snapshot);

    // Limit memory usage
    if (history.length > 1000) {
        history.shift();
    }

    replaySlider.max = history.length - 1;
}


function restoreHistory(index) {

    if (index < 0 || index >= history.length) {
        return;
    }

    const snapshot = history[index];

    bird = { ...snapshot.bird };

    pipes = snapshot.pipes.map(pipe => ({
        ...pipe
    }));

    score = snapshot.score;
    frame = snapshot.frame;

    gameOver = snapshot.gameOver;
    started = snapshot.started;
    aiEnabled = snapshot.aiEnabled;

    aiButton.textContent =
        aiEnabled ? "AI Mode: ON" : "AI Mode: OFF";

    replayInfo.textContent =
        `Frame: ${index} / ${history.length - 1}`;

    draw();
}


replaySlider.addEventListener("input", () => {

    paused = true;
    viewingHistory = true;

    const index = Number(replaySlider.value);

    restoreHistory(index);
});


function draw() {

    // Clear screen
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Background
    ctx.fillStyle = "#70c5ce";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Bird
    ctx.fillStyle = "#ffcc33";

    ctx.beginPath();

    ctx.arc(
        bird.x,
        bird.y,
        bird.radius,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Pipes
    ctx.fillStyle = "#39a844";

    for (let pipe of pipes) {

        const top = pipe.gapY - pipe.gap / 2;
        const bottom = pipe.gapY + pipe.gap / 2;

        ctx.fillRect(
            pipe.x,
            0,
            60,
            top
        );

        ctx.fillRect(
            pipe.x,
            bottom,
            60,
            HEIGHT - bottom
        );
    }

    // Score
    ctx.fillStyle = "white";
    ctx.font = "bold 32px Arial";
    ctx.textAlign = "center";

    ctx.fillText(score, WIDTH / 2, 50);

    if (gameOver) {

        ctx.fillStyle = "red";
        ctx.font = "bold 36px Arial";

        ctx.fillText(
            "GAME OVER",
            WIDTH / 2,
            HEIGHT / 2
        );
    }
}


function update() {

    if (paused || gameOver) return;

    frame++;

    if (aiEnabled) {
        aiDecision();
    }

    updatePhysics();
    updatePipes();

    if (checkCollision()) {
        gameOver = true;
        gameStatus.textContent = "Game Over!";
    }

    if (started) {
        saveHistory();
    }
}

function gameLoop() {

    update();

    draw();

    requestAnimationFrame(gameLoop);
}

// Keyboard
document.addEventListener("keydown", event => {

    if (event.code === "Space") {
        event.preventDefault();
        if (!aiEnabled && !paused) {
            flap();
        }
    }
});

// AI toggle
aiButton.addEventListener("click", () => {

    aiEnabled = !aiEnabled;

    aiButton.textContent =
        aiEnabled ? "AI Mode: ON" : "AI Mode: OFF";
});

// Pause
pauseButton.addEventListener("click", () => {

    paused = !paused;

    pauseButton.textContent =
        paused ? "Play" : "Pause";
});

// Resume live game
resumeButton.addEventListener("click", () => {

    if (history.length > 0) {

        restoreHistory(history.length - 1);

        replaySlider.value = history.length - 1;
    }

    paused = false;
    viewingHistory = false;
});

// Restart
restartButton.addEventListener("click", resetGame);

function resetGame() {

    bird = {
        x: 100,
        y: 300,
        velocity: 0,
        radius: 15
    };

    pipes = [];

    score = 0;
    frame = 0;

    gameOver = false;
    paused = false;
    started = false;

    history = [];

    replaySlider.value = 0;
    replaySlider.max = 0;

    gameStatus.textContent = "Press SPACE to start";
    pauseButton.textContent = "Pause";

    saveHistory();
}

// Start
resetGame();
gameLoop();
