const WIDTH = 8;
const HEIGHT = 8;

let level = {
    walls: [],
    boxes: [
        {x: 3, y: 2},
        {x: 4, y: 4}
    ],
    goals: [
        {x: 5, y: 2},
        {x: 5, y: 4}
    ],
    player: {x: 1, y: 1}
};

let initialLevel = JSON.parse(
    JSON.stringify(level)
);

let editing = false;
let selectedTool = "wall";

const board = document.getElementById("game-board");

function samePosition(a, b) {
    return a.x === b.x && a.y === b.y;
}

function containsPosition(array, pos) {
    return array.some(item => samePosition(item, pos));
}


function render() {

    board.innerHTML = "";

    for (let y = 0; y < HEIGHT; y++) {

        for (let x = 0; x < WIDTH; x++) {

            const pos = {x, y};

            const tile = document.createElement("div");

            tile.classList.add("tile", "floor");

            // Goal
            if (containsPosition(level.goals, pos)) {
                tile.classList.add("goal");
                tile.textContent = "◎";
            }

            // Wall
            if (containsPosition(level.walls, pos)) {
                tile.className = "tile wall";
                tile.textContent = "#";
            }

            // Box
            if (containsPosition(level.boxes, pos)) {

                if (containsPosition(level.goals, pos)) {
                    tile.className = "tile box-on-goal";
                } else {
                    tile.className = "tile box";
                }

                tile.textContent = "■";
            }

            // Player
            if (samePosition(level.player, pos)) {
                tile.className = "tile player";
                tile.textContent = "☺";
            }

            tile.dataset.x = x;
            tile.dataset.y = y;

            board.appendChild(tile);
        }
    }

    checkWin();
}

render();

const directions = {
    ArrowUp:    {x: 0, y: -1},
    ArrowDown:  {x: 0, y: 1},
    ArrowLeft:  {x: -1, y: 0},
    ArrowRight: {x: 1, y: 0},

    w: {x: 0, y: -1},
    s: {x: 0, y: 1},
    a: {x: -1, y: 0},
    d: {x: 1, y: 0}
};


function movePlayer(dx, dy) {

    if (editing) return;

    const next = {
        x: level.player.x + dx,
        y: level.player.y + dy
    };

    // Check boundaries
    if (
        next.x < 0 || next.x >= WIDTH ||
        next.y < 0 || next.y >= HEIGHT
    ) {
        return;
    }

    // Wall collision
    if (containsPosition(level.walls, next)) {
        return;
    }

    // Check box
    const boxIndex = level.boxes.findIndex(
        box => samePosition(box, next)
    );

    // If there is a box
    if (boxIndex !== -1) {

        const boxNext = {
            x: next.x + dx,
            y: next.y + dy
        };

        // Cannot push into wall
        if (containsPosition(level.walls, boxNext)) {
            return;
        }

        // Cannot push another box
        if (containsPosition(level.boxes, boxNext)) {
            return;
        }

        // Save history before changing state
        saveHistory();

        // Move box
        level.boxes[boxIndex] = boxNext;

    } else {

        saveHistory();
    }

    // Move player
    level.player = next;

    render();
}

document.addEventListener("keydown", event => {

    if (aiPlaying) return;

    const dir = directions[event.key];

    if (!dir) return;

    event.preventDefault();

    movePlayer(dir.x, dir.y);
});

let undoStack = [];
let redoStack = [];

function saveHistory() {

    undoStack.push(
        JSON.stringify(level)
    );

    redoStack = [];

    updateHistoryButtons();
}

function undo() {

    if (undoStack.length === 0) return;

    redoStack.push(
        JSON.stringify(level)
    );

    level = JSON.parse(
        undoStack.pop()
    );

    render();

    updateHistoryButtons();
}

function redo() {

    if (redoStack.length === 0) return;

    undoStack.push(
        JSON.stringify(level)
    );

    level = JSON.parse(
        redoStack.pop()
    );

    render();

    updateHistoryButtons();
}

document.getElementById("undo")
    .addEventListener("click", undo);

document.getElementById("redo")
    .addEventListener("click", redo);

function updateHistoryButtons() {

    document.getElementById("undo").disabled =
        undoStack.length === 0;

    document.getElementById("redo").disabled =
        redoStack.length === 0;
}


const tools = document.querySelectorAll(
    "#editor-tools button"
);

tools.forEach(button => {

    button.addEventListener("click", () => {

        selectedTool = button.dataset.tool;

        tools.forEach(item =>
            item.classList.remove("selected")
        );

        button.classList.add("selected");
    });

});


function editTile(x, y) {

    if (!editing) return;

    const pos = {x, y};

    saveHistory();

    // Remove existing objects at this position
    level.walls = level.walls.filter(
        item => !samePosition(item, pos)
    );

    level.boxes = level.boxes.filter(
        item => !samePosition(item, pos)
    );

    level.goals = level.goals.filter(
        item => !samePosition(item, pos)
    );

    if (samePosition(level.player, pos)) {
        level.player = null;
    }

    // Place selected object
    if (selectedTool === "wall") {

        level.walls.push(pos);

    } else if (selectedTool === "box") {

        level.boxes.push(pos);

    } else if (selectedTool === "goal") {

        level.goals.push(pos);

    } else if (selectedTool === "player") {

        level.player = pos;

    }

    // Floor means leave the position empty

    render();
}

