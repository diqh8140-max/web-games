
class GraphAgent {
    static HAMILTON_SEARCH_LIMIT = 10000;
    static HAMILTON_THRESHOLD = 16;

    constructor() {
        this.reset();
    }

    reset() {
        this.hamiltonIndex = null;
        this.hamiltonSearchCount = 0;
        this.width = 0;
        this.height = 0;
    }

    // Convert pixel coordinates into grid coordinates
    toCell(pos, gridSize) {
        return {
            x: Math.round(pos.x / gridSize),
            y: Math.round(pos.y / gridSize)
        };
    }

    samePos(a, b) {
        return a.x === b.x && a.y === b.y;
    }

    posKey(pos) {
        return `${pos.x},${pos.y}`;
    }

    manhattanDist(a, b) {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    }

    opposite(d) {
        return { dx: -d.dx, dy: -d.dy };
    }

    // Four possible directions
    directions() {
        return [
            { dx: 0, dy: -1 },
            { dx: 0, dy: 1 },
            { dx: -1, dy: 0 },
            { dx: 1, dy: 0 }
        ];
    }

    shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    // Check whether a cell can be entered
    isReachable(pos, body, food, width, height) {
        if (
            pos.x < 0 || pos.x >= width ||
            pos.y < 0 || pos.y >= height
        ) {
            return false;
        }

        const key = this.posKey(pos);
        const tail = body[body.length - 1];

        // Empty cell, food, or current tail
        if (this.samePos(pos, food)) return true;
        if (this.samePos(pos, tail)) return true;

        return !body.some(segment =>
            this.posKey(segment) === key
        );
    }

    neighbors(pos, body, food, width, height, visited = new Set()) {
        const result = [];

        for (const direction of this.directions()) {
            const next = {
                x: pos.x + direction.dx,
                y: pos.y + direction.dy
            };

            const key = this.posKey(next);

            if (
                this.isReachable(next, body, food, width, height) &&
                !visited.has(key)
            ) {
                result.push({
                    direction,
                    pos: next
                });
            }
        }

        return this.shuffle(result);
    }

    // BFS shortest path
    shortestPath(dst, body, food, width, height) {
        const src = body[0];

        const queue = [{
            pos: src,
            path: []
        }];

        const visited = new Set([this.posKey(src)]);

        let index = 0;

        while (index < queue.length) {
            const current = queue[index++];

            if (this.samePos(current.pos, dst)) {
                return current.path;
            }

            const neighbors = this.neighbors(
                current.pos,
                body,
                food,
                width,
                height,
                visited
            );

            for (const neighbor of neighbors) {
                const key = this.posKey(neighbor.pos);

                visited.add(key);

                queue.push({
                    pos: neighbor.pos,
                    path: [
                        ...current.path,
                        neighbor.direction
                    ]
                });
            }
        }

        return [];
    }

    // Simulate the snake moving along a path
    simulatePath(body, path, food) {
        let result = body.map(p => ({ ...p }));

        for (const direction of path) {
            const head = result[0];

            const next = {
                x: head.x + direction.dx,
                y: head.y + direction.dy
            };

            result.unshift(next);

            if (!this.samePos(next, food)) {
                result.pop();
            }
        }

        return result;
    }

