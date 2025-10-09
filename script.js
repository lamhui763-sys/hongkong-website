// Game Configuration
const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 5;

// Game State
let canvas;
let ctx;
let snake;
let food;
let direction;
let nextDirection;
let gameLoop;
let score;
let highScore;
let isGameRunning;

// Direction Constants
const DIRECTIONS = {
    UP: { x: 0, y: -1 },
    DOWN: { x: 0, y: 1 },
    LEFT: { x: -1, y: 0 },
    RIGHT: { x: 1, y: 0 }
};

// Initialize the game
function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    // Load high score from localStorage
    highScore = localStorage.getItem('snakeHighScore') || 0;
    document.getElementById('highScore').textContent = highScore;
    
    // Event listeners
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('click', restartGame);
    document.addEventListener('keydown', handleKeyPress);
    
    // Mobile control buttons
    document.querySelectorAll('.arrow-key').forEach(button => {
        button.addEventListener('click', () => {
            const dir = button.getAttribute('data-direction');
            handleMobileControl(dir);
        });
    });
    
    // Adjust canvas for mobile
    adjustCanvasSize();
    window.addEventListener('resize', adjustCanvasSize);
}

// Adjust canvas size for mobile devices
function adjustCanvasSize() {
    if (window.innerWidth < 500) {
        canvas.width = 300;
        canvas.height = 300;
        // Also adjust overlay screens
        document.querySelectorAll('.start-screen, .game-over').forEach(el => {
            el.style.width = '300px';
            el.style.height = '300px';
        });
    } else {
        canvas.width = 400;
        canvas.height = 400;
        document.querySelectorAll('.start-screen, .game-over').forEach(el => {
            el.style.width = '400px';
            el.style.height = '400px';
        });
    }
}

// Start the game
function startGame() {
    // Hide start screen
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameOver').classList.add('hidden');
    
    // Initialize game state
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    
    direction = DIRECTIONS.RIGHT;
    nextDirection = DIRECTIONS.RIGHT;
    score = 0;
    isGameRunning = true;
    
    updateScore();
    spawnFood();
    
    // Start game loop
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(update, INITIAL_SPEED);
}

// Restart the game
function restartGame() {
    startGame();
}

// Handle keyboard input
function handleKeyPress(e) {
    if (!isGameRunning) return;
    
    switch(e.key) {
        case 'ArrowUp':
            if (direction !== DIRECTIONS.DOWN) {
                nextDirection = DIRECTIONS.UP;
            }
            e.preventDefault();
            break;
        case 'ArrowDown':
            if (direction !== DIRECTIONS.UP) {
                nextDirection = DIRECTIONS.DOWN;
            }
            e.preventDefault();
            break;
        case 'ArrowLeft':
            if (direction !== DIRECTIONS.RIGHT) {
                nextDirection = DIRECTIONS.LEFT;
            }
            e.preventDefault();
            break;
        case 'ArrowRight':
            if (direction !== DIRECTIONS.LEFT) {
                nextDirection = DIRECTIONS.RIGHT;
            }
            e.preventDefault();
            break;
    }
}

// Handle mobile control buttons
function handleMobileControl(dir) {
    if (!isGameRunning) return;
    
    switch(dir) {
        case 'up':
            if (direction !== DIRECTIONS.DOWN) {
                nextDirection = DIRECTIONS.UP;
            }
            break;
        case 'down':
            if (direction !== DIRECTIONS.UP) {
                nextDirection = DIRECTIONS.DOWN;
            }
            break;
        case 'left':
            if (direction !== DIRECTIONS.RIGHT) {
                nextDirection = DIRECTIONS.LEFT;
            }
            break;
        case 'right':
            if (direction !== DIRECTIONS.LEFT) {
                nextDirection = DIRECTIONS.RIGHT;
            }
            break;
    }
}

// Main game update function
function update() {
    if (!isGameRunning) return;
    
    direction = nextDirection;
    
    // Calculate new head position
    const head = { ...snake[0] };
    head.x += direction.x;
    head.y += direction.y;
    
    // Check wall collision
    const gridSize = canvas.width / CELL_SIZE;
    if (head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize) {
        gameOver();
        return;
    }
    
    // Check self collision
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        gameOver();
        return;
    }
    
    // Add new head
    snake.unshift(head);
    
    // Check food collision
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        updateScore();
        spawnFood();
        
        // Increase speed slightly
        if (gameLoop) clearInterval(gameLoop);
        const newSpeed = Math.max(50, INITIAL_SPEED - score);
        gameLoop = setInterval(update, newSpeed);
    } else {
        // Remove tail if no food eaten
        snake.pop();
    }
    
    draw();
}

// Spawn food at random location
function spawnFood() {
    const gridSize = canvas.width / CELL_SIZE;
    let newFood;
    
    do {
        newFood = {
            x: Math.floor(Math.random() * gridSize),
            y: Math.floor(Math.random() * gridSize)
        };
    } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    
    food = newFood;
}

// Draw everything on canvas
function draw() {
    // Clear canvas
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid
    ctx.strokeStyle = '#16213e';
    ctx.lineWidth = 1;
    for (let i = 0; i <= canvas.width; i += CELL_SIZE) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
    }
    
    // Draw snake
    snake.forEach((segment, index) => {
        ctx.fillStyle = index === 0 ? '#4ecca3' : '#45b393';
        ctx.fillRect(
            segment.x * CELL_SIZE + 1,
            segment.y * CELL_SIZE + 1,
            CELL_SIZE - 2,
            CELL_SIZE - 2
        );
        
        // Add eyes to head
        if (index === 0) {
            ctx.fillStyle = '#1a1a2e';
            const eyeSize = 3;
            const eyeOffsetX = direction.x !== 0 ? (direction.x > 0 ? 12 : 4) : 8;
            const eyeOffsetY = direction.y !== 0 ? (direction.y > 0 ? 12 : 4) : 8;
            
            if (direction.x !== 0) {
                ctx.fillRect(segment.x * CELL_SIZE + eyeOffsetX, segment.y * CELL_SIZE + 5, eyeSize, eyeSize);
                ctx.fillRect(segment.x * CELL_SIZE + eyeOffsetX, segment.y * CELL_SIZE + 12, eyeSize, eyeSize);
            } else {
                ctx.fillRect(segment.x * CELL_SIZE + 5, segment.y * CELL_SIZE + eyeOffsetY, eyeSize, eyeSize);
                ctx.fillRect(segment.x * CELL_SIZE + 12, segment.y * CELL_SIZE + eyeOffsetY, eyeSize, eyeSize);
            }
        }
    });
    
    // Draw food
    ctx.fillStyle = '#ee5a6f';
    ctx.beginPath();
    ctx.arc(
        food.x * CELL_SIZE + CELL_SIZE / 2,
        food.y * CELL_SIZE + CELL_SIZE / 2,
        CELL_SIZE / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Add shine to food
    ctx.fillStyle = '#ff6b81';
    ctx.beginPath();
    ctx.arc(
        food.x * CELL_SIZE + CELL_SIZE / 2 - 2,
        food.y * CELL_SIZE + CELL_SIZE / 2 - 2,
        3,
        0,
        Math.PI * 2
    );
    ctx.fill();
}

// Update score display
function updateScore() {
    document.getElementById('score').textContent = score;
    
    if (score > highScore) {
        highScore = score;
        document.getElementById('highScore').textContent = highScore;
        localStorage.setItem('snakeHighScore', highScore);
    }
}

// Game over
function gameOver() {
    isGameRunning = false;
    clearInterval(gameLoop);
    
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').classList.remove('hidden');
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', init);