let mouseDown = false;

board.addEventListener("mousedown", event => {

    const tile = event.target.closest(".tile");

    if (!tile) return;

    mouseDown = true;

    editTile(
        Number(tile.dataset.x),
        Number(tile.dataset.y)
    );
});

board.addEventListener("mouseover", event => {

    if (!mouseDown || !editing) return;

    const tile = event.target.closest(".tile");

    if (!tile) return;

    editTile(
        Number(tile.dataset.x),
        Number(tile.dataset.y)
    );
});

document.addEventListener("mouseup", () => {
    mouseDown = false;
});

const editorTools = document.getElementById(
    "editor-tools"
);

document.getElementById("edit-mode")
    .addEventListener("click", () => {

        editing = true;

        editorTools.style.display = "flex";

        document.getElementById("status")
            .textContent = "EDIT MODE";
    });

document.getElementById("start-game")
    .addEventListener("click", () => {

        if (!level.player) {
            alert("Please place a player first!");
            return;
        }

        editing = false;

        editorTools.style.display = "none";

        document.getElementById("status")
            .textContent = "PLAYING";

        render();
    });

document.getElementById("reset")
    .addEventListener("click", () => {

        saveHistory();

        level = JSON.parse(
            JSON.stringify(initialLevel)
        );

        render();
    });

function checkWin() {

    const won =
        level.goals.length > 0 &&
        level.goals.every(goal =>
            containsPosition(level.boxes, goal)
        );

    const message = document.getElementById("message");

    if (won && !editing) {

        message.textContent = "🎉 GAME WON!";

    } else {

        message.textContent = "";
    }
}


// ====================================
// AI Controller
// ====================================

let aiPlaying = false;
let aiTimer = null;

const aiDirectionMap = {
    ArrowUp:    {x: 0, y: -1},
    ArrowDown:  {x: 0, y: 1},
    ArrowLeft:  {x: -1, y: 0},
    ArrowRight: {x: 1, y: 0}
};


// Solve current level
function runAI() {

    if (editing) {
        alert("Exit edit mode first!");
        return;
    }

    stopAI();

    const result = solveSokoban(
        level,
        WIDTH,
        HEIGHT
    );

    if (result === "impossible") {

        document.getElementById("message")
            .textContent = "AI: IMPOSSIBLE";

        return;
    }

    console.log("AI solution:", result.path);
    console.log("Total moves:", result.cost);

    document.getElementById("message")
        .textContent =
        `AI found solution: ${result.cost} moves`;

    playAISolution(result.path);
}


// Execute solution
function playAISolution(path) {

    aiPlaying = true;

    let index = 0;

    aiTimer = setInterval(() => {

        if (index >= path.length) {

            stopAI();

            document.getElementById("message")
                .textContent = "🎉 AI FINISHED!";

            return;
        }

        const direction = aiDirectionMap[path[index]];

        if (!direction) {
            stopAI();
            return;
        }

        movePlayer(
            direction.x,
            direction.y
        );

        index++;

    }, 150);
}


// Stop AI
function stopAI() {

    if (aiTimer !== null) {

        clearInterval(aiTimer);
        aiTimer = null;
    }

    aiPlaying = false;
}


// Button events
document.getElementById("solve-ai")
    .addEventListener("click", runAI);

document.getElementById("stop-ai")
    .addEventListener("click", stopAI);


document.getElementById("generate-level")
    .addEventListener("click", () => {

        console.log("Generate button clicked!");

        stopAI();

        // Generate a new solvable level
        let newLevel = null;
  
        const difficulty = {
            easy: {
                boxes: 1,
                steps: 12,
                wallRate: 0.08
            },

            medium: {
                boxes: 2,
                steps: 25,
                wallRate: 0.12
            },

            hard: {
                boxes: 3,
                steps: 40,
                wallRate: 0.18
            },

            expert: {
                boxes: 4,
                steps: 45,
                wallRate: 0.18
            }
        };

        const selected = difficulty[
            document.getElementById("difficulty").value
        ];

        for (let attempt = 0; attempt < 100; attempt++) {

            newLevel = generateRandomLevel(
                WIDTH,
                HEIGHT,
                selected.boxes,
                selected.steps,
                selected.wallRate
            );

            if (newLevel !== null) {
                break;
            }
        }

        if (!newLevel) {
            alert("Failed to generate level!");
            return;
        }

        // Replace current level
        level = newLevel;

        // Exit editor
        editing = false;

        document.getElementById("editor-tools")
            .style.display = "none";

        document.getElementById("status")
            .textContent = "NEW GENERATED LEVEL";

        // Clear old history
        undoStack = [];
        redoStack = [];

        updateHistoryButtons();

        render();

        document.getElementById("message")
            .textContent = "New solvable level generated!";
    });

