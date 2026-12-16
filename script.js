
// =====================================
// OTHELLO HW07
// =====================================

// Constants
const EMPTY = 0;
const BLACK = 1;
const WHITE = -1;

const SIZE = 8;

// Directions
const directions = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
];

// Board
let board = [];
let currentPlayer = BLACK;
let difficulty = "normal";
let gameStarted = false;
let gameOver = false;
let muted = false;
let cpuTimer = null;
let messageText = "";

// DOM
const boardElement = document.getElementById("board");

const blackScoreElement = document.getElementById("blackScore");
const whiteScoreElement = document.getElementById("whiteScore");

const turnText = document.getElementById("turnText");
const difficultyText = document.getElementById("difficultyText");
const messageElement = document.getElementById("message");

const humanCard = document.getElementById("humanCard");
const cpuCard = document.getElementById("cpuCard");

const resultArea = document.getElementById("resultArea");
const resultTitle = document.getElementById("resultTitle");
const resultScore = document.getElementById("resultScore");

const difficultySelect = document.getElementById("difficultySelect");

const bgm = document.getElementById("bgm");
const putSound = document.getElementById("putSound");
const flipSound = document.getElementById("flipSound");
const winSound = document.getElementById("winSound");
const loseSound = document.getElementById("loseSound");


// =====================================
// AUDIO
// =====================================

function playSound(audio) {
    if (muted) return;

    audio.currentTime = 0;

    audio.play().catch(() => {
        // 音声ファイルがない場合や再生できない場合は無視
    });
}

function startBGM() {
    if (muted) return;

    bgm.volume = 0.35;
    bgm.play().catch(() => {});
}

document.getElementById("soundToggle").addEventListener("click", () => {

    muted = !muted;

    bgm.muted = muted;
    putSound.muted = muted;
    flipSound.muted = muted;
    winSound.muted = muted;
    loseSound.muted = muted;

    document.getElementById("soundToggle").textContent =
        muted ? "SOUND: OFF" : "SOUND: ON";

    if (!muted && gameStarted) {
        startBGM();
    }
});


// =====================================
// DIFFICULTY THEME
// =====================================

function setTheme(level) {

    document.body.classList.remove(
        "theme-easy",
        "theme-normal",
        "theme-hard"
    );

    document.body.classList.add("theme-" + level);

    difficultyText.textContent = level.toUpperCase();
}

difficultySelect.addEventListener("change", () => {
    setTheme(difficultySelect.value);
});


// =====================================
// BOARD INITIALIZATION
// =====================================

function initializeBoard() {

    board = Array.from(
        { length: SIZE },
        () => Array(SIZE).fill(EMPTY)
    );

    board[3][3] = WHITE;
    board[3][4] = BLACK;

    board[4][3] = BLACK;
    board[4][4] = WHITE;

    currentPlayer = BLACK;
    gameOver = false;

    messageText = "Choose a position to place your stone.";

    resultArea.classList.add("hidden");

    renderBoard();
    updateStatus();
}


// =====================================
// POSITION CHECK
// =====================================

function isInside(r, c) {

    return (
        r >= 0 &&
        r < SIZE &&
        c >= 0 &&
        c < SIZE
    );
}


// =====================================
// GET FLIPPED STONES
// =====================================

function getFlips(position, r, c, player) {

    if (!isInside(r, c) || position[r][c] !== EMPTY) {
        return [];
    }

    let allFlips = [];

    for (const [dr, dc] of directions) {

        let nr = r + dr;
        let nc = c + dc;

        let temp = [];

        while (
            isInside(nr, nc) &&
            position[nr][nc] === -player
        ) {

            temp.push([nr, nc]);

            nr += dr;
            nc += dc;
        }

        if (
            temp.length > 0 &&
            isInside(nr, nc) &&
            position[nr][nc] === player
        ) {

            allFlips.push(...temp);
        }
    }

    return allFlips;
}


// =====================================
// LEGAL MOVES
// =====================================

function getLegalMoves(position, player) {

    let moves = [];

    for (let r = 0; r < SIZE; r++) {

        for (let c = 0; c < SIZE; c++) {

            if (
                position[r][c] === EMPTY &&
                getFlips(position, r, c, player).length > 0
            ) {

                moves.push([r, c]);
            }
        }
    }

    return moves;
}


