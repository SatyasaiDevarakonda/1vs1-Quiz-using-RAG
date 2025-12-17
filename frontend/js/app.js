/**
 * Main Application
 * Handles UI interactions and coordinates socket events with game state
 */

// DOM Elements
const elements = {
    // Screens
    homeScreen: document.getElementById('home-screen'),
    waitingScreen: document.getElementById('waiting-screen'),
    quizScreen: document.getElementById('quiz-screen'),
    resultsScreen: document.getElementById('results-screen'),
    
    // Home Screen
    homeButtons: document.getElementById('home-buttons'),
    createForm: document.getElementById('create-form'),
    joinForm: document.getElementById('join-form'),
    btnCreate: document.getElementById('btn-create'),
    btnJoin: document.getElementById('btn-join'),
    createName: document.getElementById('create-name'),
    joinName: document.getElementById('join-name'),
    joinCode: document.getElementById('join-code'),
    createBack: document.getElementById('create-back'),
    joinBack: document.getElementById('join-back'),
    
    // Waiting Screen
    displayRoomCode: document.getElementById('display-room-code'),
    playerCount: document.getElementById('player-count'),
    playersList: document.getElementById('players-list'),
    waitingStatus: document.getElementById('waiting-status'),
    
    // Quiz Screen
    player1Score: document.getElementById('player1-score'),
    player2Score: document.getElementById('player2-score'),
    questionProgress: document.getElementById('question-progress'),
    timerCircle: document.getElementById('timer-circle'),
    timerText: document.getElementById('timer-text'),
    progressFill: document.getElementById('progress-fill'),
    questionText: document.getElementById('question-text'),
    optionsContainer: document.getElementById('options-container'),
    answerFeedback: document.getElementById('answer-feedback'),
    
    // Results Screen
    resultHeader: document.getElementById('result-header'),
    scoreboard: document.getElementById('scoreboard'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    
    // Error Toast
    errorToast: document.getElementById('error-toast')
};

/**
 * Initialize application
 */
function init() {
    // Connect to WebSocket
    socket.connect();
    
    // Register socket event handlers
    registerSocketHandlers();
    
    // Register UI event handlers
    registerUIHandlers();
}

/**
 * Register socket event handlers
 */
function registerSocketHandlers() {
    socket.on('error', handleError);
    socket.on('room_created', handleRoomCreated);
    socket.on('player_joined', handlePlayerJoined);
    socket.on('start_quiz', handleStartQuiz);
    socket.on('next_question', handleNextQuestion);
    socket.on('score_update', handleScoreUpdate);
    socket.on('answer_result', handleAnswerResult);
    socket.on('time_up', handleTimeUp);
    socket.on('game_over', handleGameOver);
    socket.on('player_disconnected', handlePlayerDisconnected);
}

/**
 * Register UI event handlers
 */
function registerUIHandlers() {
    // Home screen buttons
    elements.btnCreate.addEventListener('click', () => {
        elements.homeButtons.classList.add('hidden');
        elements.createForm.classList.remove('hidden');
        elements.createName.focus();
    });
    
    elements.btnJoin.addEventListener('click', () => {
        elements.homeButtons.classList.add('hidden');
        elements.joinForm.classList.remove('hidden');
        elements.joinName.focus();
    });
    
    elements.createBack.addEventListener('click', () => {
        elements.createForm.classList.add('hidden');
        elements.homeButtons.classList.remove('hidden');
    });
    
    elements.joinBack.addEventListener('click', () => {
        elements.joinForm.classList.add('hidden');
        elements.homeButtons.classList.remove('hidden');
    });
    
    // Form submissions
    elements.createForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = elements.createName.value.trim();
        if (name && socket.isConnected()) {
            gameState.setPlayerName(name);
            socket.send('create_room', { playerName: name });
        }
    });
    
    elements.joinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = elements.joinName.value.trim();
        const code = elements.joinCode.value.trim();
        if (name && code.length === 4 && socket.isConnected()) {
            gameState.setPlayerName(name);
            gameState.setRoomCode(code);
            socket.send('join_room', { playerName: name, roomCode: code });
        }
    });
    
    // Room code input - numbers only
    elements.joinCode.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
    });
    
    // Play again
    elements.btnPlayAgain.addEventListener('click', resetGame);
}

