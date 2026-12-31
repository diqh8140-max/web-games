
// ===================================
// 2048 Board Engine
// ===================================

export const ACTIONS = [
    "LEFT",
    "RIGHT",
    "UP",
    "DOWN"
];

export const MILESTONES = [
    2048,
    4096,
    8192,
    16384,
    32768,
    65536
];


// ===================================
// Create Board
// ===================================

export function createBoard(rows, cols) {

    return Array.from(
        { length: rows },
        () => Array(cols).fill(0)
    );

}


// ===================================
// Process One Line
// ===================================

export function processLine(line) {

    let result = line.filter(n => n !== 0);

    let scoreGain = 0;

    let createdMilestones = [];

    // Merge
    for (let i = 0; i < result.length - 1; i++) {

        if (result[i] === result[i + 1]) {

            result[i] *= 2;

            scoreGain += result[i];

            if (MILESTONES.includes(result[i])) {
                createdMilestones.push(result[i]);
            }

            result[i + 1] = 0;

        }

    }

    // Compress again
    result = result.filter(n => n !== 0);

    // Fill zeros
    while (result.length < line.length) {
        result.push(0);
    }

    return {
        line: result,
        scoreGain,
        createdMilestones
    };

}


// ===================================
// Move Board
// ===================================

export function moveBoard(board, direction) {

    const rows = board.length;
    const cols = board[0].length;

    let newBoard = createBoard(rows, cols);

    let scoreGain = 0;

    let createdMilestones = [];

    // LEFT / RIGHT
    if (
        direction === "LEFT" ||
        direction === "RIGHT"
    ) {

        for (let r = 0; r < rows; r++) {

            let line = [...board[r]];

            if (direction === "RIGHT") {
                line.reverse();
            }

            let result = processLine(line);

            if (direction === "RIGHT") {
                result.line.reverse();
            }

            newBoard[r] = result.line;

            scoreGain += result.scoreGain;

            createdMilestones.push(
                ...result.createdMilestones
            );

        }

    }

    // UP / DOWN
    else if (
        direction === "UP" ||
        direction === "DOWN"
    ) {

        for (let c = 0; c < cols; c++) {

            let line = [];

            for (let r = 0; r < rows; r++) {
                line.push(board[r][c]);
            }

            if (direction === "DOWN") {
                line.reverse();
            }

            let result = processLine(line);

            if (direction === "DOWN") {
                result.line.reverse();
            }

            for (let r = 0; r < rows; r++) {
                newBoard[r][c] = result.line[r];
            }

            scoreGain += result.scoreGain;

            createdMilestones.push(
                ...result.createdMilestones
            );

        }

    }

    else {
        throw new Error("Invalid direction");
    }

    // Check movement
    const moved = newBoard.some(
        (row, r) =>
            row.some(
                (value, c) =>
                    value !== board[r][c]
            )
    );

    return {
        board: newBoard,
        moved,
        scoreGain,
        createdMilestones
    };

}


// ===================================
// Legal Actions
// ===================================

export function getLegalActions(board) {

    return ACTIONS.filter(direction => {

        return moveBoard(board, direction).moved;

    });

}


// ===================================
// Random Tile
// ===================================

export function addRandomTile(
    board,
    random = Math.random
) {

    let newBoard = board.map(row => [...row]);

    let emptyCells = [];

    for (let r = 0; r < newBoard.length; r++) {

        for (let c = 0; c < newBoard[0].length; c++) {

            if (newBoard[r][c] === 0) {
                emptyCells.push([r, c]);
            }

        }

    }

    if (emptyCells.length === 0) {

        return {
            board: newBoard,
            tile: null
        };

    }

    const index = Math.floor(
        random() * emptyCells.length
    );

    const [r, c] = emptyCells[index];

    const value = random() < 0.9 ? 2 : 4;

    newBoard[r][c] = value;

    return {
        board: newBoard,
        tile: {
            row: r,
            col: c,
            value
        }
    };

}
