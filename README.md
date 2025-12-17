# Quiz 1v1 - FastAPI + SQLite + Vanilla JS

A real-time 1v1 quiz battle platform built with FastAPI, SQLite, and vanilla HTML/CSS/JavaScript.

---

## 🚀 How to Run the Project

### Prerequisites
- Python 3.9+ installed
- pip (Python package manager)

### Step 1: Clone/Download the Project
```bash
cd quiz-1v1-fastapi
```

### Step 2: Create Virtual Environment (Recommended)
```bash
python -m venv venv

# Activate on Windows
venv\Scripts\activate

# Activate on macOS/Linux
source venv/bin/activate
```

### Step 3: Install Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### Step 4: Seed the Database
```bash
python seed_questions.py
```
This creates `quiz1v1.db` and populates it with 25 questions.

### Step 5: Run the Server
```bash
python main.py
```
Server runs on `http://localhost:8000`

### Step 6: Play the Game
1. Open `http://localhost:8000` in **two browser tabs**
2. Tab 1: Click "Create Room" → Enter name → Get room code
3. Tab 2: Click "Join Room" → Enter name + room code
4. Game starts automatically when 2 players join!

---

## 📁 File-wise Code Explanation

### Backend Files (Python/FastAPI)

#### 1. `requirements.txt`
**Purpose:** Lists all Python dependencies for the project.

**What it contains:**
- `fastapi` - Modern async web framework
- `uvicorn` - ASGI server to run FastAPI
- `websockets` - WebSocket protocol support
- `sqlalchemy` - ORM for database operations
- `aiosqlite` - Async SQLite driver
- `pydantic` - Data validation
- `python-dotenv` - Environment variable handling

**Why needed:** Without this, `pip install -r requirements.txt` cannot install the necessary packages.

---

#### 2. `database.py`
**Purpose:** Database connection and session management.

**What it does:**
- Creates SQLAlchemy engine connected to `quiz1v1.db` (SQLite file)
- Configures `check_same_thread=False` for SQLite thread safety
- Provides `SessionLocal` factory for creating database sessions
- Exports `get_db()` generator for FastAPI dependency injection
- Exports `init_db()` to create all tables on startup

**Why needed:** Centralizes all database configuration. Other files simply import `SessionLocal` or use `get_db()` as a dependency.

---

#### 3. `models.py`
**Purpose:** SQLAlchemy ORM models defining database schema.

**What it defines:**

| Model | Purpose |
|-------|---------|
| `Question` | Stores quiz questions with options, correct answer, subject, difficulty |
| `Room` | Stores game room state - code, status, current question, settings |
| `Player` | Stores player info - socket ID, name, score (linked to Room) |
| `PlayerAnswer` | Stores each answer submitted - correctness, time spent, points |

**Key design decisions:**
- `Room.question_ids` stored as JSON array (no separate join table needed)
- `Player` has foreign key to `Room` with cascade delete
- `PlayerAnswer` tracks complete answer history for analytics

**Why needed:** These models create the database tables and provide Python classes for all CRUD operations.

---

#### 4. `game_manager.py`
**Purpose:** Core game logic and WebSocket connection management.

**Contains two classes:**

**ConnectionManager:**
- Tracks active WebSocket connections (`socket_id → WebSocket`)
- Manages room memberships (`room_code → Set of socket_ids`)
- Handles `connect()`, `disconnect()`, `join_room()`
- Provides `send_personal()` and `broadcast_to_room()` for messaging

**GameManager:**
- `create_room()` - Generates 4-digit code, selects random questions, creates Room in DB
- `join_room()` - Validates room, adds player, triggers auto-start when 2 players
- `start_game()` - Changes status to "playing", emits start event
- `send_question()` - Sends current question, starts server-side timer
- `submit_answer()` - Validates answer, calculates score, broadcasts updates
- `handle_time_up()` - Marks unanswered players, reveals correct answer
- `next_question()` - Advances to next or triggers game_over
- `handle_disconnect()` - Cleans up room, notifies opponent

