
/*
    Sokoban Solver

    Algorithm:
    1. Reverse BFS from goals
    2. Dead square detection
    3. Bipartite matching
    4. Player BFS navigation
    5. Dijkstra over push states

    Input:
    {
        walls: [{x,y}],
        boxes: [{x,y}],
        goals: [{x,y}],
        player: {x,y}
    }

    Output:
    {
        path: ["ArrowRight", ...],
        cost: number
    }

    Or:
    "impossible"
*/

function solveSokoban(level, WIDTH, HEIGHT) {

    const directions = [
        {dx: 0, dy: -1, key: "ArrowUp"},
        {dx: 0, dy: 1, key: "ArrowDown"},
        {dx: -1, dy: 0, key: "ArrowLeft"},
        {dx: 1, dy: 0, key: "ArrowRight"}
    ];

    // --------------------------------
    // Basic utilities
    // --------------------------------

    function pos(x, y) {
        return `${x},${y}`;
    }

    function same(a, b) {
        return a.x === b.x && a.y === b.y;
    }

    function inside(x, y) {
        return (
            x >= 0 && x < WIDTH &&
            y >= 0 && y < HEIGHT
        );
    }

    const walls = new Set(
        level.walls.map(p => pos(p.x, p.y))
    );

    const goals = level.goals.map(
        p => ({x: p.x, y: p.y})
    );

    const goalSet = new Set(
        goals.map(p => pos(p.x, p.y))
    );

    function isFree(x, y) {
        return inside(x, y) &&
               !walls.has(pos(x, y));
    }

    function normalizeBoxes(boxes) {
        return boxes
            .map(b => ({x: b.x, y: b.y}))
            .sort((a, b) =>
                a.y - b.y || a.x - b.x
            );
    }

    function stateKey(player, boxes) {

        return (
            pos(player.x, player.y) +
            "|" +
            normalizeBoxes(boxes)
                .map(b => pos(b.x, b.y))
                .join(";")
        );
    }

    // --------------------------------
    // Validate initial state
    // --------------------------------

    if (
        !level.player ||
        goals.length === 0 ||
        goals.length > level.boxes.length
    ) {
        return "impossible";
    }

    const initialPlayer = {
        x: level.player.x,
        y: level.player.y
    };

    const initialBoxes = normalizeBoxes(level.boxes);

    if (!isFree(initialPlayer.x, initialPlayer.y)) {
        return "impossible";
    }

    if (
        walls.has(pos(initialPlayer.x, initialPlayer.y))
    ) {
        return "impossible";
    }

    const initialBoxSet = new Set(
        initialBoxes.map(b => pos(b.x, b.y))
    );

    if (
        initialBoxSet.size !== initialBoxes.length ||
        initialBoxSet.has(pos(initialPlayer.x, initialPlayer.y))
    ) {
        return "impossible";
    }

    // --------------------------------
    // 1. Reverse BFS from every goal
    // --------------------------------

    const reverseReach = [];

    for (const goal of goals) {

        const visited = new Set([
            pos(goal.x, goal.y)
        ]);

        const queue = [goal];
        let head = 0;

        while (head < queue.length) {

            const current = queue[head++];

            for (const d of directions) {

                // Reverse a push:
                // Previous box position
                const px = current.x - d.dx;
                const py = current.y - d.dy;

                // Player must stand behind previous box
                const standX = px - d.dx;
                const standY = py - d.dy;

                if (!isFree(px, py)) continue;
                if (!isFree(standX, standY)) continue;

                const k = pos(px, py);

                if (visited.has(k)) continue;

                visited.add(k);

                queue.push({
                    x: px,
                    y: py
                });
            }
        }

        reverseReach.push(visited);
    }

    // --------------------------------
    // 2. Dead square detection
    // --------------------------------

    const usefulSquares = new Set();

    for (const reachable of reverseReach) {

        for (const square of reachable) {
            usefulSquares.add(square);
        }
    }

    function hasDeadBox(boxes) {

        for (const box of boxes) {

            const k = pos(box.x, box.y);

            if (goalSet.has(k)) continue;

            if (!usefulSquares.has(k)) {
                return true;
            }
        }

        return false;
    }

    // --------------------------------
    // 3. Bipartite matching
    // --------------------------------

    function hasFullMatching(boxes) {

        const matched = Array(goals.length).fill(-1);

        function augment(boxIndex, visited) {

            const box = boxes[boxIndex];
            const boxKey = pos(box.x, box.y);

            for (let g = 0; g < goals.length; g++) {

                if (visited[g]) continue;

                if (!reverseReach[g].has(boxKey)) {
                    continue;
                }

                visited[g] = true;

                if (
                    matched[g] === -1 ||
                    augment(matched[g], visited)
                ) {

                    matched[g] = boxIndex;
                    return true;
                }
            }

            return false;
        }

        for (let i = 0; i < boxes.length; i++) {

            if (
                !augment(
                    i,
                    Array(goals.length).fill(false)
                )
            ) {
                return false;
            }
        }

        return true;
    }

    // --------------------------------
    // 4. Player BFS
    // --------------------------------

    function getReachable(player, boxes) {

        const blocked = new Set(
            boxes.map(b => pos(b.x, b.y))
        );

        const visited = new Set([
            pos(player.x, player.y)
        ]);

        const queue = [{
            x: player.x,
            y: player.y,
            path: []
        }];

        let head = 0;

        while (head < queue.length) {

            const current = queue[head++];

            for (const d of directions) {

                const nx = current.x + d.dx;
                const ny = current.y + d.dy;

                const k = pos(nx, ny);

                if (!isFree(nx, ny)) continue;
                if (blocked.has(k)) continue;
                if (visited.has(k)) continue;

                visited.add(k);

                queue.push({
                    x: nx,
                    y: ny,
                    path: [
                        ...current.path,
                        d.key
                    ]
                });
            }
        }

        return {
            visited,
            queue
        };
    }

    // --------------------------------
    // 5. Binary min heap
    // --------------------------------

    class MinHeap {

        constructor() {
            this.data = [];
        }

        push(item) {

            const a = this.data;

            a.push(item);

            let i = a.length - 1;

            while (i > 0) {

                const p = Math.floor((i - 1) / 2);

                if (a[p].cost <= a[i].cost) break;

                [a[p], a[i]] = [a[i], a[p]];

                i = p;
            }
        }

        pop() {

            const a = this.data;

            if (a.length === 0) return null;

            const result = a[0];
            const last = a.pop();

            if (a.length > 0) {

                a[0] = last;

                let i = 0;

                while (true) {

                    let smallest = i;

                    const left = i * 2 + 1;
                    const right = i * 2 + 2;

                    if (
                        left < a.length &&
                        a[left].cost < a[smallest].cost
                    ) {
                        smallest = left;
                    }

                    if (
                        right < a.length &&
                        a[right].cost < a[smallest].cost
                    ) {
                        smallest = right;
                    }

                    if (smallest === i) break;

                    [a[i], a[smallest]] =
                        [a[smallest], a[i]];

                    i = smallest;
                }
            }

            return result;
        }

        get size() {
            return this.data.length;
        }
    }

    // --------------------------------
    // 6. Win condition
    // --------------------------------

    function isWin(boxes) {

        return goals.every(goal =>
            boxes.some(box => same(box, goal))
        );
    }

    // --------------------------------
    // 7. Dijkstra
    // --------------------------------

    const heap = new MinHeap();

    const start = {
        player: initialPlayer,
        boxes: initialBoxes,
        path: [],
        cost: 0
    };

    heap.push(start);

    const bestCost = new Map();

    bestCost.set(
        stateKey(start.player, start.boxes),
        0
    );

    while (heap.size > 0) {

        const current = heap.pop();

        const currentKey = stateKey(
            current.player,
            current.boxes
        );

        if (
            current.cost !== bestCost.get(currentKey)
        ) {
            continue;
        }

        // Victory
        if (isWin(current.boxes)) {

            return {
                path: current.path,
                cost: current.cost
            };
        }

        // Matching and deadlock pruning
        if (hasDeadBox(current.boxes)) {
            continue;
        }

        if (!hasFullMatching(current.boxes)) {
            continue;
        }

        // Calculate all reachable player positions
        const reachable = getReachable(
            current.player,
            current.boxes
        );

        const blocked = new Set(
            current.boxes.map(b => pos(b.x, b.y))
        );

        // Try pushing every box in every direction
        for (let i = 0; i < current.boxes.length; i++) {

            const box = current.boxes[i];

            for (const d of directions) {

                // Player standing position
                const standX = box.x - d.dx;
                const standY = box.y - d.dy;

                // New box position
                const nextBoxX = box.x + d.dx;
                const nextBoxY = box.y + d.dy;

                if (!reachable.visited.has(
                    pos(standX, standY)
                )) {
                    continue;
                }

                if (!isFree(nextBoxX, nextBoxY)) {
                    continue;
                }

                if (blocked.has(
                    pos(nextBoxX, nextBoxY)
                )) {
                    continue;
                }

                // Find actual shortest walking route
                const walkNode = reachable.queue.find(
                    node =>
                        node.x === standX &&
                        node.y === standY
                );

                if (!walkNode) continue;

                const walkPath = walkNode.path;

                // Move player into the box's old position
                const nextPlayer = {
                    x: box.x,
                    y: box.y
                };

                const nextBoxes = current.boxes.map(
                    (b, index) =>
                        index === i
                            ? {
                                x: nextBoxX,
                                y: nextBoxY
                              }
                            : b
                );

                const sortedBoxes = normalizeBoxes(nextBoxes);

                const nextPath = [
                    ...current.path,
                    ...walkPath,
                    d.key
                ];

                const nextCost =
                    current.cost +
                    walkPath.length +
                    1;

                const nextKey = stateKey(
                    nextPlayer,
                    sortedBoxes
                );

                const previousCost = bestCost.get(nextKey);

                if (
                    previousCost !== undefined &&
                    nextCost >= previousCost
                ) {
                    continue;
                }

                bestCost.set(nextKey, nextCost);

                heap.push({
                    player: nextPlayer,
                    boxes: sortedBoxes,
                    path: nextPath,
                    cost: nextCost
                });
            }
        }
    }

    return "impossible";
}


