class Sprite {

    constructor(x, y, width, height, color) {

        this.x = x;
        this.y = y;

        this.width = width;
        this.height = height;

        this.color = color;
    }

    draw(ctx, camera) {

        ctx.fillStyle = this.color;

        ctx.fillRect(
            this.x - camera.x,
            this.y - camera.y,
            this.width,
            this.height
        );
    }
}

class Camera {

    constructor(width, height, worldWidth, worldHeight) {

        this.x = 0;
        this.y = 0;

        this.width = width;
        this.height = height;

        this.worldWidth = worldWidth;
        this.worldHeight = worldHeight;
    }

    update(target) {

        // Follow player
        this.x = target.x - this.width / 2;

        this.y = target.y - this.height / 2;

        // Horizontal boundary
        this.x = Math.max(
            0,
            Math.min(
                this.x,
                this.worldWidth - this.width
            )
        );

        // Vertical boundary
        this.y = Math.max(
            0,
            Math.min(
                this.y,
                this.worldHeight - this.height
            )
        );
    }
}

class Player extends Sprite {

    constructor(x, y) {

        super(x, y, 40, 50, "red");

        // Horizontal physics
        this.vx = 0;

        this.acceleration = 0.5;
        this.maxSpeed = 5;

        this.friction = 0.85;

        // Vertical physics
        this.vy = 0;

        this.gravity = 0.5;
        this.jumpPower = 12;

        this.onGround = false;

        // Ability
        this.sprinting = false;

        this.direction = 1;
    }

    update(keys) {

        this.previousX=this.x;
        this.previousY=this.y;

        this.updateMovement(keys);

        this.updateGravity();

    }

    updateMovement(keys) {

        let input = 0;

        if (keys["ArrowRight"]) input++;

        if (keys["ArrowLeft"]) input--;

        // Sprint
        if (keys["z"] || keys["Z"]) {

            this.maxSpeed = 10;
            this.acceleration = 0.8;

        } else {

            this.maxSpeed = 5;
            this.acceleration = 0.5;

        }

        // Acceleration
        if (input !== 0) {

            this.vx += input * this.acceleration;

            this.direction = input;

        } else {

            this.vx *= this.friction;

        }

        // Speed limit
        this.vx = Math.max(
            -this.maxSpeed,
            Math.min(this.vx, this.maxSpeed)
        );

        if (Math.abs(this.vx) < 0.05) {
            this.vx = 0;
        }

        this.x += this.vx;

    }

    updateGravity() {

        this.vy += this.gravity;

        this.y += this.vy;

    }

    jump(sprinting = false) {

        if (!this.onGround) return;

        // Target jump height in pixels
        const jumpHeight = sprinting ? 5 * 40 : 4 * 40;

        // Calculate initial velocity for the target height
        this.jumpPower =
            Math.sqrt(2 * this.gravity * jumpHeight)
            + this.gravity / 2;

        this.vy = -this.jumpPower;

        this.onGround = false;
    }

}

class Collision {

    static resolvePlayer(player, tiles, worldWidth) {

        player.onGround = false;

        // 1. Resolve vertical collision first
        for (const tile of tiles) {

            const left = player.x;
            const right = player.x + player.width;

            const top = player.y;
            const bottom = player.y + player.height;

            const previousTop = player.previousY;
            const previousBottom =
                player.previousY + player.height;

            const pLeft = tile.x;
            const pRight = tile.x + tile.width;

            const pTop = tile.y;
            const pBottom = tile.y + tile.height;

            const overlapX =
                right > pLeft && left < pRight;

            if (!overlapX) continue;

            // Landing
            if (
                previousBottom <= pTop &&
                bottom >= pTop &&
                player.vy >= 0
            ) {

                player.y = pTop - player.height;

                player.vy = 0;

                player.onGround = true;
            }

            // Hitting ceiling
           else if (
                previousTop >= pBottom &&
                top <= pBottom &&
                player.vy < 0
            ) {

                player.y = pBottom;

                player.vy = 0;

                // Hit question block from below
                if (tile.type === "?") {
                    tile.hit();
                }
            }
        }

        // 2. Resolve horizontal collision
        // Recalculate overlapY AFTER vertical correction

        for (const tile of tiles) {

            const left = player.x;
            const right = player.x + player.width;

            const top = player.y;
            const bottom = player.y + player.height;

            const previousLeft = player.previousX;
            const previousRight =
                player.previousX + player.width;

            const pLeft = tile.x;
            const pRight = tile.x + tile.width;

            const pTop = tile.y;
            const pBottom = tile.y + tile.height;

            const overlapY =
                bottom > pTop && top < pBottom;

            if (!overlapY) continue;

            // Hit wall from left
            if (
                previousRight <= pLeft &&
                right >= pLeft &&
                player.vx > 0
            ) {

                player.x = pLeft - player.width;
                player.vx = 0;
            }

            // Hit wall from right
            else if (
                previousLeft >= pRight &&
                left <= pRight &&
                player.vx < 0
            ) {

                player.x = pRight;
                player.vx = 0;
            }
        }

        // 3. World boundaries

        if (player.x < 0) {

            player.x = 0;
            player.vx = 0;
        }

        if (player.x + player.width > worldWidth) {

            player.x = worldWidth - player.width;
            player.vx = 0;
        }
    }
}

