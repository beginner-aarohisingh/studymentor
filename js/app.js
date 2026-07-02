/* ==========================================================================
   AetherFlow - Master App Coordinator
   ========================================================================== */

import { 
  getTasks, 
  addTask, 
  toggleTask, 
  deleteTask, 
  renderTasks, 
  startReminderDaemon 
} from './tasks.js';

import { 
  getPomoState, 
  getPomoConfig, 
  updatePomoConfig, 
  startTimer, 
  pauseTimer, 
  resetTimer, 
  skipSession, 
  renderPomoUI, 
  formatTime,
  playNotificationTone
} from './pomodoro.js';

import { 
  getQuizzes, 
  getQuizHistory, 
  createQuiz, 
  deleteQuiz, 
  startQuiz, 
  submitAnswer, 
  nextQuestion, 
  getAverageScore, 
  renderQuizzesList, 
  renderActiveQuestion 
} from './quiz.js';

import { 
  getDecks, 
  createDeck, 
  deleteDeck, 
  addCardToDeck, 
  deleteCardFromDeck, 
  startStudySession, 
  markCard, 
  getTotalCardCount, 
  renderDecks, 
  renderActiveCard, 
  renderCardsEditList 
} from './flashcards.js';

// DOM Selectors
const navItems = document.querySelectorAll('.nav-item');
const viewPanels = document.querySelectorAll('.view-panel');
const viewTitle = document.getElementById('current-view-title');
const liveClockEl = document.getElementById('live-clock');
const themeToggleBtn = document.getElementById('theme-toggle-btn');

// State Cache
let activeView = 'dashboard';
let reminderAudio = null;

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupTheme();
  setupLiveClock();
  setupDashboard();
  setupTasksTab();
  setupPomodoroTab();
  setupQuizzesTab();
  setupFlashcardsTab();
  setupRemindersListener();
  
  // Create Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
});

/* ==========================================================================
   THEMING & SPA ROUTING
   ========================================================================== */

function setupTheme() {
  const currentTheme = localStorage.getItem('aetherflow_theme') || 'dark';
  if (currentTheme === 'light') {
    document.body.classList.remove('dark-theme');
    document.body.classList.add('light-theme');
    themeToggleBtn.innerHTML = '<i data-lucide="sun"></i>';
  } else {
    document.body.classList.add('dark-theme');
    document.body.classList.remove('light-theme');
    themeToggleBtn.innerHTML = '<i data-lucide="moon"></i>';
  }

  themeToggleBtn.addEventListener('click', () => {
    if (document.body.classList.contains('dark-theme')) {
      document.body.classList.remove('dark-theme');
      document.body.classList.add('light-theme');
      themeToggleBtn.innerHTML = '<i data-lucide="sun"></i>';
      localStorage.setItem('aetherflow_theme', 'light');
    } else {
      document.body.classList.add('dark-theme');
      document.body.classList.remove('light-theme');
      themeToggleBtn.innerHTML = '<i data-lucide="moon"></i>';
      localStorage.setItem('aetherflow_theme', 'dark');
    }
    if (window.lucide) window.lucide.createIcons();
  });
}

function setupNavigation() {
  const routeTo = (viewId) => {
    activeView = viewId;
    navItems.forEach(item => {
      const href = item.getAttribute('href').substring(1);
      if (href === viewId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    viewPanels.forEach(panel => {
      const id = panel.getAttribute('id').substring(6); // remove 'panel-'
      if (id === viewId) {
        panel.classList.add('active-panel');
      } else {
        panel.classList.remove('active-panel');
      }
    });

    // Set Capitalized Title
    viewTitle.textContent = viewId.charAt(0).toUpperCase() + viewId.slice(1);
    
    // Perform Tab Refresh actions
    if (viewId === 'dashboard') {
      refreshDashboardStats();
    } else if (viewId === 'tasks') {
      refreshTasksList();
    } else if (viewId === 'pomodoro') {
      syncPomodoroView(getPomoState());
    } else if (viewId === 'quizzes') {
      refreshQuizzesList();
    } else if (viewId === 'flashcards') {
      refreshDecksList();
    }
  };

  // Nav Clicks
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const viewId = item.getAttribute('href').substring(1);
      routeTo(viewId);
    });
  });

  // Handle Initial Routing from URL Hash
  const hash = window.location.hash.substring(1);
  if (hash && ['dashboard', 'tasks', 'pomodoro', 'quizzes', 'flashcards'].includes(hash)) {
    routeTo(hash);
  }
}

