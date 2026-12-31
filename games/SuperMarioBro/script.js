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

        this.level = 0;
        this.fireAbility = false;

        this.starTimer = 0;

        this.damageCooldown = 0;
        this.dead = false;
    }

    update(keys) {

        this.previousX = this.x;
        this.previousY = this.y;

        // Reduce damage cooldown
        if (this.damageCooldown > 0) {
            this.damageCooldown--;
        }

        // Star invincibility timer
        if (this.starTimer > 0) {

            this.starTimer--;

            const colors = [
                "#FF0000",
                "#FF9900",
                "#FFFF00",
                "#00FF00",
                "#00FFFF",
                "#0066FF",
                "#9900FF"
            ];

            this.color = colors[
                Math.floor(this.starTimer / 5) % colors.length
            ];

        } else {

            // Restore normal Mario color
            this.color = this.level >= 2 ? "white" : "red";
        }

        if (this.dead) return;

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
            (Math.sqrt(2 * this.gravity * jumpHeight)
            + this.gravity / 2)+0.5;

        this.vy = -this.jumpPower;

        this.onGround = false;
    }

    takeDamage() {

        // Already dead
        if (this.dead) return;

        // Invincible during cooldown
        if (this.damageCooldown > 0) return;

        // Start cooldown
        this.damageCooldown = 90;

        // Decrease level
        this.level--;

        // Death
        if (this.level <= -1) {

            this.level = -1;
            this.dead = true;

            console.log("Mario died!");

            return;
        }

        // Level 2 -> Level 1
        if (this.level === 1) {

            this.fireAbility = false;
            this.color = "red";
        }

        // Level 1 -> Level 0
        if (this.level === 0) {

            this.fireAbility = false;

            const bottom = this.y + this.height;

            this.height = 50;

            this.y = bottom - this.height;

            this.color = "red";
        }
    }

}

class Collision {

    static checkStomp(player, enemy) {

        if (!enemy.active) return false;

        const playerBottom =
            player.y + player.height;

        const previousBottom =
            player.previousY + player.height;

        const enemyTop = enemy.y;

        const overlapX =
            player.x + player.width > enemy.x &&
            player.x < enemy.x + enemy.width;

        // Player must be falling onto enemy
        const falling =
            player.vy > 0;

        // Player must cross enemy's top surface
        const crossedTop =
            previousBottom <= enemyTop &&
            playerBottom >= enemyTop;

        if (overlapX && falling && crossedTop) {

            player.y = enemyTop - player.height;

            player.vy = -8;

            enemy.takeDamage("stomp");

            return true;
        }

        return false;
    }

    static checkEnemyCollision(player, enemy) {

        if (!enemy.active) return;

        const overlap =
            player.x < enemy.x + enemy.width &&
            player.x + player.width > enemy.x &&
            player.y < enemy.y + enemy.height &&
            player.y + player.height > enemy.y;

        if (!overlap) return;

        // Star invincibility
        if (player.starTimer > 0) {

            enemy.takeDamage("star");

            return;
        }

        // Check stomp first
        const stomped = this.checkStomp(player, enemy);

        if (stomped) return;

        // Side collision
        player.takeDamage();
    }

    static resolvePlayer(player, tiles, worldWidth,game) {

        player.onGround = false;

        // 1. Resolve vertical collision first
        for (const tile of tiles) {

            if (!tile.solid) continue;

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
                if (
                    tile.type === "?" ||
                    tile.type === "M" ||
                    tile.type === "S"
                ) {
                    tile.hit(game);
                }
                else if (tile.type === "B" && player.level >= 1) {
                    tile.break(game);
                }
            }
        }

        // 2. Resolve horizontal collision
        // Recalculate overlapY AFTER vertical correction