class TimeRewind {

    constructor(player, camera, map) {

        this.player = player;
        this.camera = camera;
        this.map = map;

        this.history = [];
        this.maxHistory = 600;

        this.rewoundFrames = 0;
    }

    record() {

        const snapshot = {

            // Player position
            x: this.player.x,
            y: this.player.y,

            // Previous position
            previousX: this.player.previousX,
            previousY: this.player.previousY,

            // Velocity
            vx: this.player.vx,
            vy: this.player.vy,

            // Player state
            onGround: this.player.onGround,
            direction: this.player.direction,

            // Camera
            cameraX: this.camera.x,
            cameraY: this.camera.y,

            // Map tile states
            tiles: this.map.tiles.map(tile => ({

                type: tile.type,
                color: tile.color,

                bumpOffset: tile.bumpOffset,
                bumpFrames: tile.bumpFrames

            }))
        };

        this.history.push(snapshot);

        if (this.history.length > this.maxHistory) {
            this.history.shift();
        }
    }

    rewind() {

        if (this.history.length <= 1) {
            return;
        }

        // Remove current future frame
        this.history.pop();

        this.rewoundFrames++;

        const state =
            this.history[this.history.length - 1];

        // Restore player
        this.player.x = state.x;
        this.player.y = state.y;

        this.player.previousX = state.previousX;
        this.player.previousY = state.previousY;

        this.player.vx = state.vx;
        this.player.vy = state.vy;

        this.player.onGround = state.onGround;
        this.player.direction = state.direction;

        // Restore camera
        this.camera.x = state.cameraX;
        this.camera.y = state.cameraY;

        // Restore map
        for (let i = 0; i < this.map.tiles.length; i++) {

            const tile = this.map.tiles[i];
            const saved = state.tiles[i];

            tile.type = saved.type;
            tile.color = saved.color;

            tile.bumpOffset = saved.bumpOffset;
            tile.bumpFrames = saved.bumpFrames;
        }
    }
}

class Game {

    constructor(canvas) {

        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");

        const level = [

            "..............................",
            "..............................",
            "..............................",
            ".......BBB?...................",
            "..............................",
            "..............................",
            "....E.........................",
            "##############################"

        ];

        this.map = new TileMap(level, 40);

        this.worldWidth = this.map.cols * 40;
        this.worldHeight = this.map.rows * 40;

        // Input
        this.keys = {};

        this.setupInput();

        // Create objects
        this.player = new Player(100, 180);

        this.camera = new Camera(
            canvas.width,
            canvas.height,
            this.worldWidth,
            this.worldHeight
        );

        this.running = false;

        this.rewind = new TimeRewind(
            this.player,
            this.camera,
            this.map
        );

        this.rewind.record();
    }

    setupInput() {

        window.addEventListener("keydown", e => {

            this.keys[e.key] = true;

            // Prevent browser scrolling
            if ([
                "ArrowLeft",
                "ArrowRight",
                "ArrowUp",
                "ArrowDown",
                " "
            ].includes(e.key)) {
                e.preventDefault();
            }

            // Ignore repeated keydown events
            if (e.repeat) return;

            // Jump
            if (e.key === " ") {

                const sprinting =
                    this.keys["z"] || this.keys["Z"];

                this.player.jump(sprinting);
            }
        });

        window.addEventListener("keyup", e => {

            this.keys[e.key] = false;
        });
    }

    update() {

        // Rewind mode
        if (this.keys["Shift"]) {

            this.rewind.rewind();

            return;
        }

        // Normal game mode
        this.player.update(this.keys);

        Collision.resolvePlayer(
            this.player,
            this.map.tiles,
            this.worldWidth
        );

        this.camera.update(this.player);

        this.map.update();

        // Save complete game state
        this.rewind.record();
    }