function setupLiveClock() {
  const updateClock = () => {
    const now = new Date();
    liveClockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };
  updateClock();
  setInterval(updateClock, 1000);
}

/* ==========================================================================
   DASHBOARD SECTION
   ========================================================================== */

function setupDashboard() {
  refreshDashboardStats();
  
  // Dashboard Pomodoro mini widget integration
  const dashPomoToggle = document.getElementById('dash-pomo-toggle');
  
  dashPomoToggle.addEventListener('click', () => {
    const state = getPomoState();
    if (state.isRunning) {
      pauseTimer();
      dashPomoToggle.innerHTML = '<i data-lucide="play" class="btn-icon"></i> Start';
    } else {
      startTimer(
        (updatedState) => {
          syncPomodoroView(updatedState);
        },
        (completedType) => {
          refreshDashboardStats();
        }
      );
      dashPomoToggle.innerHTML = '<i data-lucide="pause" class="btn-icon"></i> Pause';
    }
    if (window.lucide) window.lucide.createIcons();
  });
}

function refreshDashboardStats() {
  const tasks = getTasks();
  const completedTasks = tasks.filter(t => t.completed).length;
  document.getElementById('stat-tasks-count').textContent = `${completedTasks}/${tasks.length}`;
  
  const pomoState = getPomoState();
  document.getElementById('stat-focus-time').textContent = `${pomoState.accumulatedFocusMinutes} min`;
  
  document.getElementById('stat-quiz-score').textContent = getAverageScore();
  
  document.getElementById('stat-cards-count').textContent = getTotalCardCount();
  
  // Today's high priorities list
  const highTasksContainer = document.getElementById('dash-high-tasks');
  highTasksContainer.innerHTML = '';
  const highTasks = tasks.filter(t => t.priority === 'High' && !t.completed);
  
  if (highTasks.length === 0) {
    highTasksContainer.innerHTML = '<li class="empty-state">No active high-priority tasks!</li>';
    return;
  }
  
  highTasks.slice(0, 3).forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item-min prio-High';
    li.innerHTML = `
      <div>
        <div class="task-min-desc">${escapeHTML(task.title)}</div>
        <div class="task-min-cat">${escapeHTML(task.category)}</div>
      </div>
      <button class="btn btn-secondary btn-sm check-dash-task" data-id="${task.id}">Done</button>
    `;
    
    li.querySelector('.check-dash-task').addEventListener('click', () => {
      toggleTask(task.id);
      refreshDashboardStats();
    });
    
    highTasksContainer.appendChild(li);
  });
}

/* ==========================================================================
   TASKS TAB
   ========================================================================== */

let currentTasksFilter = 'all';

function setupTasksTab() {
  const taskForm = document.getElementById('task-form');
  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('task-title').value.trim();
    const category = document.getElementById('task-category').value;
    const priority = document.getElementById('task-priority').value;
    const due = document.getElementById('task-due').value;
    
    addTask(title, category, priority, due);
    taskForm.reset();
    refreshTasksList();
    refreshDashboardStats();
  });

  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentTasksFilter = btn.getAttribute('data-filter');
      refreshTasksList();
    });
  });

  refreshTasksList();
}

function refreshTasksList() {
  const container = document.getElementById('tasks-list-container');
  renderTasks(
    container, 
    currentTasksFilter, 
    (id) => {
      toggleTask(id);
      refreshTasksList();
      refreshDashboardStats();
    }, 
    (id) => {
      deleteTask(id);
      refreshTasksList();
      refreshDashboardStats();
    }
  );
}

/* ==========================================================================
   POMODORO TAB
   ========================================================================== */

