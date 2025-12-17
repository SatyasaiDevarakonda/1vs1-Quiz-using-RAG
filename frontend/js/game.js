/**
 * Game State Manager
 * Manages all game state and provides methods for state updates
 */

class GameState {
    constructor() {
        this.reset();
    }

    /**
     * Reset all state to initial values
     */
    reset() {
        this.playerName = '';
        this.roomCode = '';
        this.players = [];
        this.gameStatus = 'idle'; // idle, waiting, playing, finished
        this.currentQuestion = null;
        this.questionIndex = 0;
        this.totalQuestions = 0;
        this.timeLeft = 0;
        this.timePerQuestion = 15;
        this.selectedAnswer = null;
        this.answerResult = null;
        this.gameResults = null;
        this.timerInterval = null;
    }

    /**
     * Set player name
     */
    setPlayerName(name) {
        this.playerName = name.trim();
    }

    /**
     * Set room code
     */
    setRoomCode(code) {
        this.roomCode = code;
    }

    /**
     * Set players list
     */
    setPlayers(players) {
        this.players = players;
    }

    /**
     * Set game status
     */
    setGameStatus(status) {
        this.gameStatus = status;
    }

    /**
     * Set current question
     */
    setCurrentQuestion(question, options, index, total) {
        this.currentQuestion = { question, options };
        this.questionIndex = index;
        this.totalQuestions = total;
        this.selectedAnswer = null;
        this.answerResult = null;
    }

    /**
     * Set time left
     */
    setTimeLeft(time) {
        this.timeLeft = time;
    }

    /**
     * Set selected answer
     */
    setSelectedAnswer(answer) {
        this.selectedAnswer = answer;
    }

    /**
     * Set answer result
     */
    setAnswerResult(result) {
        this.answerResult = result;
    }

    /**
     * Set game results
     */
    setGameResults(results) {
        this.gameResults = results;
    }

    /**
     * Start timer countdown
     */
    startTimer(duration, onTick, onComplete) {
        this.stopTimer();
        this.timeLeft = duration;
        
        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            onTick(this.timeLeft);
            
            if (this.timeLeft <= 0) {
                this.stopTimer();
                onComplete();
            }
        }, 1000);
    }

    /**
     * Stop timer
     */
    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    /**
     * Check if current user is the player
     */
    isCurrentPlayer(name) {
        return name === this.playerName;
    }

    /**
     * Calculate time spent
     */
    getTimeSpent() {
        return this.timePerQuestion - this.timeLeft;
    }
}

// Global game state instance
const gameState = new GameState();
