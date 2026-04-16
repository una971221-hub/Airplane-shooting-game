// script.js

// Get references to the canvas and its 2D rendering context
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Get references to UI elements
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const easyBtn = document.getElementById('easy-btn');
const hardBtn = document.getElementById('hard-btn');
const restartBtn = document.getElementById('restart-btn');
const finalScoreSpan = document.getElementById('final-score');

// Game dimensions
const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

// Player constants
const PLAYER_WIDTH = 40;
const PLAYER_HEIGHT = 40;
const PLAYER_SPEED = 5;

// Bullet constants
const BULLET_WIDTH = 10;
const BULLET_HEIGHT = 20;
const BULLET_SPEED = 7;
const BULLET_COOLDOWN = 200; // milliseconds between shots

// Block constants
const BLOCK_SIZE = 40;
const BLOCK_COLORS = ['red', 'blue', 'green']; // Available block and bullet colors

// Player image (SVG data for a simple fighter jet)
const playerImage = new Image();
playerImage.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTIwIDBMMTAgMzBIMDBMMjAgMjVMNDAgMzBIMzBMMjAgMFoiIGZpbGw9IndoaXRlIi8+Cjwvc3ZnPg==';

// Difficulty settings for block speed and spawn rate
const DIFFICULTIES = {
    easy: {
        blockSpeed: 1,
        blockSpawnRate: 1500 // milliseconds
    },
    hard: {
        blockSpeed: 2.5,
        blockSpawnRate: 800 // milliseconds
    }
};

/**
 * Represents the player's ship in the game.
 */
class Player {
    constructor() {
        this.width = PLAYER_WIDTH;
        this.height = PLAYER_HEIGHT;
        // Start player in the middle of the canvas, near the bottom
        this.x = (GAME_WIDTH - this.width) / 2;
        this.y = GAME_HEIGHT - this.height - 10;
        this.speed = PLAYER_SPEED;
        this.dx = 0; // Change in x-position for movement
    }

    /**
     * Draws the player on the canvas.
     * @param {CanvasRenderingContext2D} ctx - The 2D rendering context of the canvas.
     */
    draw(ctx) {
        ctx.drawImage(playerImage, this.x, this.y, this.width, this.height);
    }

    /**
     * Updates the player's position based on its movement direction.
     * Ensures the player stays within the canvas bounds.
     */
    update() {
        this.x += this.dx;

        // Keep player within horizontal bounds
        if (this.x < 0) {
            this.x = 0;
        }
        if (this.x + this.width > GAME_WIDTH) {
            this.x = GAME_WIDTH - this.width;
        }
    }

    /** Sets the player's movement direction to left. */
    moveLeft() {
        this.dx = -this.speed;
    }

    /** Sets the player's movement direction to right. */
    moveRight() {
        this.dx = this.speed;
    }

    /** Stops the player's horizontal movement. */
    stopMoving() {
        this.dx = 0;
    }
}

/**
 * Represents a bullet fired by the player.
 */
class Bullet {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.width = BULLET_WIDTH;
        this.height = BULLET_HEIGHT;
        this.speed = BULLET_SPEED;
        this.color = color; // Bullet color matches block colors
    }

    /**
     * Draws the bullet on the canvas.
     * @param {CanvasRenderingContext2D} ctx - The 2D rendering context of the canvas.
     */
    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    /** Updates the bullet's vertical position (moves upwards). */
    update() {
        this.y -= this.speed;
    }
}

/**
 * Represents a falling block.
 */
class Block {
    constructor(x, y, color, speed) {
        this.x = x;
        this.y = y;
        this.width = BLOCK_SIZE;
        this.height = BLOCK_SIZE;
        this.speed = speed; // Block speed depends on difficulty
        this.color = color; // Block color
    }

    /**
     * Draws the block on the canvas with a white border.
     * @param {CanvasRenderingContext2D} ctx - The 2D rendering context of the canvas.
     */
    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.strokeStyle = 'white';
        ctx.strokeRect(this.x, this.y, this.width, this.height);
    }

    /** Updates the block's vertical position (moves downwards). */
    update() {
        this.y += this.speed;
    }
}

