
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GRID_SIZE = 20;
const WIDTH = 30;
const HEIGHT = 30;

canvas.width = WIDTH * GRID_SIZE;
canvas.height = HEIGHT * GRID_SIZE;

// Snake body
let snake = [
    {x: 15 * GRID_SIZE, y: 15 * GRID_SIZE},
    {x: 14 * GRID_SIZE, y: 15 * GRID_SIZE},
    {x: 13 * GRID_SIZE, y: 15 * GRID_SIZE}
];

// Direction
let dx = 1;
let dy = 0;

let score = 0;
let gameOver = false;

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

function keyControl() {

    document.addEventListener("keydown", function(event) {

        if (event.key === "ArrowUp" && dy !== 1) {
            dx = 0;
            dy = -1;
        }

        else if (event.key === "ArrowDown" && dy !== -1) {
            dx = 0;
            dy = 1;
        }

        else if (event.key === "ArrowLeft" && dx !== 1) {
            dx = -1;
            dy = 0;
        }

        else if (event.key === "ArrowRight" && dx !== -1) {
            dx = 1;
            dy = 0;
        }

    });
}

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

    moveSnake();

    if (checkCollision()) {
        gameOver = true;
    }

    drawGame();
}

// Start
keyControl();
drawGame();

setInterval(gameLoop, 100);