function setupPomodoroTab() {
  const pomoToggleBtn = document.getElementById('pomo-toggle-btn');
  const pomoResetBtn = document.getElementById('pomo-reset-btn');
  const pomoSkipBtn = document.getElementById('pomo-skip-btn');
  
  // Settings configs
  const pomoSettingsToggle = document.getElementById('pomo-settings-toggle');
  const pomoSettingsDrawer = document.getElementById('pomo-settings-drawer');
  const pomoSaveSettings = document.getElementById('pomo-save-settings');
  
  const workInput = document.getElementById('pomo-work-input');
  const shortInput = document.getElementById('pomo-short-input');
  const longInput = document.getElementById('pomo-long-input');

  // Pre-fill fields
  const config = getPomoConfig();
  workInput.value = config.work;
  shortInput.value = config.shortBreak;
  longInput.value = config.longBreak;

  pomoToggleBtn.addEventListener('click', () => {
    const state = getPomoState();
    if (state.isRunning) {
      pauseTimer();
    } else {
      startTimer(
        (updatedState) => {
          syncPomodoroView(updatedState);
        },
        (completedType, nextState) => {
          syncPomodoroView(nextState);
          refreshDashboardStats();
        }
      );
    }
  });

  pomoResetBtn.addEventListener('click', () => {
    resetTimer();
  });

  pomoSkipBtn.addEventListener('click', () => {
    skipSession();
  });

  pomoSettingsToggle.addEventListener('click', () => {
    pomoSettingsDrawer.classList.toggle('collapsed');
  });

  pomoSaveSettings.addEventListener('click', () => {
    updatePomoConfig(workInput.value, shortInput.value, longInput.value);
    pomoSettingsDrawer.classList.add('collapsed');
  });

  syncPomodoroView(getPomoState());
}

function syncPomodoroView(state) {
  // Sync core UI
  const countdownEl = document.getElementById('pomo-countdown');
  const progressBarEl = document.getElementById('pomo-progress-bar');
  const sessionBadgeEl = document.getElementById('pomo-session-type');
  
  renderPomoUI(countdownEl, progressBarEl, sessionBadgeEl, state);

  // Sync Toggle Buttons
  const pomoToggleBtn = document.getElementById('pomo-toggle-btn');
  const pomoPlayIcon = document.getElementById('pomo-play-icon');
  
  if (state.isRunning) {
    pomoPlayIcon.setAttribute('data-lucide', 'pause');
    pomoToggleBtn.classList.add('btn-secondary');
    pomoToggleBtn.classList.remove('btn-primary');
  } else {
    pomoPlayIcon.setAttribute('data-lucide', 'play');
    pomoToggleBtn.classList.add('btn-primary');
    pomoToggleBtn.classList.remove('btn-secondary');
  }

  // Dashboard Sync
  const dashPomoTimer = document.getElementById('dash-pomo-timer');
  const dashPomoLabel = document.getElementById('dash-pomo-label');
  const dashPomoToggle = document.getElementById('dash-pomo-toggle');
  
  if (dashPomoTimer) dashPomoTimer.textContent = formatTime(state.timeLeft);
  
  if (dashPomoLabel) {
    let lbl = 'Work Session';
    if (state.currentType === 'shortBreak') lbl = 'Short Break 🍵';
    if (state.currentType === 'longBreak') lbl = 'Long Break 🌴';
    dashPomoLabel.textContent = lbl;
  }
  
  if (dashPomoToggle) {
    if (state.isRunning) {
      dashPomoToggle.innerHTML = '<i data-lucide="pause" class="btn-icon"></i> Pause';
    } else {
      dashPomoToggle.innerHTML = '<i data-lucide="play" class="btn-icon"></i> Start';
    }
  }

  // Document Title update
  document.title = `${formatTime(state.timeLeft)} - ${state.currentType === 'work' ? 'Focusing' : 'Break'} | AetherFlow`;

  if (window.lucide) window.lucide.createIcons();
}

/* ==========================================================================
   QUIZZES TAB
   ========================================================================== */