/**
 * Show specific screen
 */
function showScreen(screenName) {
    elements.homeScreen.classList.add('hidden');
    elements.waitingScreen.classList.add('hidden');
    elements.quizScreen.classList.add('hidden');
    elements.resultsScreen.classList.add('hidden');
    
    switch (screenName) {
        case 'home':
            elements.homeScreen.classList.remove('hidden');
            break;
        case 'waiting':
            elements.waitingScreen.classList.remove('hidden');
            break;
        case 'quiz':
            elements.quizScreen.classList.remove('hidden');
            break;
        case 'results':
            elements.resultsScreen.classList.remove('hidden');
            break;
    }
}

/**
 * Show error toast
 */
function showError(message) {
    elements.errorToast.textContent = message;
    elements.errorToast.classList.remove('hidden');
    setTimeout(() => {
        elements.errorToast.classList.add('hidden');
    }, 5000);
}

/**
 * Handle error event
 */
function handleError(data) {
    showError(data.message);
}

/**
 * Handle room created event
 */
function handleRoomCreated(data) {
    gameState.setRoomCode(data.roomCode);
    gameState.setPlayers([data.player]);
    gameState.setGameStatus('waiting');
    
    elements.displayRoomCode.textContent = data.roomCode;
    updatePlayersDisplay();
    showScreen('waiting');
}

/**
 * Handle player joined event
 */
function handlePlayerJoined(data) {
    gameState.setPlayers(data.players);
    gameState.setRoomCode(data.roomCode);
    gameState.setGameStatus('waiting');
    
    elements.displayRoomCode.textContent = data.roomCode;
    updatePlayersDisplay();
    
    if (data.isReady) {
        elements.waitingStatus.classList.add('ready');
        elements.waitingStatus.textContent = '🎮 Game starting in 3 seconds...';
    }
    
    showScreen('waiting');
}

/**
 * Update players display in waiting room
 */
function updatePlayersDisplay() {
    const players = gameState.players;
    elements.playerCount.textContent = players.length;
    
    let html = '';
    
    players.forEach((player, index) => {
        const isYou = gameState.isCurrentPlayer(player.name);
        html += `
            <div class="player-item ${isYou ? 'you' : ''}">
                <div class="player-info">
                    <div class="player-avatar ${index === 0 ? 'p1' : 'p2'}">
                        ${player.name.charAt(0).toUpperCase()}
                    </div>
                    <span class="player-name">
                        ${player.name}
                        ${isYou ? '<span class="you-tag">(You)</span>' : ''}
                    </span>
                </div>
                <span class="player-status">Ready</span>
            </div>
        `;
    });
    
    if (players.length < 2) {
        html += `
            <div class="player-item waiting">
                <div class="player-info">
                    <div class="player-avatar empty">?</div>
                    <span class="player-name" style="color: rgba(255,255,255,0.4)">
                        Waiting for opponent...
                    </span>
                </div>
                <div class="waiting-dots">
                    <span></span><span></span><span></span>
                </div>
            </div>
        `;
    }
    
    elements.playersList.innerHTML = html;
}

/**
 * Handle start quiz event
 */
function handleStartQuiz(data) {
    gameState.totalQuestions = data.totalQuestions;
    gameState.timePerQuestion = data.timePerQuestion;
    gameState.setGameStatus('playing');
    showScreen('quiz');
}

/**
 * Handle next question event
 */
function handleNextQuestion(data) {
    gameState.setCurrentQuestion(
        data.question,
        data.options,
        data.questionIndex,
        data.totalQuestions
    );
    gameState.setTimeLeft(data.timeLimit);
    
    // Update UI
    elements.questionProgress.textContent = 
        `Question ${data.questionIndex + 1} of ${data.totalQuestions}`;
    elements.progressFill.style.width = 
        `${((data.questionIndex + 1) / data.totalQuestions) * 100}%`;
    elements.questionText.textContent = data.question;
    
    // Render options
    renderOptions(data.options);
    
    // Hide feedback
    elements.answerFeedback.classList.add('hidden');
    
    // Start timer
    startTimer(data.timeLimit);
}

