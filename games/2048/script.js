// ==============================
// Game Variables
// ==============================

// import {
//     MILESTONES
// } from "./js/game/board.js";

// import {
//     statistics,
//     recordMove,
//     recordGameEnd,
//     getAchievementRate
// } from "./js/training/statistics.js";

let gameState = {
    board: [],
    rows: 4,
    cols: 4,
    score: 0,
    gameOver: false
};

// History
let undoStack = [];
let redoStack = [];

// Animation lock
let isAnimating = false;

function createBoard(rows, cols) {

    let board = [];

    for (let r = 0; r < rows; r++) {

        let row = [];

        for (let c = 0; c < cols; c++) {
            row.push(0);
        }

        board.push(row);
    }

    return board;
}

function spawnTile() {

    let emptyCells = [];

    // Find empty cells
    for (let r = 0; r < gameState.rows; r++) {

        for (let c = 0; c < gameState.cols; c++) {

            if (gameState.board[r][c] === 0) {

                emptyCells.push([r, c]);

            }
        }
    }

    // No empty cells
    if (emptyCells.length === 0) {
        return;
    }

    // Random position
    let index = Math.floor(
        Math.random() * emptyCells.length
    );

    let [r, c] = emptyCells[index];

    // Generate 2 or 4
    let value = Math.random() < 0.9 ? 2 : 4;

    gameState.board[r][c] = value;
}

function renderBoard() {

    const boardElement =
        document.getElementById("board");

    boardElement.innerHTML = "";

    boardElement.style.gridTemplateColumns =
        `repeat(${gameState.cols}, 1fr)`;

    boardElement.style.gridTemplateRows =
    `repeat(${gameState.rows}, minmax(0, 1fr))`;

    for (let r = 0; r < gameState.rows; r++) {

        for (let c = 0; c < gameState.cols; c++) {

            let value = gameState.board[r][c];

            let tile = document.createElement("div");

            tile.classList.add("tile");

            tile.textContent = value === 0 ? "" : value;

            boardElement.appendChild(tile);
        }
    }

    document.getElementById("score").textContent =
        gameState.score;
    
    updateHistoryButtons();
}

function initGame() {

    // Read settings
    let rows = Number(
        document.getElementById("rows").value
    );

    let cols = Number(
        document.getElementById("cols").value
    );

    // Validate input
    if (
        !Number.isInteger(rows) ||
        !Number.isInteger(cols) ||
        rows < 2 || rows > 10 ||
        cols < 2 || cols > 10
    ) {
        alert("Rows and Columns must be between 2 and 10!");
        return;
    }

    // Reset game state
    gameState.rows = rows;
    gameState.cols = cols;
    gameState.score = 0;
    gameState.gameOver = false;

    // Create new board
    gameState.board = createBoard(rows, cols);

    // Clear history
    undoStack = [];
    redoStack = [];

    // Generate two starting tiles
    spawnTile();
    spawnTile();

    // Update display
    renderBoard();

    document.getElementById("message").textContent = "";

    renderLab();
}

document
    .getElementById("startBtn")
    .addEventListener("click", initGame);

function compress(line) {

    // Remove zeros
    let result = line.filter(n => n !== 0);

    // Fill remaining spaces with zeros
    while (result.length < line.length) {
        result.push(0);
    }

    return result;
}

function merge(line, createdMilestones) {

    let result = [...line];

    for (let i = 0; i < result.length - 1; i++) {

        if (
            result[i] !== 0 &&
            result[i] === result[i + 1]
        ) {

            result[i] *= 2;

            // Record milestone creation
            // if (MILESTONES.includes(result[i])) {
            //     createdMilestones.push(result[i]);
            // }

            result[i + 1] = 0;

            gameState.score += result[i];
        }
    }

    return result;
}

function processLine(line, createdMilestones) {

    let result = compress(line);

    result = merge(result, createdMilestones);

    result = compress(result);

    return result;
}

