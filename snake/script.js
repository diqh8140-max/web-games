
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = 20;
const HEIGHT = 20;

const BOARD_PIXEL_SIZE = 600;

const GRID_SIZE = BOARD_PIXEL_SIZE / Math.max(WIDTH, HEIGHT);

canvas.width = WIDTH * GRID_SIZE;
canvas.height = HEIGHT * GRID_SIZE;

// Snake body
let snake = [
    {x: Math.floor(WIDTH/2)* GRID_SIZE, y: Math.floor(HEIGHT/2) * GRID_SIZE},
    {x: Math.floor(WIDTH/2)* GRID_SIZE-GRID_SIZE, y: Math.floor(HEIGHT/2) * GRID_SIZE},
    {x: Math.floor(WIDTH/2)* GRID_SIZE-2*GRID_SIZE, y: Math.floor(HEIGHT/2) * GRID_SIZE}
];

// Direction
let dx = 1;
let dy = 0;

let score = 0;
let gameOver = false;

//control bottom
const controlBtn = document.getElementById("controlBtn");
const controlInfo = document.getElementById("controlInfo");
const closeInfo = document.getElementById("closeInfo");

controlBtn.addEventListener("click", () => {
    controlInfo.classList.toggle("hidden");
});

closeInfo.addEventListener("click", () => {
    controlInfo.classList.add("hidden");
});
//control bottom

//ai bottom
let AI_MODE = false;

const aiBtn = document.getElementById("aiBtn");

aiBtn.addEventListener("click", () => {

    AI_MODE = !AI_MODE;

    if (AI_MODE) {
        aiBtn.classList.add("active");
        aiBtn.querySelector("small").textContent = "AI: ON";
    }

    else {
        aiBtn.classList.remove("active");
        aiBtn.querySelector("small").textContent = "AI MODE";
    }

});
//ai bottom

//retrack
let history=[];
let historyIndex=-1;

function saveHistory(){
    //If we moved backward, discard future history
    history = history.slice(0,historyIndex+1);

    let state={
        snake:snake.map(segment=>({...segment})),
        food:food?{...food}:null,
        score:score,
        dx:dx,
        dy:dy,
        gameOver:gameOver
    };

    history.push(state);

    historyIndex=history.length-1;

    updateTimeline();
}

function loadHistory(index) {

    if (index < 0 || index >= history.length) {
        return;
    }

    historyIndex = index;

    let state = history[historyIndex];

    snake = state.snake.map(segment => ({...segment}));

    food = state.food ? {...state.food} : null;

    score = state.score;

    dx = state.dx;
    dy = state.dy;

    gameOver = state.gameOver;

    document.getElementById("score").textContent =
        "Score: " + score;

    drawGame();

    updateTimeline();
}

//retrack bottom
const backBtn = document.getElementById("backBtn");
const forwardBtn = document.getElementById("forwardBtn");

backBtn.addEventListener("click", () => {

    loadHistory(historyIndex - 1);

});

forwardBtn.addEventListener("click", () => {

    loadHistory(historyIndex + 1);

});
//retrack bottom

const historyTimeline =
    document.getElementById("historyTimeline");

const currentFrame =
    document.getElementById("currentFrame");

const totalFrames =
    document.getElementById("totalFrames");

function updateTimeline() {

    historyTimeline.max = Math.max(0, history.length - 1);

    historyTimeline.value = historyIndex;

    currentFrame.textContent = historyIndex;

    totalFrames.textContent = history.length - 1;

}

historyTimeline.addEventListener("input", () => {
    
    paused=true;

    const index = Number(historyTimeline.value);

    loadHistory(index);

});

historyTimeline.addEventListener("pointerdown", () => {
    paused = true;
});

//retrack

function restartGame() {

    snake = [
        {x: Math.floor(WIDTH/2) * GRID_SIZE,
         y: Math.floor(HEIGHT/2) * GRID_SIZE},

        {x: (Math.floor(WIDTH/2)-1) * GRID_SIZE,
         y: Math.floor(HEIGHT/2) * GRID_SIZE},

        {x: (Math.floor(WIDTH/2)-2) * GRID_SIZE,
         y: Math.floor(HEIGHT/2) * GRID_SIZE}
    ];

    dx = 1;
    dy = 0;

    score = 0;
    gameOver = false;
    paused = false;

    food = createFood(snake);

    // Reset history
    history = [];
    historyIndex = -1;

    document.getElementById("score").textContent = "Score: 0";

    saveHistory();

    drawGame();
}
  