/**
 * Render question options
 */
function renderOptions(options) {
    const labels = ['A', 'B', 'C', 'D'];
    let html = '';
    
    options.forEach((option, index) => {
        html += `
            <button class="option-btn" data-answer="${option}">
                <span class="option-label">${labels[index]}</span>
                <span class="option-text">${option}</span>
            </button>
        `;
    });
    
    elements.optionsContainer.innerHTML = html;
    
    // Add click handlers
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.addEventListener('click', () => handleAnswerClick(btn));
    });
}

/**
 * Handle answer click
 */
function handleAnswerClick(btn) {
    if (gameState.selectedAnswer || gameState.answerResult) return;
    
    const answer = btn.dataset.answer;
    gameState.setSelectedAnswer(answer);
    
    // Visual feedback
    btn.classList.add('selected');
    
    // Disable all buttons
    document.querySelectorAll('.option-btn').forEach(b => b.disabled = true);
    
    // Send answer
    socket.send('submit_answer', {
        roomCode: gameState.roomCode,
        answer: answer,
        timeSpent: gameState.getTimeSpent()
    });
}

/**
 * Start timer
 */
function startTimer(duration) {
    const circumference = 2 * Math.PI * 16; // r = 16
    elements.timerCircle.style.strokeDasharray = circumference;
    
    gameState.startTimer(
        duration,
        // On tick
        (timeLeft) => {
            elements.timerText.textContent = timeLeft;
            
            // Update circle
            const offset = circumference * (1 - timeLeft / duration);
            elements.timerCircle.style.strokeDashoffset = offset;
            
            // Update color
            elements.timerCircle.classList.remove('warning', 'danger');
            if (timeLeft <= 5) {
                elements.timerCircle.classList.add('danger');
            } else if (timeLeft <= 10) {
                elements.timerCircle.classList.add('warning');
            }
        },
        // On complete
        () => {}
    );
}

/**
 * Handle score update event
 */
function handleScoreUpdate(data) {
    gameState.setPlayers(data.players);
    updateScoreHeader();
}

/**
 * Update score header
 */
function updateScoreHeader() {
    const players = gameState.players;
    if (players.length < 2) return;
    
    players.forEach((player, index) => {
        const isYou = gameState.isCurrentPlayer(player.name);
        const el = index === 0 ? elements.player1Score : elements.player2Score;
        
        el.className = `player-score ${isYou ? 'you' : ''}`;
        el.innerHTML = `
            <div class="avatar" style="background: ${index === 0 ? 'var(--primary)' : 'var(--secondary)'}">
                ${player.name.charAt(0).toUpperCase()}
            </div>
            <div class="info">
                <div class="name">${player.name}</div>
                <div class="score">${player.score} pts</div>
            </div>
            ${player.answered ? '<span class="answered">✓</span>' : ''}
        `;
    });
}

/**
 * Handle answer result event
 */
function handleAnswerResult(data) {
    gameState.setAnswerResult(data);
    gameState.stopTimer();
    
    // Update options display
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.disabled = true;
        const answer = btn.dataset.answer;
        
        if (answer === data.correctAnswer) {
            btn.classList.add('correct');
            btn.innerHTML += '<span class="option-indicator">✓ Correct</span>';
        } else if (answer === gameState.selectedAnswer && !data.correct) {
            btn.classList.add('incorrect');
        }
    });
    
    // Show feedback
    elements.answerFeedback.classList.remove('hidden', 'correct', 'incorrect');
    if (data.correct) {
        elements.answerFeedback.classList.add('correct');
        elements.answerFeedback.textContent = `🎉 Correct! +${data.pointsEarned} points`;
    } else {
        elements.answerFeedback.classList.add('incorrect');
        elements.answerFeedback.textContent = '❌ Incorrect!';
    }
}

/**
 * Handle time up event
 */