function setupQuizzesTab() {
  const btnOpenQuizMaker = document.getElementById('btn-open-quiz-maker');
  const btnCloseQuizMaker = document.getElementById('btn-close-quiz-maker');
  const quizMakerDialog = document.getElementById('quiz-maker-dialog');
  const quizMakerForm = document.getElementById('quiz-maker-form');
  const btnAddQuestionForm = document.getElementById('btn-add-question-form');
  const questionsContainer = document.getElementById('questions-inputs-container');

  // Open/Close Quiz Builder Modal (native dialog)
  btnOpenQuizMaker.addEventListener('click', () => {
    questionsContainer.innerHTML = '';
    addQuestionFormSection(); // Pre-add one question field
    quizMakerDialog.showModal();
  });
  
  btnCloseQuizMaker.addEventListener('click', () => {
    quizMakerDialog.close();
  });

  btnAddQuestionForm.addEventListener('click', () => {
    addQuestionFormSection();
  });

  quizMakerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('quiz-title-input').value.trim();
    const category = document.getElementById('quiz-category-input').value.trim();
    
    // Parse questions from DOM
    const questionBlocks = questionsContainer.querySelectorAll('.quiz-question-editor');
    const questions = [];
    
    questionBlocks.forEach(block => {
      const qText = block.querySelector('.q-text-input').value.trim();
      const choices = [
        block.querySelector('.opt-a-input').value.trim(),
        block.querySelector('.opt-b-input').value.trim(),
        block.querySelector('.opt-c-input').value.trim(),
        block.querySelector('.opt-d-input').value.trim()
      ];
      
      const correctIdx = parseInt(block.querySelector('input[type="radio"]:checked').value);
      
      questions.push({
        text: qText,
        choices,
        correctAnswerIndex: correctIdx
      });
    });

    createQuiz(title, category, questions);
    quizMakerDialog.close();
    quizMakerForm.reset();
    refreshQuizzesList();
  });

  // Play Screen Interactions
  const quizQuitBtn = document.getElementById('quiz-quit-btn');
  const quizNextBtn = document.getElementById('quiz-next-btn');
  const quizResultsFinishBtn = document.getElementById('quiz-results-finish-btn');

  quizQuitBtn.addEventListener('click', () => {
    showQuizSubview('quiz-list-view');
  });

  quizNextBtn.addEventListener('click', () => {
    const step = nextQuestion();
    if (step.isFinished) {
      // Show results screen
      const gState = step.gameState;
      const pct = Math.round((gState.score / gState.activeQuiz.questions.length) * 100);
      document.getElementById('quiz-results-pct').textContent = `${pct}%`;
      document.getElementById('quiz-results-ratio').textContent = `${gState.score} / ${gState.activeQuiz.questions.length} Correct`;
      
      let feedback = 'Awesome effort! Practice makes perfect.';
      if (pct >= 85) feedback = 'Sensational score! You\'ve mastered this topic.';
      else if (pct >= 60) feedback = 'Great pass! Keep reviewing to improve further.';
      document.getElementById('quiz-results-feedback').textContent = feedback;
      
      showQuizSubview('quiz-results-view');
      refreshDashboardStats();
    } else {
      syncQuizPlayScreen();
    }
  });

  quizResultsFinishBtn.addEventListener('click', () => {
    showQuizSubview('quiz-list-view');
    refreshQuizzesList();
  });

  refreshQuizzesList();
}