**Why needed:** This is the game engine. All multiplayer logic, scoring, and real-time coordination happens here. Separating it from `main.py` keeps the codebase organized.

---

#### 5. `seed_questions.py`
**Purpose:** Populates database with 25 sample questions.

**What it does:**
- Defines `sample_questions` list with questions across 5 subjects
- Connects to database, clears existing questions
- Inserts all sample questions

**Run with:** `python seed_questions.py`

**Why needed:** Phase 1 uses static questions (no AI). This provides immediate playable content.

---

#### 6. `main.py`
**Purpose:** FastAPI application entry point.

**What it sets up:**
- FastAPI app with lifespan handler (initializes DB on startup)
- CORS middleware (allows all origins for development)
- Static file serving for frontend
- REST endpoints: `/` (serves HTML), `/api/health`, `/api/questions/count`, `/api/rooms/active`
- **WebSocket endpoint `/ws`** - The critical real-time connection point

**WebSocket flow:**
1. Client connects → Server generates UUID as `socket_id`
2. Server sends `connected` event with socket ID
3. Client sends events (`create_room`, `join_room`, `submit_answer`)
4. Server processes via `game_manager` methods
5. On disconnect → cleanup via `handle_disconnect()`

**Why needed:** This is the main file that boots the entire backend. Running `python main.py` starts everything.

---

### Frontend Files (HTML/CSS/JavaScript)

#### 7. `index.html`
**Purpose:** Single HTML page containing all UI structure.

**Structure:**
- Connection status indicator (top-right)
- Error toast container
- 4 screens (shown/hidden via JavaScript):
  - **Home Screen:** Create/Join buttons and forms
  - **Waiting Screen:** Room code display, player list
  - **Quiz Screen:** Scores, timer, question, options
  - **Results Screen:** Winner display, scoreboard

**Why needed:** Entry point for the browser. Contains all DOM elements that JavaScript manipulates.

---

#### 8. `css/styles.css`
**Purpose:** Complete styling for the application.

**What it includes:**
- CSS variables for colors (primary, secondary, success, error)
- Base styles (reset, body gradient background)
- Card component with glassmorphism effect
- Button styles (primary gradient, secondary outlined)
- Form inputs with focus states
- Waiting room player cards
- Quiz screen: timer circle SVG, option buttons with states
- Results scoreboard with accuracy bars
- Animations (bounce for loading dots, slideDown for toast)

**Why needed:** Provides the polished visual appearance matching the React version.

---

#### 9. `js/socket.js`
**Purpose:** WebSocket connection manager.

**What it does:**
- `SocketManager` class handles connection lifecycle
- `connect()` - Establishes WebSocket to `/ws`
- `onopen/onclose/onerror/onmessage` handlers
- Auto-reconnection with exponential backoff (up to 5 attempts)
- `send(event, data)` - Sends JSON messages to server
- `on(event, handler)` - Registers event handlers
- Updates connection status UI

**Why needed:** Abstracts WebSocket complexity. Other code simply calls `socket.send()` and `socket.on()`.

---

#### 10. `js/game.js`
**Purpose:** Game state management.

**What it manages:**
- Player info (name, room code)
- Game status (idle, waiting, playing, finished)
- Current question data
- Timer state
- Selected answer and result
- Final game results

**Key methods:**
- `reset()` - Returns to initial state
- `setCurrentQuestion()` - Updates question and clears previous answer
- `startTimer()` - Runs countdown with callbacks
- `getTimeSpent()` - Calculates response time

**Why needed:** Centralized state prevents scattered variables. Similar to React's Context but simpler.

---

#### 11. `js/app.js`
**Purpose:** Main application logic coordinating UI and events.

**What it does:**

**Initialization:**
- Caches all DOM element references
- Connects to WebSocket
- Registers socket event handlers
- Registers UI click handlers

**Screen Management:**
- `showScreen(name)` - Shows one screen, hides others

