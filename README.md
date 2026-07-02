# AetherFlow (StudyMentor) 🚀

AetherFlow (StudyMentor) is a premium, feature-rich, single-page study productivity app designed to keep students organized, focused, and prepared. Built with native web technologies (HTML5, Vanilla CSS, and modular ES6+ JavaScript), it delivers a stunning glassmorphic visual aesthetic with dynamic neon gradients on a cosmic dark backdrop.

All data persists locally in the browser (`localStorage`), enabling a completely offline workflow with zero server dependencies.

---

## 🗺️ Architectural Flow & Data System

```mermaid
graph TD
    A[index.html Layout / Navigation] -->|View Router| B[app.js Master Coordinator]
    B --> C[tasks.js Module]
    B --> D[pomodoro.js Module]
    B --> E[quiz.js Module]
    B --> F[flashcards.js Module]
    
    C <-->|Sync State| G[(localStorage: aetherflow_tasks)]
    D <-->|Sync Config / Stats| H[(localStorage: aetherflow_pomo_config / stats)]
    E <-->|Sync Custom / History| I[(localStorage: aetherflow_quizzes / history)]
    F <-->|Sync Decks / Progress| J[(localStorage: aetherflow_decks)]

    G -->|Feed stats / High Prios| K[Dashboard Widgets]
    H -->|Feed Focus Minutes| K
    I -->|Feed Avg Scores| K
    J -->|Feed Active Flashcard Count| K
```

---

## ⚡ Core Features & User Workflows

### 1. Unified Dashboard
A central command center reflecting real-time user progress:
* **Workflow:** Displays cards showing completed tasks ratio, study minutes, average quiz scores, and active flashcards.
* **Quick Task widget:** Lists top 3 pending high-priority tasks with a one-click completion toggle.
* **Mini Pomodoro controller:** Allows pausing or resuming focus timers immediately from the home screen.

### 2. Task Management & Reminders
Add, categorize, schedule, and check off study tasks:
* **Workflow:** Input task description, choose a category (📚 Study, 📝 Exam, 💻 Project, 🌱 Personal), assign priority (High, Medium, Low), and set optional reminder date/time.
* **Reminder Alert Daemon:** A background listener polls active deadlines. When a task is due, it triggers a fullscreen glassmorphic alarm and plays an audio chime.

### 3. Pomodoro Focus Timer
A study clock integrated with customizable intervals:
* **Workflow:** Start a 25-minute focus session. An SVG-based dynamic ring visualizes elapsed time. Upon completion, a chime plays, and it swaps to a 5-minute Short Break (or 15-minute Long Break every 4 sessions).
* **Audio Alerts:** Uses the browser's native **Web Audio API** to synthesize beautiful chords without loading external audio assets.

### 4. Interactive Quiz Maker
Test understanding of various subjects:
* **Workflow:** Play default quizzes with immediate correct (green) or incorrect (red) feedback. Open the **Create Quiz** modal to write custom questions, specify multiple options, and assign the correct answer.
* **History Tracker:** Log scores to plot success over time.

### 5. Subject Flashcards
Revise terms, definitions, and formulas:
* **Workflow:** Create revision subject decks. Study decks with interactive 3D card flips (`transform: rotateY(180deg)`) triggered by clicking the card. Mark cards as *Mastered* or *Needs Review* to update progress bars.

---

## 🛠️ Usage Guide

### Running the App Locally
AetherFlow does not require any external installation libraries, packages, or node configurations. You can serve the static site using any local HTTP web server:

1. **Using Python (Recommended):**
   ```bash
   python3 -m http.server 8080
   ```
   Open **[http://localhost:8080](http://localhost:8080)** in your browser.

2. **Using Node/npm:**
   ```bash
   npx serve .
   ```

### Code Architecture
* **`index.html`**: Native semantic HTML structure containing grid view sections and modal dialog wrappers.
* **`styles.css`**: Core theme engine controlling glassmorphic blurring, customized elements, animations, and typography variables.
* **`js/app.js`**: Central SPA event hub syncing dashboard logs and tab changes.
* **`js/tasks.js`**, **`js/pomodoro.js`**, **`js/quiz.js`**, **`js/flashcards.js`**: Dedicated modular micro-services managing specific tool states and layout rendering.