// ====================================
// Random Solvable Level Generator
// ====================================


function generateRandomLevel(
    WIDTH,
    HEIGHT,
    boxCount = 3,
    scrambleMoves = 30,
    wallRate = 0.15
) {
    if (WIDTH < 6 || HEIGHT < 6) return null;

    const directions = [
        {dx: 0, dy: -1},
        {dx: 0, dy: 1},
        {dx: -1, dy: 0},
        {dx: 1, dy: 0}
    ];

    const key = p => `${p.x},${p.y}`;

    const same = (a, b) =>
        a.x === b.x && a.y === b.y;

    const inside = (x, y) =>
        x >= 1 && x < WIDTH - 1 &&
        y >= 1 && y < HEIGHT - 1;

    function shuffle(array) {
        const result = [...array];

        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }

        return result;
    }

    // 1. Create interior positions
    const positions = [];

    for (let y = 1; y < HEIGHT - 1; y++) {
        for (let x = 1; x < WIDTH - 1; x++) {
            positions.push({x, y});
        }
    }

    // 2. Random internal walls
    const shuffledPositions = shuffle(positions);

    const wallCount = Math.floor(
        positions.length * wallRate
    );

    const internalWalls = shuffledPositions.slice(
        0,
        wallCount
    );

    const wallSet = new Set(
        internalWalls.map(key)
    );

    // 3. Check whether all remaining floor tiles are connected
    const floors = positions.filter(
        p => !wallSet.has(key(p))
    );

    if (floors.length < boxCount * 3 + 5) {
        return null;
    }

    const visited = new Set([key(floors[0])]);
    const queue = [floors[0]];

    for (let i = 0; i < queue.length; i++) {
        const current = queue[i];

        for (const d of directions) {
            const next = {
                x: current.x + d.dx,
                y: current.y + d.dy
            };

            const k = key(next);

            if (!inside(next.x, next.y)) continue;
            if (wallSet.has(k)) continue;
            if (visited.has(k)) continue;

            visited.add(k);
            queue.push(next);
        }
    }

    if (visited.size !== floors.length) {
        return null;
    }

    // 4. Choose goals and player
    const available = shuffle(floors);

    const goals = available
        .slice(0, boxCount)
        .map(p => ({...p}));

    const boxes = goals.map(p => ({...p}));

    let player = {...available[boxCount]};

    // 5. Find player reachable positions
    function reachablePositions(player, boxes) {
        const blocked = new Set(boxes.map(key));

        const seen = new Set([key(player)]);
        const queue = [{...player}];

        for (let i = 0; i < queue.length; i++) {
            const current = queue[i];

            for (const d of directions) {
                const next = {
                    x: current.x + d.dx,
                    y: current.y + d.dy
                };

                const k = key(next);

                if (!inside(next.x, next.y)) continue;
                if (wallSet.has(k)) continue;
                if (blocked.has(k)) continue;
                if (seen.has(k)) continue;

                seen.add(k);
                queue.push(next);
            }
        }

        return seen;
    }

    // 6. Reverse scrambling
    let successfulMoves = 0;

    const seenStates = new Set();

    function stateSignature() {
        const sorted = boxes
            .map(key)
            .sort()
            .join(";");

        return `${key(player)}|${sorted}`;
    }

    seenStates.add(stateSignature());

    const maxAttempts = scrambleMoves * 5;

    for (
        let attempt = 0;
        attempt < maxAttempts &&
        successfulMoves < scrambleMoves;
        attempt++
    ) {
        const reachable = reachablePositions(
            player,
            boxes
        );

        const candidates = [];

        for (let i = 0; i < boxes.length; i++) {
            const box = boxes[i];

            for (const d of directions) {
                const previousBox = {
                    x: box.x - d.dx,
                    y: box.y - d.dy
                };

                const previousPlayer = {
                    x: box.x - 2 * d.dx,
                    y: box.y - 2 * d.dy
                };

                if (!reachable.has(key(previousBox))) {
                    continue;
                }

                if (
                    !inside(
                        previousPlayer.x,
                        previousPlayer.y
                    )
                ) {
                    continue;
                }

                if (wallSet.has(key(previousPlayer))) {
                    continue;
                }

                const occupied = boxes.some(
                    (other, index) =>
                        index !== i &&
                        (
                            same(other, previousBox) ||
                            same(other, previousPlayer)
                        )
                );

                if (occupied) continue;

                const nextBoxes = boxes.map(
                    (b, index) =>
                        index === i
                            ? previousBox
                            : b
                );

                const oldBoxes = boxes.slice();

                boxes[i] = previousBox;
                const oldPlayer = player;
                player = previousPlayer;

                const signature = stateSignature();

                boxes.splice(0, boxes.length, ...oldBoxes);
                player = oldPlayer;

                if (seenStates.has(signature)) {
                    continue;
                }

                candidates.push({
                    index: i,
                    previousBox,
                    previousPlayer,
                    signature
                });
            }
        }

        if (candidates.length === 0) break;

        const choice = candidates[
            Math.floor(Math.random() * candidates.length)
        ];

        boxes[choice.index] = choice.previousBox;
        player = choice.previousPlayer;

        seenStates.add(choice.signature);
        successfulMoves++;
    }

    // 7. Reject insufficiently scrambled levels
    const displacedBoxes = boxes.filter(
        box => !goals.some(goal => same(box, goal))
    ).length;

    const minimumMoves = Math.ceil(scrambleMoves * 0.6);
    const minimumDisplaced = Math.ceil(boxCount / 2);

    if (
        successfulMoves < minimumMoves ||
        displacedBoxes < minimumDisplaced
    ) {
        return null;
    }

    // 8. Build complete wall list
    const walls = [];

    for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
            if (
                x === 0 || x === WIDTH - 1 ||
                y === 0 || y === HEIGHT - 1
            ) {
                walls.push({x, y});
            }
        }
    }

    walls.push(...internalWalls);

    return {
        walls,
        boxes,
        goals,
        player
    };
}