**Event Handlers:**
- `handleRoomCreated()` - Updates state, shows waiting screen
- `handlePlayerJoined()` - Updates player list, shows "starting" if ready
- `handleStartQuiz()` - Transitions to quiz screen
- `handleNextQuestion()` - Renders question, starts timer
- `handleAnswerResult()` - Shows correct/incorrect feedback
- `handleTimeUp()` - Marks timeout, reveals answer
- `handleGameOver()` - Renders results screen
- `handlePlayerDisconnected()` - Shows disconnection message

**UI Rendering:**
- `renderOptions()` - Creates option buttons with click handlers
- `updateScoreHeader()` - Updates live scores during game
- `updatePlayersDisplay()` - Shows players in waiting room

**Why needed:** Ties everything together. This is where user interactions flow through socket to server and responses update the UI.

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        BROWSER                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   index.html                         │   │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌────────┐ │   │
│  │  │  Home   │  │ Waiting │  │  Quiz   │  │Results │ │   │
│  │  └─────────┘  └─────────┘  └─────────┘  └────────┘ │   │
│  └─────────────────────────────────────────────────────┘   │
│                          │                                  │
│  ┌──────────┐  ┌─────────┴─────────┐  ┌──────────────┐    │
│  │socket.js │◄─┤      app.js       ├─►│   game.js    │    │
│  │WebSocket │  │  Event Handlers   │  │ State Manager│    │
│  └────┬─────┘  └───────────────────┘  └──────────────┘    │
└───────┼─────────────────────────────────────────────────────┘
        │ WebSocket Connection
        │
┌───────┼─────────────────────────────────────────────────────┐
│       ▼              FASTAPI SERVER                         │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                    main.py                           │   │
│  │         FastAPI App + WebSocket Endpoint             │   │
│  └──────────────────────┬──────────────────────────────┘   │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐   │
│  │                game_manager.py                       │   │
│  │  ┌─────────────────┐  ┌─────────────────────────┐  │   │
│  │  │ConnectionManager│  │     GameManager         │  │   │
│  │  │ - Connections   │  │ - create_room()         │  │   │
│  │  │ - Rooms         │  │ - join_room()           │  │   │
│  │  │ - Messaging     │  │ - submit_answer()       │  │   │
│  │  └─────────────────┘  │ - Timer management      │  │   │
│  │                       └─────────────────────────┘  │   │
│  └──────────────────────┬──────────────────────────────┘   │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐   │
│  │                   models.py                          │   │
│  │   Question | Room | Player | PlayerAnswer            │   │
│  └──────────────────────┬──────────────────────────────┘   │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐   │
│  │               database.py + SQLite                   │   │
│  │                   quiz1v1.db                         │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow Example: Submit Answer

1. **User clicks option** → `app.js` calls `handleAnswerClick()`
2. **app.js** updates `gameState.selectedAnswer`
3. **socket.js** sends `{ event: "submit_answer", data: {...} }`
4. **main.py** receives WebSocket message, calls `game_manager.submit_answer()`
5. **game_manager.py**:
   - Fetches room and player from SQLite
   - Validates no double-answer
   - Compares answer to correct answer
   - Calculates score (100 base + time bonus)
   - Saves PlayerAnswer to database
   - Broadcasts `score_update` to room
   - Sends `answer_result` to player
   - Checks if both answered → advances to next question
6. **socket.js** receives events, calls registered handlers
7. **app.js** `handleAnswerResult()` updates UI with feedback

---

## ✅ Features Checklist

| Feature | Status |
|---------|--------|
| Room creation with 4-digit codes | ✅ |
| Room joining | ✅ |
| Auto-start when 2 players | ✅ |
| Server-side authoritative timer | ✅ |
| Same questions for both players | ✅ |
| Real-time score updates | ✅ |
| Answer validation on server | ✅ |
| Prevent double-answering | ✅ |
| Speed bonus scoring | ✅ |
| Winner determination | ✅ |
| Disconnect handling | ✅ |
| Play again functionality | ✅ |

---

## 📝 License

MIT License - Feel free to use and modify!