function addQuestionFormSection() {
  const questionsContainer = document.getElementById('questions-inputs-container');
  const index = questionsContainer.children.length;
  
  const block = document.createElement('div');
  block.className = 'quiz-question-editor';
  
  block.innerHTML = `
    <div class="question-header-row">
      <h5>Question ${index + 1}</h5>
      ${index > 0 ? `<button type="button" class="btn btn-link btn-sm delete-q-block" style="color: var(--color-danger);"><i data-lucide="trash"></i> Delete</button>` : ''}
    </div>
    <div class="form-group">
      <input type="text" class="q-text-input" required placeholder="Question prompt (e.g. What does DNA stand for?)">
    </div>
    <div class="form-group" style="gap: 0.5rem;">
      <label>Choices & Select Correct Option</label>
      <div class="quiz-option-row">
        <input type="radio" name="correct_${index}" value="0" checked id="correct_${index}_0">
        <label class="correct-radio-label" for="correct_${index}_0">A</label>
        <input type="text" class="opt-a-input" required placeholder="Option A">
      </div>
      <div class="quiz-option-row">
        <input type="radio" name="correct_${index}" value="1" id="correct_${index}_1">
        <label class="correct-radio-label" for="correct_${index}_1">B</label>
        <input type="text" class="opt-b-input" required placeholder="Option B">
      </div>
      <div class="quiz-option-row">
        <input type="radio" name="correct_${index}" value="2" id="correct_${index}_2">
        <label class="correct-radio-label" for="correct_${index}_2">C</label>
        <input type="text" class="opt-c-input" required placeholder="Option C">
      </div>
      <div class="quiz-option-row">
        <input type="radio" name="correct_${index}" value="3" id="correct_${index}_3">
        <label class="correct-radio-label" for="correct_${index}_3">D</label>
        <input type="text" class="opt-d-input" required placeholder="Option D">
      </div>
    </div>
  `;

  if (index > 0) {
    block.querySelector('.delete-q-block').addEventListener('click', () => {
      block.remove();
      // Re-index remaining questions labels
      const blocks = questionsContainer.querySelectorAll('.quiz-question-editor');
      blocks.forEach((b, i) => {
        b.querySelector('h5').textContent = `Question ${i + 1}`;
        // Update radio names to avoid collision
        b.querySelectorAll('input[type="radio"]').forEach(r => {
          r.name = `correct_${i}`;
        });
      });
    });
  }

  questionsContainer.appendChild(block);
  if (window.lucide) window.lucide.createIcons();
}

function refreshQuizzesList() {
  const container = document.getElementById('quizzes-grid-container');
  renderQuizzesList(
    container,
    (id) => {
      // Trigger Play Quiz
      startQuiz(id);
      showQuizSubview('quiz-play-view');
      syncQuizPlayScreen();
    },
    (id) => {
      // Trigger Delete Quiz
      deleteQuiz(id);
      refreshQuizzesList();
      refreshDashboardStats();
    }
  );
}

function showQuizSubview(subviewId) {
  const subviews = document.querySelectorAll('.quiz-subview');
  subviews.forEach(view => {
    if (view.id === subviewId) {
      view.classList.add('active-subview');
    } else {
      view.classList.remove('active-subview');
    }
  });
}

function syncQuizPlayScreen() {
  const qText = document.getElementById('quiz-play-question');
  const progress = document.getElementById('quiz-play-progress');
  const choicesCont = document.getElementById('quiz-play-choices');
  const nextBtn = document.getElementById('quiz-next-btn');
  const categoryBadge = document.getElementById('quiz-play-category');
  const quizTitle = document.getElementById('quiz-play-title');

  const quizzes = getQuizzes();
  const activeQuiz = quizzes.find(q => q.id === startQuiz(gameState.activeQuiz?.id)?.activeQuiz?.id || q.id === gameState.activeQuiz?.id);
  
  if (categoryBadge) categoryBadge.textContent = activeQuiz.category;
  if (quizTitle) quizTitle.textContent = activeQuiz.title;

  renderActiveQuestion(
    document.getElementById('quiz-play-view'),
    qText,
    progress,
    choicesCont,
    nextBtn,
    (choiceIndex) => {
      // Trigger Option selection
      submitAnswer(choiceIndex);
      syncQuizPlayScreen();
    }
  );
}

/* ==========================================================================
   FLASHCARDS TAB
   ========================================================================== */

let editingDeckId = null;