/**
 * Manages the overall game state, logic, and rendering.
 */
class Game {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.player = null;
        this.bullets = [];
        this.blocks = [];
        this.score = 0;
        this.lives = 3;
        this.gameOver = false;
        this.lastBulletTime = 0; // Timestamp of the last bullet fired for cooldown
        this.currentBulletColorIndex = 0; // Index for BLOCK_COLORS array
        this.difficulty = {}; // Stores current difficulty settings
        this.spawnBlockInterval = null; // Interval ID for spawning blocks
        this.gameRunning = false; // Flag to indicate if the game is active

        this.initEventListeners();
    }

    /**
     * Initializes all event listeners for player input and UI interactions.
     * Uses .bind(this) to ensure 'this' context refers to the Game instance.
     */
    initEventListeners() {
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        document.addEventListener('keyup', this.handleKeyUp.bind(this));
        easyBtn.addEventListener('click', () => this.startGame('easy'));
        hardBtn.addEventListener('click', () => this.startGame('hard'));
        // Restart with the same difficulty as the previous game
        restartBtn.addEventListener('click', () => this.startGame(this.difficulty === DIFFICULTIES.easy ? 'easy' : 'hard'));
    }

    /**
     * Starts a new game with the selected difficulty.
     * Resets all game state variables.
     * @param {string} selectedDifficulty - 'easy' or 'hard'.
     */
    startGame(selectedDifficulty) {
        this.player = new Player();
        this.bullets = [];
        this.blocks = [];
        this.score = 0;
        this.lives = 3;
        this.gameOver = false;
        this.lastBulletTime = 0;
        this.currentBulletColorIndex = 0;
        this.difficulty = DIFFICULTIES[selectedDifficulty];

        // Hide start/game over screens and show canvas
        startScreen.classList.add('hidden');
        gameOverScreen.classList.add('hidden');
        this.gameRunning = true;

        // Clear any existing block spawning interval before starting a new one
        if (this.spawnBlockInterval) {
            clearInterval(this.spawnBlockInterval);
        }
        // Start spawning blocks based on the chosen difficulty
        this.spawnBlockInterval = setInterval(() => this.spawnBlock(), this.difficulty.blockSpawnRate);

        // Begin the game loop
        this.gameLoop();
    }

    /**
     * The main game loop.
     * Continuously updates and draws game elements using requestAnimationFrame.
     */
    gameLoop() {
        if (this.gameOver) {
            this.gameRunning = false;
            clearInterval(this.spawnBlockInterval); // Stop spawning blocks
            gameOverScreen.classList.remove('hidden'); // Show game over screen
            finalScoreSpan.textContent = this.score; // Display final score
            return; // Exit loop
        }

        this.update(); // Update game logic
        this.draw();   // Draw game elements

        // Request the next animation frame to continue the loop
        requestAnimationFrame(this.gameLoop.bind(this));
    }

    /**
     * Updates the state of all game objects (player, bullets, blocks).
     * Handles collisions and game over conditions.
     */
    update() {
        this.player.update();

        // Update and remove off-screen bullets
        this.bullets.forEach((bullet, index) => {
            bullet.update();
            if (bullet.y + bullet.height < 0) {
                this.bullets.splice(index, 1);
            }
        });

        // Update blocks, check for collisions with player and bullets
        // Iterate backwards to safely remove elements during iteration
        for (let i = this.blocks.length - 1; i >= 0; i--) {
            const block = this.blocks[i];
            block.update();

            // Check for collision between player and block
            if (this.checkCollision(this.player, block)) {
                this.lives--; // Player loses a life
                this.blocks.splice(i, 1); // Remove the block after collision
                if (this.lives <= 0) { // If lives run out, game is over
                    this.gameOver = true;
                    return; // Exit update loop immediately
                }
            }

            // Check for collision between bullets and blocks
            for (let j = this.bullets.length - 1; j >= 0; j--) {
                const bullet = this.bullets[j];
                if (this.checkCollision(bullet, block)) {
                    if (bullet.color === block.color) {
                        // Matching colors: remove both block and bullet, increase score
                        this.blocks.splice(i, 1);
                        this.bullets.splice(j, 1);
                        this.score += 10;
                        break; // Block is removed, no need to check other bullets against it
                    } else {
                        // Non-matching colors: remove bullet only
                        this.bullets.splice(j, 1);
                        // In hard mode, penalize for shooting wrong color
                        if (this.difficulty === DIFFICULTIES.hard) {
                            this.score -= 2;
                            if (this.score < 0) this.score = 0; // Score cannot go below zero
                        }
                    }
                }
            }

            // Remove blocks that have moved off the bottom of the screen
            if (block.y > GAME_HEIGHT) {
                this.blocks.splice(i, 1);
            }
        }
    }

    /**
     * Draws all game elements on the canvas.
     */
    draw() {
        this.ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT); // Clear the entire canvas

        this.player.draw(this.ctx); // Draw player
        this.bullets.forEach(bullet => bullet.draw(this.ctx)); // Draw all active bullets
        this.blocks.forEach(block => block.draw(this.ctx));   // Draw all active blocks

        // Display current score
        this.ctx.fillStyle = 'white';
        this.ctx.font = '20px Arial';
        this.ctx.fillText(`分數: ${this.score}`, 10, 30);

        // Display current lives
        this.ctx.fillText(`生命: ${this.lives}`, 10, 60);

        // Draw an indicator for the current bullet color
        this.ctx.fillStyle = BLOCK_COLORS[this.currentBulletColorIndex];
        this.ctx.fillRect(GAME_WIDTH - 40, 10, 30, 20);
        this.ctx.strokeStyle = 'white';
        this.ctx.strokeRect(GAME_WIDTH - 40, 10, 30, 20);
    }

    /**
     * Checks for collision between two rectangular objects.
     * @param {object} rect1 - The first rectangle object (must have x, y, width, height properties).
     * @param {object} rect2 - The second rectangle object (must have x, y, width, height properties).
     * @returns {boolean} - True if collision occurs, false otherwise.
     */
    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }

    /**
     * Spawns a new block at a random horizontal position at the top of the canvas.
     */
    spawnBlock() {
        if (this.gameOver) return; // Don't spawn blocks if game is over

        const randomX = Math.floor(Math.random() * (GAME_WIDTH - BLOCK_SIZE));
        const randomColor = BLOCK_COLORS[Math.floor(Math.random() * BLOCK_COLORS.length)];
        this.blocks.push(new Block(randomX, -BLOCK_SIZE, randomColor, this.difficulty.blockSpeed));
    }

    /**
     * Handles keydown events for player movement, shooting, and bullet color switching.
     * @param {KeyboardEvent} e - The keyboard event object.
     */
    handleKeyDown(e) {
        if (!this.gameRunning) return;

        if (e.key === 'ArrowLeft') {
            this.player.moveLeft();
        } else if (e.key === 'ArrowRight') {
            this.player.moveRight();
        } else if (e.key === ' ') { // Spacebar to shoot
            this.shoot();
        } else if (e.key === 'Shift') { // Shift key to change bullet color
            this.currentBulletColorIndex = (this.currentBulletColorIndex + 1) % BLOCK_COLORS.length;
        }
    }

    /**
     * Handles keyup events to stop player movement.
     * @param {KeyboardEvent} e - The keyboard event object.
     */
    handleKeyUp(e) {
        if (!this.gameRunning) return;

        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            this.player.stopMoving();
        }
    }

    /**
     * Creates and adds a new bullet to the game if the cooldown allows.
     */
    shoot() {
        const now = Date.now();
        if (now - this.lastBulletTime > BULLET_COOLDOWN) {
            const bulletColor = BLOCK_COLORS[this.currentBulletColorIndex];
            this.bullets.push(new Bullet(this.player.x + this.player.width / 2 - BULLET_WIDTH / 2, this.player.y, bulletColor));
            this.lastBulletTime = now;
        }
    }
}

// Create a new instance of the Game class to start the application
const game = new Game(canvas, ctx);

// Initially show the start screen and hide the game over screen
startScreen.classList.remove('hidden');
gameOverScreen.classList.add('hidden');