// =====================================
// APPLY MOVE
// =====================================

function applyMove(position, r, c, player) {

    let flips = getFlips(position, r, c, player);

    if (flips.length === 0) {
        return null;
    }

    let newBoard = position.map(row => [...row]);

    newBoard[r][c] = player;

    for (const [fr, fc] of flips) {
        newBoard[fr][fc] = player;
    }

    return newBoard;
}


// =====================================
// BOARD SCORE
// =====================================

function countStones(position) {

    let black = 0;
    let white = 0;

    for (let r = 0; r < SIZE; r++) {

        for (let c = 0; c < SIZE; c++) {

            if (position[r][c] === BLACK) black++;
            if (position[r][c] === WHITE) white++;
        }
    }

    return { black, white };
}


// =====================================
// RENDER BOARD
// =====================================

function renderBoard() {

    boardElement.innerHTML = "";

    const legalMoves =
        gameStarted && !gameOver && currentPlayer === BLACK
            ? getLegalMoves(board, BLACK)
            : [];

    const legalSet = new Set(
        legalMoves.map(([r, c]) => `${r},${c}`)
    );

    for (let r = 0; r < SIZE; r++) {

        for (let c = 0; c < SIZE; c++) {

            const cell = document.createElement("button");

            cell.className = "cell";
            cell.type = "button";

            const value = board[r][c];

            if (value !== EMPTY) {

                const stone = document.createElement("div");

                stone.className =
                    "stone " + (value === BLACK ? "black" : "white");

                cell.appendChild(stone);

            } else if (legalSet.has(`${r},${c}`)) {

                const dot = document.createElement("div");

                dot.className = "legal-dot";

                cell.appendChild(dot);
            }

            const isLegal = legalSet.has(`${r},${c}`);

            cell.disabled = !isLegal;

            cell.setAttribute(
                "aria-label",
                `Row ${r + 1}, Column ${c + 1}`
            );

            cell.addEventListener("click", () => {
                handleHumanMove(r, c);
            });

            boardElement.appendChild(cell);
        }
    }
}


// =====================================
// UPDATE STATUS
// =====================================

function updateStatus() {

    const scores = countStones(board);

    blackScoreElement.textContent = scores.black;
    whiteScoreElement.textContent = scores.white;

    humanCard.classList.toggle(
        "active",
        currentPlayer === BLACK && !gameOver
    );

    cpuCard.classList.toggle(
        "active",
        currentPlayer === WHITE && !gameOver
    );

    if (!gameOver) {

        turnText.textContent =
            currentPlayer === BLACK ? "YOUR TURN" : "CPU TURN";
    }

    messageElement.textContent = messageText;
}


// =====================================
// HUMAN MOVE
// =====================================

function handleHumanMove(r, c) {

    if (
        !gameStarted ||
        gameOver ||
        currentPlayer !== BLACK
    ) {
        return;
    }

    const newBoard = applyMove(board, r, c, BLACK);

    if (!newBoard) return;

    const flips = getFlips(board, r, c, BLACK);

    board = newBoard;

    playSound(putSound);

    if (flips.length > 0) {
        playSound(flipSound);
    }

    messageText = "Your move completed.";

    continueAfterMove(WHITE);
}


// =====================================
// TURN MANAGEMENT / PASS
// =====================================

function continueAfterMove(nextPlayer) {

    if (gameOver) return;

    const nextMoves = getLegalMoves(board, nextPlayer);
    const otherMoves = getLegalMoves(board, -nextPlayer);

    // Both players cannot move
    if (nextMoves.length === 0 && otherMoves.length === 0) {

        finishGame();
        return;
    }

    // Pass
    if (nextMoves.length === 0) {

        currentPlayer = -nextPlayer;

        messageText =
            currentPlayer === BLACK
                ? "You have no legal moves. Turn skipped."
                : "CPU has no legal moves. Turn skipped.";

    } else {

        currentPlayer = nextPlayer;

        messageText =
            currentPlayer === BLACK
                ? "Your turn."
                : "CPU's turn.";
    }

    renderBoard();
    updateStatus();

    if (currentPlayer === WHITE) {
        scheduleCpuMove();
    }
}