    // Count reachable cells
    numReachable(body, food, width, height) {
        let count = 0;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (
                    this.isReachable(
                        { x, y },
                        body,
                        food,
                        width,
                        height
                    )
                ) {
                    count++;
                }
            }
        }

        return count;
    }

    // Warnsdorff heuristic
    hamiltonHeuristic(pos, body, food, width, height, visited) {
        return this.neighbors(
            pos,
            body,
            food,
            width,
            height,
            visited
        ).length;
    }

    // Hamiltonian backtracking
    hamiltonBacktrack(
        current,
        dst,
        body,
        food,
        width,
        height,
        visited,
        path,
        targetLength
    ) {
        if (path.length === targetLength) {
            return this.samePos(current, dst);
        }

        if (
            this.hamiltonSearchCount >=
            GraphAgent.HAMILTON_SEARCH_LIMIT
        ) {
            return false;
        }

        this.hamiltonSearchCount++;

        const neighbors = this.neighbors(
            current,
            body,
            food,
            width,
            height,
            visited
        );

        neighbors.sort((a, b) =>
            this.hamiltonHeuristic(
                a.pos, body, food, width, height, visited
            ) -
            this.hamiltonHeuristic(
                b.pos, body, food, width, height, visited
            )
        );

        for (const neighbor of neighbors) {
            const key = this.posKey(neighbor.pos);

            if (
                this.samePos(neighbor.pos, dst) &&
                path.length < targetLength - 1
            ) {
                continue;
            }

            visited.add(key);
            path.push(neighbor.direction);

            if (
                this.hamiltonBacktrack(
                    neighbor.pos,
                    dst,
                    body,
                    food,
                    width,
                    height,
                    visited,
                    path,
                    targetLength
                )
            ) {
                return true;
            }

            path.pop();
            visited.delete(key);
        }

        return false;
    }

    hamiltonPath(dst, body, food, width, height) {
        this.hamiltonSearchCount = 0;

        const visited = new Set([this.posKey(body[0])]);
        const path = [];

        const targetLength = this.numReachable(
            body, food, width, height
        );

        if (
            this.hamiltonBacktrack(
                body[0],
                dst,
                body,
                food,
                width,
                height,
                visited,
                path,
                targetLength
            )
        ) {
            return path;
        }

        return [];
    }

    buildHamiltonIndex(path, body, width, height) {
        this.hamiltonIndex = Array.from(
            { length: height },
            () => Array(width).fill(0)
        );

        let current = body[0];
        let value = width * height;

        for (const direction of path) {
            current = {
                x: current.x + direction.dx,
                y: current.y + direction.dy
            };

            this.hamiltonIndex[current.y][current.x] = value;
            value--;
        }
    }

    hamiltonDirection(neighbors, head, width, height) {
        const headIndex =
            this.hamiltonIndex[head.y][head.x];

        const targetIndex =
            headIndex > 1 ? headIndex - 1 : width * height;

        for (const neighbor of neighbors) {
            if (
                this.hamiltonIndex[neighbor.pos.y][neighbor.pos.x] ===
                targetIndex
            ) {
                return neighbor.direction;
            }
        }

        // Index may no longer match the current body
        this.hamiltonIndex = null;
        return null;
    }

    // Make a path longer by moving around safe cells
    longerPath(dst, body, food, width, height) {
        const shortest = this.shortestPath(
            dst, body, food, width, height
        );

        const longest = [];
        let current = body[0];

        for (const direction of shortest) {
            const next = {
                x: current.x + direction.dx,
                y: current.y + direction.dy
            };

            const testDirections =
                direction.dx === 0
                    ? [
                        { dx: -1, dy: 0 },
                        { dx: 1, dy: 0 }
                    ]
                    : [
                        { dx: 0, dy: -1 },
                        { dx: 0, dy: 1 }
                    ];

            let extended = false;

            for (const test of testDirections) {
                const currentExtended = {
                    x: current.x + test.dx,
                    y: current.y + test.dy
                };

                const nextExtended = {
                    x: next.x + test.dx,
                    y: next.y + test.dy
                };

                const currentSafe =
                    this.isReachable(
                        currentExtended,
                        body, food, width, height
                    ) &&
                    !this.samePos(currentExtended, food);

                const nextSafe =
                    this.isReachable(
                        nextExtended,
                        body, food, width, height
                    );

                // The second-last body cell becomes the new tail
                const secondLast = body[1];

                const nextSafeWithTail =
                    nextSafe ||
                    this.samePos(nextExtended, secondLast);

                if (currentSafe && nextSafeWithTail) {
                    longest.push(test);
                    longest.push(direction);
                    longest.push(this.opposite(test));

                    extended = true;
                    break;
                }
            }

            if (!extended) {
                longest.push(direction);
            }

            current = next;
        }

        return longest;
    }

    nextDirection(snake, foodPixel, width, height, gridSize) {
        const body = snake.map(pos =>
            this.toCell(pos, gridSize)
        );

        const food = this.toCell(foodPixel, gridSize);

        // Reset when board dimensions change
        if (this.width !== width || this.height !== height) {
            this.reset();
            this.width = width;
            this.height = height;
        }

        const neighbors = this.neighbors(
            body[0], body, food, width, height
        );

        if (neighbors.length === 0) {
            return null;
        }

        // Follow existing Hamiltonian cycle
        if (this.hamiltonIndex) {
            const direction = this.hamiltonDirection(
                neighbors, body[0], width, height
            );

            if (direction) return direction;
        }

        // Try building a Hamiltonian path
        if (body.length >= GraphAgent.HAMILTON_THRESHOLD) {
            const path = this.hamiltonPath(
                body[body.length - 1],
                body,
                food,
                width,
                height
            );

            if (path.length > 0) {
                this.buildHamiltonIndex(
                    path, body, width, height
                );

                const direction = this.hamiltonDirection(
                    neighbors, body[0], width, height
                );

                if (direction) return direction;
            }
        }

        // Try shortest path to food
        const pathToFood = this.shortestPath(
            food, body, food, width, height
        );

        if (pathToFood.length > 0) {
            const simulated = this.simulatePath(
                body, pathToFood, food
            );

            if (simulated.length === width * height) {
                return pathToFood[0];
            }

            const pathToTail = this.shortestPath(
                simulated[simulated.length - 1],
                simulated,
                food,
                width,
                height
            );

            if (pathToTail.length > 0) {
                return pathToFood[0];
            }
        }

        // No safe path to food: follow tail
        const pathToTail = this.longerPath(
            body[body.length - 1],
            body,
            food,
            width,
            height
        );

        if (pathToTail.length > 0) {
            return pathToTail[0];
        }

        // Last resort: move away from food
        neighbors.sort((a, b) =>
            this.manhattanDist(b.pos, food) -
            this.manhattanDist(a.pos, food)
        );

        return neighbors[0].direction;
    }
}

// One persistent AI agent
const aiSnake = new GraphAgent();

function aiDecision(snake, food, width, height, gridSize) {
    if (!food) return null;

    return aiSnake.nextDirection(
        snake, food, width, height, gridSize
    );
}