function createFood(snake) {

    let emptyCells = [];

    for (let x = 0; x < WIDTH * GRID_SIZE; x += GRID_SIZE) {
        for (let y = 0; y < HEIGHT * GRID_SIZE; y += GRID_SIZE) {

            let occupied = snake.some(
                segment => segment.x === x && segment.y === y
            );

            if (!occupied) {
                emptyCells.push({x, y});
            }
        }
    }

    if (emptyCells.length === 0) {
        return null;
    }

    let randomIndex = Math.floor(
        Math.random() * emptyCells.length
    );

    return emptyCells[randomIndex];
}

let food = createFood(snake);

function lerpColor(c1, c2, t) {

    return c1.map((value, i) => {
        return Math.floor(value + (c2[i] - value) * t);
    });
}

function drawGame() {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const headColor = [150, 255, 150];
    const tailColor = [0, 100, 0];

    // Head
    let head = snake[0];

    ctx.fillStyle = `rgb(${headColor.join(",")})`;

    ctx.fillRect(head.x, head.y, GRID_SIZE - 1, GRID_SIZE - 1);

    // Body
    let bodySegments = snake.slice(1, -1);

    let nBody = bodySegments.length;

    for (let i = 0; i < nBody; i++) {

        let t = (i + 1) / (nBody + 1);

        let color = lerpColor(headColor, tailColor, t);

        ctx.fillStyle = `rgb(${color.join(",")})`;

        ctx.fillRect(
            bodySegments[i].x,
            bodySegments[i].y,
            GRID_SIZE - 1,
            GRID_SIZE - 1
        );
    }

    // Tail
    if (snake.length > 1) {

        let tail = snake[snake.length - 1];

        ctx.fillStyle = `rgb(${tailColor.join(",")})`;

        ctx.fillRect(
            tail.x,
            tail.y,
            GRID_SIZE - 1,
            GRID_SIZE - 1
        );
    }

    // Food
    if (food !== null) {

        ctx.fillStyle = "red";

        ctx.fillRect(
            food.x,
            food.y,
            GRID_SIZE - 1,
            GRID_SIZE - 1
        );
    }
}

function moveSnake() {

    const newHead = {
        x: snake[0].x + dx * GRID_SIZE,
        y: snake[0].y + dy * GRID_SIZE
    };

    snake.unshift(newHead);

    if (!checkFood()) {
        snake.pop();
    }
}

//Key
const defaultKeyBindings = {
    up: "ArrowUp",
    down: "ArrowDown",
    left: "ArrowLeft",
    right: "ArrowRight",
    restart: "r"
};

let keyBindings = {
    ...defaultKeyBindings,
    ...JSON.parse(
        localStorage.getItem("snakeKeyBindings") || "{}"
    )
};

function updateKeyDisplay() {

    document.getElementById("upKey").textContent =
        keyBindings.up;

    document.getElementById("downKey").textContent =
        keyBindings.down;

    document.getElementById("leftKey").textContent =
        keyBindings.left;

    document.getElementById("rightKey").textContent =
        keyBindings.right;

    document.getElementById("restartKey").textContent =
        keyBindings.restart.toUpperCase();
}

let editingAction = null;
let pendingKey = null;

const keyCapture = document.getElementById("keyCapture");
const capturedKey = document.getElementById("capturedKey");

const confirmKey = document.getElementById("confirmKey");
const cancelKey = document.getElementById("cancelKey");

document.querySelectorAll(".edit-btn").forEach(button => {

    button.addEventListener("click", () => {

        editingAction = button.dataset.action;

        pendingKey = null;

        capturedKey.textContent = "Waiting...";

        confirmKey.disabled = true;

        keyCapture.classList.remove("hidden");

    });

});

document.addEventListener("keydown", event => {

    if (editingAction === null) {
        return;
    }

    event.preventDefault();

    // Ignore modifier keys by themselves
    if (["Shift", "Control", "Alt", "Meta"].includes(event.key)) {
        return;
    }

    pendingKey = event.key;

    capturedKey.textContent =
        event.key === " " ? "Space" : event.key;

    confirmKey.disabled = false;

});

confirmKey.addEventListener("click", () => {

    if (editingAction === null || pendingKey === null) {
        return;
    }

    // Prevent duplicate key bindings
    let alreadyUsed = Object.entries(keyBindings).some(
        ([action, key]) =>
            action !== editingAction &&
            key.toLowerCase() === pendingKey.toLowerCase()
    );

    if (alreadyUsed) {

        capturedKey.textContent = "Key already used!";

        confirmKey.disabled = true;

        pendingKey = null;

        return;
    }

    // Save new binding
    keyBindings[editingAction] = pendingKey;

    localStorage.setItem(
        "snakeKeyBindings",
        JSON.stringify(keyBindings)
    );

    updateKeyDisplay();

    // Exit listening mode
    editingAction = null;
    pendingKey = null;

    keyCapture.classList.add("hidden");

});