// =====================================
// CPU TURN
// =====================================

function scheduleCpuMove() {

    clearTimeout(cpuTimer);

    // Small delay for screen update, no thinking animation
    cpuTimer = setTimeout(() => {

        if (gameOver || !gameStarted || currentPlayer !== WHITE) {
            return;
        }

        const moves = getLegalMoves(board, WHITE);

        if (moves.length === 0) {
            continueAfterMove(WHITE);
            return;
        }

        const move = chooseCpuMove();

        if (!move) return;

        const [r, c] = move;

        const flips = getFlips(board, r, c, WHITE);

        board = applyMove(board, r, c, WHITE);

        playSound(putSound);

        if (flips.length > 0) {
            playSound(flipSound);
        }

        messageText = "CPU completed its move.";

        continueAfterMove(BLACK);

    }, 350);
}


// =====================================
// EASY AI
// =====================================

function chooseEasyMove(moves) {

    const index = Math.floor(Math.random() * moves.length);

    return moves[index];
}


// =====================================
// POSITION WEIGHTS
// =====================================

const weights = [
    [100, -20, 10, 5, 5, 10, -20, 100],
    [-20, -50, -2, -2, -2, -2, -50, -20],
    [10, -2, 5, 2, 2, 5, -2, 10],
    [5, -2, 2, 1, 1, 2, -2, 5],
    [5, -2, 2, 1, 1, 2, -2, 5],
    [10, -2, 5, 2, 2, 5, -2, 10],
    [-20, -50, -2, -2, -2, -2, -50, -20],
    [100, -20, 10, 5, 5, 10, -20, 100]
];


// =====================================
// EVALUATION FUNCTION
// =====================================

function evaluateBoard(position) {

    let score = 0;
    let empty = 0;

    for (let r = 0; r < SIZE; r++) {

        for (let c = 0; c < SIZE; c++) {

            if (position[r][c] === WHITE) {
                score += weights[r][c];
            }

            if (position[r][c] === BLACK) {
                score -= weights[r][c];
            }

            if (position[r][c] === EMPTY) {
                empty++;
            }
        }
    }

    const whiteMoves = getLegalMoves(position, WHITE).length;
    const blackMoves = getLegalMoves(position, BLACK).length;

    // Mobility
    score += (whiteMoves - blackMoves) * 5;

    // Disc count becomes more important near the end
    const scores = countStones(position);

    const discDifference = scores.white - scores.black;

    if (empty < 15) {
        score += discDifference * 4;
    } else {
        score += discDifference;
    }

    return score;
}


// =====================================
// NORMAL AI
// =====================================

function chooseNormalMove(moves) {

    let bestScore = -Infinity;
    let bestMoves = [];

    for (const [r, c] of moves) {

        const newBoard = applyMove(board, r, c, WHITE);

        let score = evaluateBoard(newBoard);

        if (score > bestScore) {

            bestScore = score;
            bestMoves = [[r, c]];

        } else if (score === bestScore) {

            bestMoves.push([r, c]);
        }
    }

    return bestMoves[
        Math.floor(Math.random() * bestMoves.length)
    ];
}


// =====================================
// HARD AI - MINIMAX + ALPHA BETA
// =====================================

function minimax(position, depth, alpha, beta, player) {

    const moves = getLegalMoves(position, player);
    const opponentMoves = getLegalMoves(position, -player);

    // End game
    if (moves.length === 0 && opponentMoves.length === 0) {

        const scores = countStones(position);

        return (scores.white - scores.black) * 10000;
    }

    if (depth === 0) {
        return evaluateBoard(position);
    }

    // Pass
    if (moves.length === 0) {

        return minimax(
            position,
            depth - 1,
            alpha,
            beta,
            -player
        );
    }

    // CPU (WHITE) maximizes score
    if (player === WHITE) {

        let best = -Infinity;

        for (const [r, c] of moves) {

            const next = applyMove(position, r, c, player);

            const score = minimax(
                next,
                depth - 1,
                alpha,
                beta,
                BLACK
            );

            best = Math.max(best, score);
            alpha = Math.max(alpha, best);

            if (beta <= alpha) break;
        }

        return best;
    }

    // Human (BLACK) minimizes score
    else {

        let best = Infinity;

        for (const [r, c] of moves) {

            const next = applyMove(position, r, c, player);

            const score = minimax(
                next,
                depth - 1,
                alpha,
                beta,
                WHITE
            );

            best = Math.min(best, score);
            beta = Math.min(beta, best);

            if (beta <= alpha) break;
        }

        return best;
    }
}