        for (const tile of tiles) {

            if (!tile.solid) continue;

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

    constructor(player, camera, map, game) {

        this.player = player;
        this.camera = camera;
        this.map = map;
        this.game = game;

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
                solid: tile.solid,

                bumpOffset: tile.bumpOffset,
                bumpFrames: tile.bumpFrames

            })),

            // Coins and item states
            items: this.game.items.map(item => item.getState()),

            fragments: this.game.fragments.map(
                fragment => fragment.getState()
            ),

            // Save enemy states
            enemies: this.game.map.enemies.map(
                enemy => enemy.getState()
            ),

            // Collected coin count
            coinCount: this.game.coinCount,

            level: this.player.level,
            height: this.player.height,
            color: this.player.color,
            fireAbility: this.player.fireAbility,
            
            damageCooldown: this.player.damageCooldown,
            dead: this.player.dead,

            fireballs: this.game.fireballs.map(
                ball => ball.getState()
            ),

            starTimer: this.player.starTimer,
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
            tile.solid = saved.solid;

            tile.bumpOffset = saved.bumpOffset;
            tile.bumpFrames = saved.bumpFrames;
        }

        // Restore items
        this.game.items = state.items
            .map(itemState => ItemFactory.fromState(itemState))
            .filter(item => item !== null);

        // Restore coin count
        this.game.coinCount = state.coinCount;

        this.game.fragments = state.fragments.map(
            fragmentState => BrickFragment.fromState(fragmentState)
        );
        
        // Restore enemies
        this.game.map.enemies = state.enemies.map(
            enemyState => {

                if (enemyState.type === "goomba") {
                    return Goomba.fromState(enemyState);
                }

                if (enemyState.type === "koopa") {
                    return Koopa.fromState(enemyState);
                }

                return null;

            }
        ).filter(enemy => enemy !== null);

        this.player.level = state.level;
        this.player.height = state.height;
        this.player.color = state.color;
        this.player.fireAbility = state.fireAbility;

        this.player.damageCooldown = state.damageCooldown ?? 0;
        this.player.dead = state.dead ?? false;

        this.game.fireballs = (state.fireballs || []).map(
            ballState => Fireball.fromState(ballState)
        );

        this.player.starTimer = state.starTimer ?? 0;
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
            ".......BBB?...M.M.S...........",
            "..............................",
            "..............................",
            ".............CCC....#.K.E.#...",
            "##############################"

        ];

        this.map = new TileMap(level, 40);

        this.items = [...this.map.coins];
        this.coinCount = 0;
        this.fragments = [];
        this.fireballs = [];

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
            this.map,
            this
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

            // Fireball ability
            if (e.key.toLowerCase() === "x") {

                this.shootFireball();
            }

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

        // Stop normal game when Mario is dead
        if (this.player.dead) {
            return;
        }

        // Normal game mode
        this.player.update(this.keys);

        Collision.resolvePlayer(
            this.player,
            this.map.tiles,
            this.worldWidth,
            this
        );

        this.camera.update(this.player);

        this.map.update();

        // Update enemies
        for (const enemy of this.map.enemies) {

            enemy.update(this.map.tiles);

            Collision.checkEnemyCollision(
                this.player,
                enemy
            );
        }

        this.updateItems();

        // Update brick fragments
        for (const fragment of this.fragments) {
            fragment.update();
        }

        this.fragments = this.fragments.filter(
            fragment => fragment.active
        );

        // Update fireballs
        for (const ball of this.fireballs) {

            ball.update(this.map.tiles);

            if (!ball.active) continue;

            // Check collision with enemies
            for (const enemy of this.map.enemies) {

                if (!enemy.active) continue;

                const overlap =
                    ball.x < enemy.x + enemy.width &&
                    ball.x + ball.width > enemy.x &&
                    ball.y < enemy.y + enemy.height &&
                    ball.y + ball.height > enemy.y;

                if (overlap) {

                    enemy.takeDamage("fireball");

                    ball.active = false;

                    break;
                }
            }
        }

        this.fireballs = this.fireballs.filter(
            ball => ball.active
        );

        // Save complete game state
        this.rewind.record();
    }

    shootFireball() {

        if (!this.player.fireAbility) return;

        const direction = this.player.direction;

        const x = direction === 1
            ? this.player.x + this.player.width
            : this.player.x - 16;

        const y =
            this.player.y + this.player.height * 0.45;

        this.fireballs.push(
            new Fireball(x, y, direction)
        );
    }

    updateItems() {

        for (let i = this.items.length - 1; i >= 0; i--) {

            const item = this.items[i];

            // Update item
            if (item instanceof Mushroom) {

                item.update(
                    this.map.tiles,
                    this.worldWidth
                );

            } else if (item instanceof Star) {

                item.update(this.map.tiles);

            } else {

                item.update();
            }

            // Collision with player
            const overlap =
                this.player.x < item.x + item.width &&
                this.player.x + this.player.width > item.x &&
                this.player.y < item.y + item.height &&
                this.player.y + this.player.height > item.y;

            if (overlap && item.active) {

                if (item instanceof Mushroom) {

                        // Mario level cap = 2
                        if (this.player.level < 2) {

                        // Save Mario's feet position
                        const bottom =
                            this.player.y + this.player.height;

                        // Upgrade level
                        this.player.level += 1;

                        // Increase Mario's height by one tile
                        this.player.height = 90;

                        // Keep feet at the same position
                        this.player.y =
                            bottom - this.player.height;

                    }

                } else if (item instanceof Coin) {

                    this.coinCount++;

                } else if (item instanceof Flower) {

                    this.player.fireAbility = true;

                    // Fire Mario becomes white
                    this.player.color = "white";
                }

                else if (item instanceof Star) {

                    this.player.starTimer = 600;
                }

                item.active = false;
            }

            if (!item.active) {

                this.items.splice(i, 1);
            }
        }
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

        // Draw flying brick fragments
        for (const fragment of this.fragments) {
            fragment.draw(ctx, this.camera);
        }

        // Draw coins
        for (const coin of this.items) {
            coin.draw(ctx, this.camera);
        }

        for (const ball of this.fireballs) {
            ball.draw(ctx, this.camera);
        }

        // Draw enemies
        for (const enemy of this.map.enemies) {
            enemy.draw(ctx, this.camera);
        }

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

class Coin extends Sprite {

    constructor(x, y, mode = "floating") {

        super(x, y, 24, 30, "#FFD700");

        this.mode = mode;

        this.baseY = y;

        this.frame = 0;

        // Popped coin physics
        this.vy = mode === "popped" ? -7 : 0;
        this.gravity = 0.35;

        this.life = 50;

        this.active = true;
    }

    update() {

        if (!this.active) return;

        this.frame++;

        // Floating coin
        if (this.mode === "floating") {

            this.y =
                this.baseY + Math.sin(this.frame * 0.08) * 4;

        }

        // Coin launched from block
        else if (this.mode === "popped") {

            this.vy += this.gravity;

            this.y += this.vy;

            this.life--;

            if (this.life <= 0) {
                this.active = false;
            }
        }
    }

    draw(ctx, camera) {

        if (!this.active) return;

        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;

        // Coin body
        ctx.fillStyle = "#FFD700";

        ctx.beginPath();

        ctx.ellipse(
            screenX + 12,
            screenY + 15,
            10,
            14,
            0,
            0,
            Math.PI * 2
        );

        ctx.fill();

        // Inner highlight
        ctx.strokeStyle = "#FFF2A0";
        ctx.lineWidth = 3;

        ctx.beginPath();

        ctx.ellipse(
            screenX + 12,
            screenY + 15,
            5,
            9,
            0,
            0,
            Math.PI * 2
        );

        ctx.stroke();
    }

    getState() {

        return {
            x: this.x,
            y: this.y,

            width: this.width,
            height: this.height,
            color: this.color,

            mode: this.mode,
            baseY: this.baseY,

            frame: this.frame,

            vx: this.vx,
            vy: this.vy,

            gravity: this.gravity,
            life: this.life,

            active: this.active,

            type: "coin"
        };
    }
    static fromState(state) {

        const coin = new Coin(
            state.x,
            state.y,
            state.mode
        );

        coin.width = state.width;
        coin.height = state.height;
        coin.color = state.color;

        coin.baseY = state.baseY;

        coin.frame = state.frame;

        coin.vx = state.vx;
        coin.vy = state.vy;

        coin.gravity = state.gravity;
        coin.life = state.life;

        coin.active = state.active;

        return coin;
    }
}

class Tile extends Sprite {

    constructor(x, y, type) {

        const colors = {
            "#": "#478B48",
            "B": "#A66A3F",
            "?": "#E5B52F",
            "U": "#777777",
            "M": "#E5B52F",
            "S": "#E5B52F"
        };

        super(x, y, 40, 40, colors[type]);

        this.type = type;
        this.solid = true;

        // Bump animation
        this.bumpOffset = 0;
        this.bumpFrames = 0;
        this.maxBumpFrames = 12;
    }

    hit(game) {

        if (
            this.type !== "?" &&
            this.type !== "M" &&
            this.type !== "S"
        ) return;

        // Become used block
        let rewardType = "coin";

        if (this.type === "M") {

            if (game.player.level === 0) {
                rewardType = "mushroom";
            } else {
                rewardType = "flower";
            }
        }  else if (this.type === "S") {

            rewardType = "star";
        }

        this.type = "U";
        this.color = "#777777";

        // Bump animation
        this.bumpFrames = this.maxBumpFrames;

        // Create reward
        if (rewardType === "coin") {

            const coin = new Coin(
                this.x + 8,
                this.y - 30,
                "popped"
            );

            game.items.push(coin);

            // Count immediately
            game.coinCount++;

        } else {

            const item = ItemFactory.create(
                rewardType,
                this.x + 4,
                this.y - 32
            );

            if (item) {
                game.items.push(item);
            }
        }
    }

    break(game) {

        if (this.type !== "B" || !this.solid) return;

        // Brick disappears
        this.solid = false;

        // Create four flying fragments
        const size = 18;

        const positions = [
            [this.x, this.y],
            [this.x + 22, this.y],
            [this.x, this.y + 22],
            [this.x + 22, this.y + 22]
        ];

        const velocities = [
            [-3, -6],
            [3, -8],
            [-4, -3],
            [4, -5]
        ];

        for (let i = 0; i < 4; i++) {

            const [x, y] = positions[i];
            const [vx, vy] = velocities[i];

            game.fragments.push(
                new BrickFragment(x, y, size, vx, vy, this.color)
            );
        }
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

        if (!this.solid) return;

        ctx.fillStyle = this.color;

        ctx.fillRect(
            this.x - camera.x,
            this.y + this.bumpOffset - camera.y,
            this.width,
            this.height
        );

        // Draw question mark
        if (this.type === "?" || this.type === "S") {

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
        this.coins = [];
        this.enemies = [];

        this.generate();
    }

    generate() {

        this.tiles = [];

        for (let row = 0; row < this.rows; row++) {

            for (let col = 0; col < this.grid[row].length; col++) {

                const type = this.grid[row][col];

                if (type === "." || type === "P") {
                    continue;
                }

                const x = col * this.tileSize;
                const y = row * this.tileSize;

                // Generate Goomba
                if (type === "E") {

                    this.enemies.push(
                        new Goomba(x, y)
                    );

                    continue;
                }

                // Generate Koopa
                if (type === "K") {

                    this.enemies.push(
                        new Koopa(x, y)
                    );

                    continue;
                }

                if (type === "C") {

                    this.coins.push(
                        new Coin(x + 8, y + 5, "floating")
                    );

                    continue;
                }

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

class BrickFragment extends Sprite {

    constructor(x, y, size, vx, vy, color) {

        super(x, y, size, size, color);

        this.vx = vx;
        this.vy = vy;

        this.gravity = 0.35;
        this.life = 60;
        this.active = true;
    }

    update() {

        if (!this.active) return;

        this.x += this.vx;
        this.y += this.vy;

        this.vy += this.gravity;

        this.life--;

        if (this.life <= 0) {
            this.active = false;
        }
    }

    draw(ctx, camera) {

        if (!this.active) return;

        ctx.fillStyle = this.color;

        ctx.fillRect(
            this.x - camera.x,
            this.y - camera.y,
            this.width,
            this.height
        );

        // Small highlight
        ctx.fillStyle = "#D49A6A";

        ctx.fillRect(
            this.x - camera.x + 3,
            this.y - camera.y + 3,
            5,
            5
        );
    }

    getState() {

        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height,
            color: this.color,
            vx: this.vx,
            vy: this.vy,
            gravity: this.gravity,
            life: this.life,
            active: this.active
        };
    }

    static fromState(state) {

        const fragment = new BrickFragment(
            state.x,
            state.y,
            state.width,
            state.vx,
            state.vy,
            state.color
        );

        fragment.height = state.height;
        fragment.vy = state.vy;
        fragment.gravity = state.gravity;
        fragment.life = state.life;
        fragment.active = state.active;

        return fragment;
    }
}

class BlockReward {

    static rewards = {

        "?": "coin",
        "M": "mushroom",
        "S": "star",
        "V": "vine"

    };

    static getReward(blockType) {

        return this.rewards[blockType] || null;

    }

}

class ItemFactory {

    static create(type, x, y) {

        switch (type) {

            case "coin":
                return new Coin(x, y);

            case "mushroom":
                return new Mushroom(x, y);

            case "flower":
                return new Flower(x, y);

            case "star":
                return new Star(x, y);

            case "vine":
                return new Vine(x, y);

            default:
                return null;

        }

    }

    static fromState(state) {

        switch (state.type) {

            case "coin":
                return Coin.fromState(state);

            case "mushroom":
                return Mushroom.fromState(state);

            case "flower":
                return Flower.fromState(state);

            case "star":
                return Star.fromState(state);
            
            default:
                return null;
        }
    }

}

class Block extends Tile {

    constructor(x, y, type) {

        super(x, y, type);

        this.used = false;

        this.rewardType =
            BlockReward.getReward(type);

    }

    hit(game) {

        if (this.used) return;

        if (!this.rewardType) return;

        this.used = true;

        this.type = "U";
        this.color = "#777777";

        // Create reward
        const item = ItemFactory.create(
            this.rewardType,
            this.x,
            this.y - 40
        );

        if (item) {

            game.items.push(item);

        }

        // Start bump animation
        this.bumpFrames = this.maxBumpFrames;

    }

}

class Item extends Sprite {

    constructor(x, y, width, height, color) {

        super(x, y, width, height, color);

        this.vx = 0;
        this.vy = 0;

        this.active = true;

    }

    update() {

        this.x += this.vx;
        this.y += this.vy;

    }

}

class Mushroom extends Item {

    constructor(x, y) {

        super(x, y, 32, 32, "#E53935");

        this.type = "mushroom";

        this.vx = 2;
        this.vy = -3;

        this.gravity = 0.5;

        this.previousX = x;
        this.previousY = y;

        this.onGround = false;
    }

    update(tiles, worldWidth) {

        this.previousX = this.x;
        this.previousY = this.y;

        // Horizontal movement
        this.x += this.vx;

        // Check horizontal collision
        for (const tile of tiles) {

            const overlapY =
                this.y < tile.y + tile.height &&
                this.y + this.height > tile.y;

            const overlapX =
                this.x < tile.x + tile.width &&
                this.x + this.width > tile.x;

            if (!overlapX || !overlapY) continue;

            if (this.vx > 0 && this.previousX + this.width <= tile.x) {

                this.x = tile.x - this.width;
                this.vx *= -1;

            } else if (this.vx < 0 && this.previousX >= tile.x + tile.width) {

                this.x = tile.x + tile.width;
                this.vx *= -1;
            }
        }

        // World boundary
        if (this.x < 0) {
            this.x = 0;
            this.vx *= -1;
        }

        if (this.x + this.width > worldWidth) {
            this.x = worldWidth - this.width;
            this.vx *= -1;
        }

        // Vertical movement
        this.vy += this.gravity;
        this.y += this.vy;

        this.onGround = false;

        for (const tile of tiles) {

            const overlapX =
                this.x + this.width > tile.x &&
                this.x < tile.x + tile.width;

            if (!overlapX) continue;

            // Landing on tile
            if (
                this.previousY + this.height <= tile.y &&
                this.y + this.height >= tile.y &&
                this.vy >= 0
            ) {

                this.y = tile.y - this.height;
                this.vy = 0;
                this.onGround = true;
            }

            // Hit ceiling
            else if (
                this.previousY >= tile.y + tile.height &&
                this.y <= tile.y + tile.height &&
                this.vy < 0
            ) {

                this.y = tile.y + tile.height;
                this.vy = 0;
            }
        }
    }

    draw(ctx, camera) {

        if (!this.active) return;

        const x = this.x - camera.x;
        const y = this.y - camera.y;

        // Mushroom cap
        ctx.fillStyle = "#E53935";

        ctx.beginPath();
        ctx.arc(x + 16, y + 14, 16, Math.PI, 0);
        ctx.fill();

        // White spots
        ctx.fillStyle = "white";

        ctx.beginPath();
        ctx.arc(x + 9, y + 10, 4, 0, Math.PI * 2);
        ctx.arc(x + 23, y + 10, 4, 0, Math.PI * 2);
        ctx.fill();

        // Stem
        ctx.fillStyle = "#FFE0B2";
        ctx.fillRect(x + 7, y + 14, 18, 18);
    }

    getState() {

        return {
            type: "mushroom",

            x: this.x,
            y: this.y,

            vx: this.vx,
            vy: this.vy,

            previousX: this.previousX,
            previousY: this.previousY,

            gravity: this.gravity,
            onGround: this.onGround,

            active: this.active
        };
    }

    static fromState(state) {

        const mushroom = new Mushroom(state.x, state.y);

        mushroom.vx = state.vx;
        mushroom.vy = state.vy;

        mushroom.previousX = state.previousX;
        mushroom.previousY = state.previousY;

        mushroom.gravity = state.gravity;
        mushroom.onGround = state.onGround;

        mushroom.active = state.active;

        return mushroom;
    }
}

class Flower extends Item {

    constructor(x, y) {

        super(x, y, 32, 32, "white");

        this.type = "flower";
    }

    draw(ctx, camera) {

        if (!this.active) return;

        const x = this.x - camera.x;
        const y = this.y - camera.y;

        // Petals
        ctx.fillStyle = "#FF3333";

        ctx.beginPath();

        ctx.arc(x + 16, y + 7, 7, 0, Math.PI * 2);
        ctx.arc(x + 25, y + 16, 7, 0, Math.PI * 2);
        ctx.arc(x + 16, y + 25, 7, 0, Math.PI * 2);
        ctx.arc(x + 7, y + 16, 7, 0, Math.PI * 2);

        ctx.fill();

        // Center
        ctx.fillStyle = "#FFD700";

        ctx.beginPath();
        ctx.arc(x + 16, y + 16, 6, 0, Math.PI * 2);
        ctx.fill();

        // Stem
        ctx.fillStyle = "#228B22";
        ctx.fillRect(x + 13, y + 25, 6, 7);
    }

    getState() {

        return {
            type: "flower",
            x: this.x,
            y: this.y,
            active: this.active
        };
    }

    static fromState(state) {

        const flower = new Flower(state.x, state.y);

        flower.active = state.active;

        return flower;
    }
}

class Star extends Item {

    constructor(x, y) {

        super(x, y, 30, 30, "#FFD700");

        this.type = "star";

        this.vx = 2.5;
        this.vy = -7;

        this.gravity = 0.4;

        this.previousX = x;
        this.previousY = y;
    }

    update(tiles) {

        if (!this.active) return;

        this.previousX = this.x;
        this.previousY = this.y;

        // Horizontal movement
        this.x += this.vx;

        for (const tile of tiles) {

            if (!tile.solid) continue;

            const overlapY =
                this.y < tile.y + tile.height &&
                this.y + this.height > tile.y;

            const overlapX =
                this.x < tile.x + tile.width &&
                this.x + this.width > tile.x;

            if (!overlapX || !overlapY) continue;

            if (
                this.vx > 0 &&
                this.previousX + this.width <= tile.x
            ) {

                this.x = tile.x - this.width;
                this.vx *= -1;

            } else if (
                this.vx < 0 &&
                this.previousX >= tile.x + tile.width
            ) {

                this.x = tile.x + tile.width;
                this.vx *= -1;
            }
        }

        // Vertical movement
        this.vy += this.gravity;
        this.y += this.vy;

        for (const tile of tiles) {

            if (!tile.solid) continue;

            const overlapX =
                this.x + this.width > tile.x &&
                this.x < tile.x + tile.width;

            if (!overlapX) continue;

            // Bounce on ground
            if (
                this.previousY + this.height <= tile.y &&
                this.y + this.height >= tile.y &&
                this.vy > 0
            ) {

                this.y = tile.y - this.height;
                this.vy = -7;
            }

            // Hit ceiling
            else if (
                this.previousY >= tile.y + tile.height &&
                this.y <= tile.y + tile.height &&
                this.vy < 0
            ) {

                this.y = tile.y + tile.height;
                this.vy = 0;
            }
        }
    }

    draw(ctx, camera) {

        if (!this.active) return;

        const cx = this.x - camera.x + this.width / 2;
        const cy = this.y - camera.y + this.height / 2;

        ctx.fillStyle = "#FFD700";

        ctx.beginPath();

        for (let i = 0; i < 10; i++) {

            const angle =
                -Math.PI / 2 + i * Math.PI / 5;

            const radius = i % 2 === 0 ? 15 : 7;

            const x = cx + Math.cos(angle) * radius;
            const y = cy + Math.sin(angle) * radius;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }

        ctx.closePath();
        ctx.fill();

        // Eyes
        ctx.fillStyle = "black";

        ctx.fillRect(cx - 7, cy - 3, 3, 5);
        ctx.fillRect(cx + 4, cy - 3, 3, 5);
    }

    getState() {

        return {
            type: "star",

            x: this.x,
            y: this.y,

            vx: this.vx,
            vy: this.vy,

            previousX: this.previousX,
            previousY: this.previousY,

            gravity: this.gravity,
            active: this.active
        };
    }

    static fromState(state) {

        const star = new Star(state.x, state.y);

        star.vx = state.vx;
        star.vy = state.vy;

        star.previousX = state.previousX;
        star.previousY = state.previousY;

        star.gravity = state.gravity;
        star.active = state.active;

        return star;
    }
}

class Fireball extends Item {

    constructor(x, y, direction) {

        super(x, y, 16, 16, "#FF6600");

        this.type = "fireball";

        this.vx = direction * 8;
        this.vy = -2;

        this.gravity = 0.25;
        this.life = 90;
    }

    update(tiles) {

        if (!this.active) return;

        this.previousX = this.x;
        this.previousY = this.y;

        // 1. Horizontal movement
        this.x += this.vx;

        // Wall collision
        for (const tile of tiles) {

            if (!tile.solid) continue;

            const overlapY =
                this.y < tile.y + tile.height &&
                this.y + this.height > tile.y;

            const overlapX =
                this.x < tile.x + tile.width &&
                this.x + this.width > tile.x;

            if (!overlapX || !overlapY) continue;

            // Hit wall from left
            if (
                this.vx > 0 &&
                this.previousX + this.width <= tile.x
            ) {

                this.x = tile.x - this.width;
                this.vx *= -1;

            }

            // Hit wall from right
            else if (
                this.vx < 0 &&
                this.previousX >= tile.x + tile.width
            ) {

                this.x = tile.x + tile.width;
                this.vx *= -1;
            }
        }

        // 2. Vertical movement
        this.vy += this.gravity;
        this.y += this.vy;

        // Ground and ceiling collision
        for (const tile of tiles) {

            if (!tile.solid) continue;

            const overlapX =
                this.x + this.width > tile.x &&
                this.x < tile.x + tile.width;

            const overlapY =
                this.y + this.height > tile.y &&
                this.y < tile.y + tile.height;

            if (!overlapX || !overlapY) continue;

            // Landing on ground
            if (
                this.previousY + this.height <= tile.y &&
                this.vy > 0
            ) {

                this.y = tile.y - this.height;
                this.vy = -5;
            }

            // Hitting ceiling
            else if (
                this.previousY >= tile.y + tile.height &&
                this.vy < 0
            ) {

                this.y = tile.y + tile.height;
                this.vy = 0;
            }
        }

        // 3. Lifetime
        this.life--;

        if (this.life <= 0) {
            this.active = false;
        }
    }

    draw(ctx, camera) {

        if (!this.active) return;

        ctx.fillStyle = "#FF6600";

        ctx.beginPath();

        ctx.arc(
            this.x - camera.x + 8,
            this.y - camera.y + 8,
            8,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.fillStyle = "#FFD700";

        ctx.beginPath();

        ctx.arc(
            this.x - camera.x + 8,
            this.y - camera.y + 8,
            4,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    getState() {

        return {
            type: "fireball",
            x: this.x,
            y: this.y,
            vx: this.vx,
            vy: this.vy,
            gravity: this.gravity,
            life: this.life,
            active: this.active,
            previousX: this.previousX,
            previousY: this.previousY,
        };
    }

    static fromState(state) {

        const direction = state.vx >= 0 ? 1 : -1;

        const ball = new Fireball(
            state.x,
            state.y,
            direction
        );

        ball.vx = state.vx;
        ball.vy = state.vy;
        ball.gravity = state.gravity;
        ball.life = state.life;
        ball.active = state.active;
        ball.previousX = state.previousX;
        ball.previousY = state.previousY;

        return ball;
    }
}

class Enemy extends Sprite {

    constructor(x, y, width, height, color) {

        super(x, y, width, height, color);

        this.active = true;
        this.defeated = false;
    }

    takeDamage(source) {

        if (this.defeated) return;

        // Decide whether this attack can defeat the enemy
        if (!this.canBeDefeatedBy(source)) return;

        this.defeat(source);
    }

    canBeDefeatedBy(source) {
        return true;
    }

    defeat(source) {

        if (this.defeated) return;

        this.defeated = true;
        this.active = false;
    }
}

class Goomba extends Enemy {

    constructor(x, y) {

        super(x, y + 8, 32, 32, "#8B4513");

        this.type = "goomba";

        this.vx = -1.2;
        this.vy = 0;

        this.gravity = 0.5;

        this.previousX = this.x;
        this.previousY = this.y;

        this.onGround = false;
    }

    canBeDefeatedBy(source) {

        return (
            source === "stomp" ||
            source === "fireball" ||
            source === "star"
        );
    }

    defeat(source) {

        if (this.defeated) return;

        if (source === "stomp") {

            this.defeated = true;
            this.active = false;

            return;
        }

        super.defeat(source);
    }

    update(tiles) {

        if (!this.active) return;

        this.previousX = this.x;
        this.previousY = this.y;

        // Horizontal movement
        this.x += this.vx;

        // Wall collision
        for (const tile of tiles) {

            if (!tile.solid) continue;

            const overlapY =
                this.y < tile.y + tile.height &&
                this.y + this.height > tile.y;

            const overlapX =
                this.x < tile.x + tile.width &&
                this.x + this.width > tile.x;

            if (!overlapX || !overlapY) continue;

            if (this.vx > 0) {
                this.x = tile.x - this.width;
            } else {
                this.x = tile.x + tile.width;
            }

            this.vx *= -1;
        }

        // Vertical movement
        this.vy += this.gravity;
        this.y += this.vy;

        this.onGround = false;

        for (const tile of tiles) {

            if (!tile.solid) continue;

            const overlapX =
                this.x + this.width > tile.x &&
                this.x < tile.x + tile.width;

            if (!overlapX) continue;

            if (
                this.previousY + this.height <= tile.y &&
                this.y + this.height >= tile.y &&
                this.vy >= 0
            ) {

                this.y = tile.y - this.height;
                this.vy = 0;
                this.onGround = true;
            }
        }
    }

    draw(ctx, camera) {

        if (!this.active) return;

        const x = this.x - camera.x;
        const y = this.y - camera.y;

        // Body
        ctx.fillStyle = "#8B4513";
        ctx.fillRect(x, y + 8, 32, 24);

        // Head
        ctx.fillStyle = "#A0522D";

        ctx.beginPath();
        ctx.arc(x + 16, y + 12, 16, Math.PI, 0);
        ctx.fill();

        // Eyes
        ctx.fillStyle = "white";

        ctx.fillRect(x + 7, y + 8, 7, 8);
        ctx.fillRect(x + 19, y + 8, 7, 8);

        ctx.fillStyle = "black";

        ctx.fillRect(x + 10, y + 11, 3, 4);
        ctx.fillRect(x + 21, y + 11, 3, 4);

        // Feet
        ctx.fillStyle = "#3E2723";

        ctx.fillRect(x + 2, y + 27, 12, 5);
        ctx.fillRect(x + 18, y + 27, 12, 5);
    }

    getState() {

        return {
            type: "goomba",

            x: this.x,
            y: this.y,

            vx: this.vx,
            vy: this.vy,

            previousX: this.previousX,
            previousY: this.previousY,

            onGround: this.onGround,

            active: this.active,
            defeated: this.defeated
        };
    }

    static fromState(state) {

        const goomba = new Goomba(state.x, state.y - 8);

        goomba.x = state.x;
        goomba.y = state.y;

        goomba.vx = state.vx;
        goomba.vy = state.vy;

        goomba.previousX = state.previousX;
        goomba.previousY = state.previousY;

        goomba.onGround = state.onGround;

        goomba.active = state.active;
        goomba.defeated = state.defeated;

        return goomba;
    }
}

class Koopa extends Enemy {

    constructor(x, y) {

        super(x, y + 8, 32, 32, "#228B22");

        this.type = "koopa";

        // Movement
        this.vx = -1.2;
        this.vy = 0;

        this.gravity = 0.5;

        this.previousX = this.x;
        this.previousY = this.y;

        this.onGround = false;

        // Shell states
        this.shellMode = false;
        this.shellMoving = false;

        this.shellSpeed = 8;
    }

    canBeDefeatedBy(source) {

        return (
            source === "fireball" ||
            source === "star"
        );
    }

    defeat(source) {

        if (this.defeated) return;

        super.defeat(source);
    }

    takeDamage(source) {

        if (this.defeated || !this.active) return;

        if (source === "stomp") {

            // First stomp: become shell
            if (!this.shellMode) {

                this.shellMode = true;
                this.shellMoving = false;

                this.vx = 0;

                return;
            }

            // Second or later stomp:
            // Start or reverse shell
            if (!this.shellMoving) {

                this.shellMoving = true;

                this.vx = this.shellSpeed;

            } else {

                this.vx *= -1;
            }

            return;
        }

        if (this.canBeDefeatedBy(source)) {
            this.defeat(source);
        }
    }

    update(tiles) {

        if (!this.active) return;

        this.previousX = this.x;
        this.previousY = this.y;

        // =================================
        // 1. Horizontal movement
        // =================================

        this.x += this.vx;

        if (this.vx !== 0) {

            for (const tile of tiles) {

                if (!tile.solid) continue;

                const overlapY =
                    this.y < tile.y + tile.height &&
                    this.y + this.height > tile.y;

                const overlapX =
                    this.x < tile.x + tile.width &&
                    this.x + this.width > tile.x;

                if (!overlapX || !overlapY) continue;

                // Moving right
                if (this.vx > 0) {

                    this.x = tile.x - this.width;

                    this.vx = -Math.abs(this.vx);

                }

                // Moving left
                else if (this.vx < 0) {

                    this.x = tile.x + tile.width;

                    this.vx = Math.abs(this.vx);
                }
            }
        }

        // =================================
        // 2. Vertical movement
        // =================================

        this.vy += this.gravity;
        this.y += this.vy;

        this.onGround = false;

        for (const tile of tiles) {

            if (!tile.solid) continue;

            const overlapX =
                this.x + this.width > tile.x &&
                this.x < tile.x + tile.width;

            const overlapY =
                this.y + this.height > tile.y &&
                this.y < tile.y + tile.height;

            if (!overlapX || !overlapY) continue;

            // Landing on ground
            if (
                this.vy >= 0 &&
                this.previousY + this.height <= tile.y
            ) {

                this.y = tile.y - this.height;

                this.vy = 0;

                this.onGround = true;

            }

            // Hitting ceiling
            else if (
                this.vy < 0 &&
                this.previousY >= tile.y + tile.height
            ) {

                this.y = tile.y + tile.height;

                this.vy = 0;
            }
        }
    }

    draw(ctx, camera) {

        if (!this.active) return;

        const x = this.x - camera.x;
        const y = this.y - camera.y;

        if (this.shellMode) {

            // Shell
            ctx.fillStyle = "#16852A";

            ctx.beginPath();

            ctx.ellipse(
                x + 16,
                y + 19,
                16,
                13,
                0,
                0,
                Math.PI * 2
            );

            ctx.fill();

            ctx.strokeStyle = "#0B4D1B";
            ctx.lineWidth = 3;
            ctx.stroke();

            // Shell pattern
            ctx.strokeStyle = "#A5D66D";
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.moveTo(x + 16, y + 7);
            ctx.lineTo(x + 16, y + 31);
            ctx.moveTo(x + 5, y + 19);
            ctx.lineTo(x + 27, y + 19);
            ctx.stroke();

        } else {

            // Head
            ctx.fillStyle = "#55B84A";

            ctx.beginPath();
            ctx.arc(x + 16, y + 9, 12, 0, Math.PI * 2);
            ctx.fill();

            // Shell/body
            ctx.fillStyle = "#16852A";
            ctx.fillRect(x + 3, y + 16, 26, 15);

            // Eyes
            ctx.fillStyle = "white";
            ctx.fillRect(x + 8, y + 5, 6, 7);
            ctx.fillRect(x + 19, y + 5, 6, 7);

            ctx.fillStyle = "black";
            ctx.fillRect(x + 11, y + 7, 3, 4);
            ctx.fillRect(x + 21, y + 7, 3, 4);

            // Feet
            ctx.fillStyle = "#E8C58A";
            ctx.fillRect(x + 1, y + 28, 12, 4);
            ctx.fillRect(x + 19, y + 28, 12, 4);
        }
    }

    getState() {

        return {
            type: "koopa",

            x: this.x,
            y: this.y,

            vx: this.vx,
            vy: this.vy,

            previousX: this.previousX,
            previousY: this.previousY,

            onGround: this.onGround,

            shellMode: this.shellMode,
            shellMoving: this.shellMoving,
            shellSpeed: this.shellSpeed,

            active: this.active,
            defeated: this.defeated
        };
    }

    static fromState(state) {

        const koopa = new Koopa(
            state.x,
            state.y - 8
        );

        koopa.x = state.x;
        koopa.y = state.y;

        koopa.vx = state.vx;
        koopa.vy = state.vy;

        koopa.previousX = state.previousX;
        koopa.previousY = state.previousY;

        koopa.onGround = state.onGround;

        koopa.shellMode = state.shellMode;
        koopa.shellMoving = state.shellMoving;
        koopa.shellSpeed = state.shellSpeed;

        koopa.active = state.active;
        koopa.defeated = state.defeated;

        return koopa;
    }
}

const canvas = document.querySelector("#game");

const game = new Game(canvas);

game.start();