function move(direction) {

    if (isAnimating || gameState.gameOver) {
        return;
    }

    const createdMilestones = [];

    let newBoard = Array.from(
        { length: gameState.rows },
        () => Array(gameState.cols).fill(0)
    );

    // LEFT and RIGHT
    if (direction === "LEFT" ||
        direction === "RIGHT") {

        for (let r = 0; r < gameState.rows; r++) {

            let line = [...gameState.board[r]];

            if (direction === "RIGHT") {
                line.reverse();
            }

            let result = processLine(line, createdMilestones);

            if (direction === "RIGHT") {
                result.reverse();
            }

            newBoard[r] = result;
        }
    }

    // UP and DOWN
    else if (direction === "UP" ||
             direction === "DOWN") {

        for (let c = 0; c < gameState.cols; c++) {

            let line = [];

            for (let r = 0; r < gameState.rows; r++) {
                line.push(gameState.board[r][c]);
            }

            if (direction === "DOWN") {
                line.reverse();
            }

            let result = processLine(line, createdMilestones);

            if (direction === "DOWN") {
                result.reverse();
            }

            for (let r = 0; r < gameState.rows; r++) {
                newBoard[r][c] = result[r];
            }
        }
    }

    // Check whether board changed
    if (
        JSON.stringify(newBoard) ===
        JSON.stringify(gameState.board)
    ) {
        return;
    }

    saveHistory();

    // Update board
    gameState.board = newBoard;

    // Record milestones reached in this game
    for (const value of createdMilestones) {
        gameState.milestonesReached[value] = true;
    }

    // Record statistics
    // recordMove({
    //     createdMilestones: createdMilestones
    // });

    // Generate new tile
    spawnTile();

    checkGameOver();

    // Update display
    renderBoard();
}

document.addEventListener("keydown", function(event) {

    if (event.key === "ArrowLeft") {
        move("LEFT");
    }

    else if (event.key === "ArrowRight") {
        move("RIGHT");
    }

    else if (event.key === "ArrowUp") {
        move("UP");
    }

    else if (event.key === "ArrowDown") {
        move("DOWN");
    }

    if (event.key.startsWith("Arrow")) {
        event.preventDefault();
    }

});

function cloneState(state) {
    return structuredClone(state);
}

function saveHistory() {

    undoStack.push(cloneState(gameState));

    // New move invalidates redo history
    redoStack = [];
}

function undo() {

    if (undoStack.length === 0) {
        return;
    }

    // Save current state for redo
    redoStack.push(cloneState(gameState));

    // Restore previous state
    gameState = undoStack.pop();

    renderBoard();
}

function redo() {

    if (redoStack.length === 0) {
        return;
    }

    // Save current state for undo
    undoStack.push(cloneState(gameState));

    // Restore next state
    gameState = redoStack.pop();

    renderBoard();
}

document
    .getElementById("undoBtn")
    .addEventListener("click", undo);

document
    .getElementById("redoBtn")
    .addEventListener("click", redo);

function updateHistoryButtons() {

    document.getElementById("undoBtn").disabled =
        undoStack.length === 0;

    document.getElementById("redoBtn").disabled =
        redoStack.length === 0;
}

function hasAvailableMove() {

    const board = gameState.board;

    // Empty cell means a move is possible
    for (let r = 0; r < gameState.rows; r++) {
        for (let c = 0; c < gameState.cols; c++) {

            if (board[r][c] === 0) {
                return true;
            }

            // Check right neighbor
            if (
                c + 1 < gameState.cols &&
                board[r][c] === board[r][c + 1]
            ) {
                return true;
            }

            // Check bottom neighbor
            if (
                r + 1 < gameState.rows &&
                board[r][c] === board[r + 1][c]
            ) {
                return true;
            }
        }
    }

    return false;
}

function checkGameOver() {

    if (hasAvailableMove()) {
        return;
    }

    gameState.gameOver = true;

    if (!gameState.statsRecorded) {

        recordGameEnd(gameState.milestonesReached);

        recordGameEnd(gameState.milestonesReached);

        gameState.statsRecorded = true;

        renderLab();

        gameState.statsRecorded = true;
    }

    document.getElementById("message").textContent =
        "Game Over!";
}

function renderLab() {

    document.getElementById("totalGames").textContent =
        statistics.totalGames;

    const reached = MILESTONES.filter(
        value => statistics.milestones[value].gamesReached > 0
    );

    document.getElementById("bestMilestone").textContent =
        reached.length > 0
            ? Math.max(...reached)
            : "None";

    for (const value of MILESTONES) {

        const gamesReached =
            statistics.milestones[value].gamesReached;

        const rate = getAchievementRate(value);

        document.getElementById(`games-${value}`).textContent =
            `${gamesReached} / ${statistics.totalGames}`;

        document.getElementById(`rate-${value}`).textContent =
            `${rate.toFixed(1)}%`;

        document.getElementById(`bar-${value}`).style.width =
            `${rate}%`;
    }
}