    draw() {

        const ctx = this.ctx;

        ctx.clearRect(
            0,
            0,
            this.canvas.width,
            this.canvas.height
        );

        ctx.fillStyle = "#87CEEB";

        ctx.fillRect(
            0,
            0,
            this.canvas.width,
            this.canvas.height
        );

        // Draw map
        this.map.draw(ctx, this.camera);

        // Draw player
        this.player.draw(ctx, this.camera);
    

        // Debug information
        ctx.fillStyle = "black";

        ctx.font = "16px Arial";

        ctx.fillText(
            `Player X: ${Math.round(this.player.x)}`,
            20,
            30
        );

        ctx.fillText(
            `Camera X: ${Math.round(this.camera.x)}`,
            20,
            55
        );

        ctx.fillText(
            `Velocity: ${this.player.vx.toFixed(2)}`,
            20,
            80
        );

        ctx.fillText(
            `Player Y: ${Math.round(this.player.y)}`,
            20,
            105
        );

        ctx.fillText(
            `History: ${this.rewind.history.length}`,
            20,
            130
        );

        ctx.fillText(
            `Mode: ${this.keys["Shift"] ? "REWIND" : "NORMAL"}`,
            20,
            155
        );

        ctx.fillText(
            `Map Tiles: ${this.map.tiles.length}`,
            20,
            180
        );
    }

    loop() {

        if (!this.running) return;

        this.update();

        this.draw();

        requestAnimationFrame(() => this.loop());
    }

    start() {

        if (this.running) return;

        this.running = true;

        this.loop();
    }

    stop() {

        this.running = false;
    }
}

class Tile extends Sprite {

    constructor(x, y, type) {

        const colors = {
            "#": "#478B48",
            "B": "#A66A3F",
            "?": "#E5B52F",
            "U": "#777777"
        };

        super(x, y, 40, 40, colors[type]);

        this.type = type;
        this.solid = true;

        // Bump animation
        this.bumpOffset = 0;
        this.bumpFrames = 0;
        this.maxBumpFrames = 12;
    }

    hit() {

        // Only unused question blocks can be activated
        if (this.type !== "?") return;

        // Become a used block
        this.type = "U";
        this.color = "#777777";

        // Start bump animation
        this.bumpFrames = this.maxBumpFrames;
    }

    update() {

        if (this.bumpFrames > 0) {

            const progress =
                1 - this.bumpFrames / this.maxBumpFrames;

            this.bumpOffset =
                -Math.sin(progress * Math.PI) * 12;

            this.bumpFrames--;

        } else {

            this.bumpOffset = 0;
        }
    }

    draw(ctx, camera) {

        ctx.fillStyle = this.color;

        ctx.fillRect(
            this.x - camera.x,
            this.y + this.bumpOffset - camera.y,
            this.width,
            this.height
        );

        // Draw question mark
        if (this.type === "?") {

            ctx.fillStyle = "white";
            ctx.font = "bold 28px Arial";
            ctx.textAlign = "center";

            ctx.fillText(
                "?",
                this.x - camera.x + 20,
                this.y - camera.y + 30
            );

            ctx.textAlign = "left";
        }
    }
}

class TileMap {

    constructor(data, tileSize) {

        this.grid = data.map(row => [...row]);

        this.tileSize = tileSize;

        this.rows = this.grid.length;

        this.cols = Math.max(
            ...this.grid.map(row => row.length)
        );

        this.tiles = [];

        this.generate();
    }

    generate() {

        this.tiles = [];

        for (let row = 0; row < this.rows; row++) {

            for (let col = 0; col < this.grid[row].length; col++) {

                const type = this.grid[row][col];

                if (type === "." || type === "E" || type === "P") {
                    continue;
                }

                const x = col * this.tileSize;
                const y = row * this.tileSize;

                this.tiles.push(
                    new Tile(x, y, type)
                );
            }
        }
    }

    update() {

        for (const tile of this.tiles) {
            tile.update();
        }
    }

    draw(ctx, camera) {

        for (const tile of this.tiles) {

            // Skip tiles outside camera
            if (
                tile.x + this.tileSize < camera.x ||
                tile.x > camera.x + camera.width
            ) {
                continue;
            }

            tile.draw(ctx, camera);
        }
    }

    getTile(col, row) {

        if (row < 0 || row >= this.rows) {
            return null;
        }

        if (col < 0 || col >= this.grid[row].length) {
            return null;
        }

        return this.grid[row][col];
    }
}

const canvas = document.querySelector("#game");

const game = new Game(canvas);

game.start();