function chooseHardMove(moves) {

    const emptyCount = countStones(board);

    const totalStones = emptyCount.black + emptyCount.white;
    const remaining = 64 - totalStones;

    // Increase search depth near the end
    let depth = 4;

    if (remaining <= 20) depth = 5;
    if (remaining <= 10) depth = 6;

    let bestScore = -Infinity;
    let bestMoves = [];

    for (const [r, c] of moves) {

        const next = applyMove(board, r, c, WHITE);

        const score = minimax(
            next,
            depth - 1,
            -Infinity,
            Infinity,
            BLACK
        );

        if (score > bestScore) {

            bestScore = score;
            bestMoves = [[r, c]];

        } else if (score === bestScore) {

            bestMoves.push([r, c]);
        }
    }

    return bestMoves[
        Math.floor(Math.random() * bestMoves.length)
    ];
}


// =====================================
// SELECT CPU MOVE
// =====================================

function chooseCpuMove() {

    const moves = getLegalMoves(board, WHITE);

    if (moves.length === 0) return null;

    if (difficulty === "easy") {
        return chooseEasyMove(moves);
    }

    if (difficulty === "normal") {
        return chooseNormalMove(moves);
    }

    if (difficulty === "hard") {
        return chooseHardMove(moves);
    }

    return chooseEasyMove(moves);
}


// =====================================
// GAME END
// =====================================

function finishGame() {

    gameOver = true;

    clearTimeout(cpuTimer);

    bgm.pause();
    bgm.currentTime = 0;

    const scores = countStones(board);

    let result;

    if (scores.black > scores.white) {

        result = "YOU WIN!";
        playSound(winSound);

    } else if (scores.black < scores.white) {

        result = "YOU LOSE!";
        playSound(loseSound);

    } else {

        result = "DRAW!";
    }

    turnText.textContent = "GAME OVER";

    messageText = result;

    resultTitle.textContent = result;

    resultScore.textContent =
        `PLAYER ${scores.black} - ${scores.white} CPU`;

    resultArea.classList.remove("hidden");

    renderBoard();
    updateStatus();
}


// =====================================
// START GAME
// =====================================

function startGame() {

    clearTimeout(cpuTimer);

    difficulty = difficultySelect.value;

    setTheme(difficulty);

    gameStarted = true;

    difficultySelect.disabled = true;

    initializeBoard();

    startBGM();

    document.getElementById("startButton").disabled = true;
    document.getElementById("restartButton").disabled = false;
    document.getElementById("menuButton").disabled = false;
}


// =====================================
// RESTART
// =====================================

function restartGame() {

    if (!gameStarted) return;

    clearTimeout(cpuTimer);

    initializeBoard();

    if (!muted && bgm.paused) {
        startBGM();
    }
}


// =====================================
// BACK TO SETTINGS
// =====================================

function backToSettings() {

    clearTimeout(cpuTimer);

    gameStarted = false;
    gameOver = false;

    bgm.pause();
    bgm.currentTime = 0;

    difficultySelect.disabled = false;

    document.getElementById("startButton").disabled = false;
    document.getElementById("restartButton").disabled = true;

    resultArea.classList.add("hidden");

    boardElement.innerHTML = "";

    turnText.textContent = "SELECT DIFFICULTY";
    messageText = "Choose difficulty and start a new game.";

    messageElement.textContent = messageText;

    setTheme(difficultySelect.value);
}


// =====================================
// BUTTON EVENTS
// =====================================

document.getElementById("startButton")
    .addEventListener("click", startGame);

document.getElementById("restartButton")
    .addEventListener("click", restartGame);

document.getElementById("menuButton")
    .addEventListener("click", backToSettings);

document.getElementById("resultRestart")
    .addEventListener("click", restartGame);


// =====================================
// INITIAL DISPLAY
// =====================================

setTheme(difficultySelect.value);

document.getElementById("restartButton").disabled = true;
document.getElementById("menuButton").disabled = true;