cancelKey.addEventListener("click", () => {

    editingAction = null;
    pendingKey = null;

    keyCapture.classList.add("hidden");

});

function keyControl() {

    document.addEventListener("keydown", function(event) {

        // Do not control snake while editing keys
        if (editingAction !== null) {
            return;
        }

        const key = event.key.toLowerCase();

        // Prevent browser scrolling
        const movementKeys = [
            keyBindings.up,
            keyBindings.down,
            keyBindings.left,
            keyBindings.right
        ];

        if (movementKeys.some(k => k.toLowerCase() === key)) {
            event.preventDefault();
        }

        // Restart
        if (key === keyBindings.restart.toLowerCase()) {
            restartGame();
            return;
        }

        if (gameOver) return;

        // Up
        if (key === keyBindings.up.toLowerCase() && dy !== 1) {
            dx = 0;
            dy = -1;
        }

        // Down
        else if (key === keyBindings.down.toLowerCase() && dy !== -1) {
            dx = 0;
            dy = 1;
        }

        // Left
        else if (key === keyBindings.left.toLowerCase() && dx !== 1) {
            dx = -1;
            dy = 0;
        }

        // Right
        else if (key === keyBindings.right.toLowerCase() && dx !== -1) {
            dx = 1;
            dy = 0;
        }

        else if (event.code === "Space") {

            event.preventDefault();

            paused = !paused;

            drawGame();

            return;
        }

    });
}

function setupHoldButton(button, action) {

    let holdDelay = null;
    let repeatTimer = null;

    function stopHold() {

        clearTimeout(holdDelay);
        clearInterval(repeatTimer);

        holdDelay = null;
        repeatTimer = null;

        button.classList.remove("pressed");
    }

    button.addEventListener("pointerdown", event => {

        event.preventDefault();

        stopHold();

        button.classList.add("pressed");

        // Trigger immediately
        action();

        // Wait before continuous triggering
        holdDelay = setTimeout(() => {

            repeatTimer = setInterval(() => {
                action();
            }, 80);

        }, 450);

    });

    button.addEventListener("pointerup", stopHold);
    button.addEventListener("pointercancel", stopHold);
    button.addEventListener("lostpointercapture", stopHold);

    button.addEventListener("pointerleave", event => {
        if (event.buttons === 0) {
            stopHold();
        }
    });

    button.addEventListener("contextmenu", event => {
        event.preventDefault();
    });

}

setupHoldButton(backBtn, () => {
    loadHistory(historyIndex - 1);
});

setupHoldButton(forwardBtn, () => {
    loadHistory(historyIndex + 1);
});

let paused = false;

const resetDefaults =
    document.getElementById("resetDefaults");

resetDefaults.addEventListener("click", () => {

    // Restore default key bindings
    keyBindings = {...defaultKeyBindings};

    // Save settings
    localStorage.setItem(
        "snakeKeyBindings",
        JSON.stringify(keyBindings)
    );

    // Update interface
    updateKeyDisplay();

});

//Key

function checkFood() {

    if (
        snake[0].x === food.x &&
        snake[0].y === food.y
    ) {

        score++;

        document.getElementById("score").textContent =
            "Score: " + score;

        food = createFood(snake);

        if (food === null) {
            gameOver = true;
        }

        return true;
    }

    return false;
}

function checkCollision() {

    const head = snake[0];

    // Wall
    if (
        head.x < 0 ||
        head.x >= WIDTH * GRID_SIZE ||
        head.y < 0 ||
        head.y >= HEIGHT * GRID_SIZE
    ) {
        return true;
    }

    // Body
    for (let i = 1; i < snake.length; i++) {

        if (
            head.x === snake[i].x &&
            head.y === snake[i].y
        ) {
            return true;
        }
    }

    return false;
}

function gameLoop() {

    //Paused: don't move the snake
    if(paused){
        return;
    }

    if (gameOver) {

        ctx.fillStyle = "white";
        ctx.font = "40px Arial";

        ctx.fillText(
            "Game Over",
            WIDTH * GRID_SIZE / 2 - 110,
            HEIGHT * GRID_SIZE / 2
        );

        return;
    }

    if (historyIndex !== history.length - 1) {
        return;
    }

    moveSnake();

    if (checkCollision()) {
        gameOver = true;
    }

    drawGame();

    saveHistory();
}

// Start
keyControl();
saveHistory();
drawGame();
// Start

setInterval(gameLoop, 100);