function handleTimeUp(data) {
    gameState.stopTimer();
    gameState.setAnswerResult({ correct: false, correctAnswer: data.correctAnswer, timeUp: true });
    gameState.setPlayers(data.players);
    
    // Update options display
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.disabled = true;
        const answer = btn.dataset.answer;
        
        if (answer === data.correctAnswer) {
            btn.classList.add('correct');
            btn.innerHTML += '<span class="option-indicator">✓ Correct</span>';
        } else if (answer === gameState.selectedAnswer) {
            btn.classList.add('incorrect');
        }
    });
    
    // Show feedback
    elements.answerFeedback.classList.remove('hidden', 'correct', 'incorrect');
    elements.answerFeedback.classList.add('incorrect');
    elements.answerFeedback.textContent = "⏰ Time's up!";
    
    updateScoreHeader();
}

/**
 * Handle game over event
 */
function handleGameOver(data) {
    gameState.stopTimer();
    gameState.setGameResults(data);
    gameState.setGameStatus('finished');
    
    const isWinner = data.winner === gameState.playerName;
    const isDraw = data.isDraw;
    
    // Render result header
    let headerClass = '';
    let emoji = '';
    let title = '';
    let subtitle = '';
    
    if (isDraw) {
        emoji = '🤝';
        title = "It's a Draw!";
        subtitle = 'Both players performed equally well';
    } else if (isWinner) {
        headerClass = 'win';
        emoji = '🏆';
        title = 'You Won!';
        subtitle = 'Congratulations on your victory!';
    } else {
        headerClass = 'lose';
        emoji = '😔';
        title = 'You Lost';
        subtitle = 'Better luck next time!';
    }
    
    elements.resultHeader.className = `result-header ${headerClass}`;
    elements.resultHeader.innerHTML = `
        <div class="emoji">${emoji}</div>
        <h2>${title}</h2>
        <p>${subtitle}</p>
    `;
    
    // Sort players by score
    const sortedPlayers = [...data.players].sort((a, b) => b.score - a.score);
    
    // Render scoreboard
    let scoreboardHtml = '';
    sortedPlayers.forEach((player, index) => {
        const isYou = gameState.isCurrentPlayer(player.name);
        const isTopPlayer = index === 0 && !isDraw;
        const accuracy = Math.round((player.correctAnswers / player.totalQuestions) * 100);
        
        scoreboardHtml += `
            <div class="scoreboard-item ${isTopPlayer ? 'winner' : ''} ${isYou ? 'you' : ''}">
                <div class="scoreboard-top">
                    <div class="scoreboard-player">
                        <div class="scoreboard-rank">${isTopPlayer && !isDraw ? '👑' : index + 1}</div>
                        <div class="scoreboard-name">
                            ${player.name}
                            ${isYou ? '<span class="you-tag">(You)</span>' : ''}
                        </div>
                    </div>
                    <div class="scoreboard-score">
                        <div class="points">${player.score}</div>
                        <div class="label">points</div>
                    </div>
                </div>
                <div class="accuracy-bar">
                    <div class="accuracy-fill" style="width: ${accuracy}%"></div>
                </div>
                <div class="accuracy-text">${accuracy}% accuracy (${player.correctAnswers}/${player.totalQuestions})</div>
            </div>
        `;
    });
    
    elements.scoreboard.innerHTML = scoreboardHtml;
    
    showScreen('results');
}

/**
 * Handle player disconnected event
 */
function handlePlayerDisconnected(data) {
    showError(data.message);
    gameState.stopTimer();
    gameState.setGameStatus('finished');
    
    // Show basic results screen
    elements.resultHeader.className = 'result-header';
    elements.resultHeader.innerHTML = `
        <div class="emoji">🚪</div>
        <h2>Game Ended</h2>
        <p>Your opponent disconnected</p>
    `;
    elements.scoreboard.innerHTML = '';
    
    showScreen('results');
}

/**
 * Reset game and return to home
 */
function resetGame() {
    gameState.reset();
    
    // Reset forms
    elements.createName.value = '';
    elements.joinName.value = '';
    elements.joinCode.value = '';
    elements.createForm.classList.add('hidden');
    elements.joinForm.classList.add('hidden');
    elements.homeButtons.classList.remove('hidden');
    elements.waitingStatus.classList.remove('ready');
    elements.waitingStatus.textContent = 'Waiting for another player to join';
    
    showScreen('home');
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