function setupFlashcardsTab() {
  const btnOpenDeckMaker = document.getElementById('btn-open-deck-maker');
  const deckMakerSection = document.getElementById('deck-maker-section');
  const deckForm = document.getElementById('deck-form');
  
  // Toggle deck creator inline form
  btnOpenDeckMaker.addEventListener('click', () => {
    deckMakerSection.classList.toggle('collapsed');
  });

  deckForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('deck-name-input').value.trim();
    createDeck(name);
    deckForm.reset();
    deckMakerSection.classList.add('collapsed');
    refreshDecksList();
  });

  // Card Study interactions
  const flashcardEl = document.getElementById('flashcard-element');
  const studyReviewBtn = document.getElementById('study-review-btn');
  const studyMasteredBtn = document.getElementById('study-mastered-btn');
  const btnStudyBack = document.getElementById('btn-study-back');

  flashcardEl.addEventListener('click', () => {
    flashcardEl.classList.toggle('flipped');
  });

  studyReviewBtn.addEventListener('click', () => {
    const feedback = markCard('review');
    handleStudyCycle(feedback);
  });

  studyMasteredBtn.addEventListener('click', () => {
    const feedback = markCard('mastered');
    handleStudyCycle(feedback);
  });

  btnStudyBack.addEventListener('click', () => {
    showFlashcardsSubview('flashcards-list-view');
    refreshDecksList();
  });

  // Card editor elements
  const btnEditBack = document.getElementById('btn-edit-back');
  const cardForm = document.getElementById('card-form');

  btnEditBack.addEventListener('click', () => {
    showFlashcardsSubview('flashcards-list-view');
    refreshDecksList();
  });

  cardForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const front = document.getElementById('card-front-input').value.trim();
    const back = document.getElementById('card-back-input').value.trim();
    
    addCardToDeck(editingDeckId, front, back);
    cardForm.reset();
    refreshCardEditorList();
  });

  refreshDecksList();
}

function refreshDecksList() {
  const container = document.getElementById('decks-grid-container');
  renderDecks(
    container,
    (deckId) => {
      // Trigger Study Mode
      startStudySession(deckId);
      showFlashcardsSubview('flashcards-study-view');
      syncStudyScreen();
    },
    (deckId) => {
      // Trigger Edit Mode
      editingDeckId = deckId;
      const decks = getDecks();
      const currentDeck = decks.find(d => d.id === deckId);
      document.getElementById('edit-deck-title').textContent = `Manage Deck: ${currentDeck.name}`;
      showFlashcardsSubview('flashcards-edit-view');
      refreshCardEditorList();
    },
    (deckId) => {
      // Trigger Delete Deck
      deleteDeck(deckId);
      refreshDecksList();
      refreshDashboardStats();
    }
  );
}

function showFlashcardsSubview(subviewId) {
  const subviews = document.querySelectorAll('.flashcards-subview');
  subviews.forEach(view => {
    if (view.id === subviewId) {
      view.classList.add('active-subview');
    } else {
      view.classList.remove('active-subview');
    }
  });
}

function syncStudyScreen() {
  const frontText = document.getElementById('flashcard-front-text');
  const backText = document.getElementById('flashcard-back-text');
  const progressText = document.getElementById('study-deck-progress');
  const flipper = document.getElementById('flashcard-element');
  const studyDeckTitle = document.getElementById('study-deck-title');

  const decks = getDecks();
  const sessionDeck = decks.find(d => d.id === studySession.activeDeck?.id);
  if (studyDeckTitle && sessionDeck) studyDeckTitle.textContent = sessionDeck.name;

  renderActiveCard(frontText, backText, progressText, flipper);
}

function handleStudyCycle(stepFeedback) {
  if (stepFeedback.isFinished) {
    alert("Subject deck study completed! Returning to decks overview.");
    showFlashcardsSubview('flashcards-list-view');
    refreshDecksList();
    refreshDashboardStats();
  } else {
    syncStudyScreen();
  }
}

function refreshCardEditorList() {
  const container = document.getElementById('cards-edit-list-container');
  renderCardsEditList(
    container,
    editingDeckId,
    (deckId, cardId) => {
      deleteCardFromDeck(deckId, cardId);
      refreshCardEditorList();
    }
  );
}

/* ==========================================================================
   ALARM REMINDERS (DAEMON COUPLING)
   ========================================================================== */

function setupRemindersListener() {
  const reminderDialog = document.getElementById('task-reminder-dialog');
  const reminderMessage = document.getElementById('alarm-reminder-message');
  const reminderTime = document.getElementById('alarm-reminder-time');
  const dismissBtn = document.getElementById('btn-dismiss-reminder');

  startReminderDaemon((task) => {
    // Play alert sound chime
    playNotificationTone();
    
    // Set text parameters
    reminderMessage.textContent = `Time to study: ${task.title}`;
    const dueTime = new Date(task.due);
    reminderTime.textContent = dueTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // Open dialog via native `.showModal()`
    reminderDialog.showModal();
  });

  dismissBtn.addEventListener('click', () => {
    reminderDialog.close();
    refreshTasksList();
  });
}

function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}
