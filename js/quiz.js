/* ==========================================================================
   AetherFlow - Quiz Maker Module
   ========================================================================== */

const DEFAULT_QUIZZES = [
  {
    id: 'quiz_demo_bio',
    title: 'Cell Biology Essentials',
    category: 'Biology',
    questions: [
      {
        text: 'Which organelle is known as the powerhouse of the cell?',
        choices: ['Nucleus', 'Mitochondria', 'Ribosome', 'Endoplasmic Reticulum'],
        correctAnswerIndex: 1
      },
      {
        text: 'What is the primary function of ribosomes?',
        choices: ['Lipid synthesis', 'DNA replication', 'Protein synthesis', 'Cell division'],
        correctAnswerIndex: 2
      },
      {
        text: 'Which type of cell lacks a defined nucleus?',
        choices: ['Eukaryotic', 'Prokaryotic', 'Plant cell', 'Animal cell'],
        correctAnswerIndex: 1
      }
    ]
  },
  {
    id: 'quiz_demo_js',
    title: 'JavaScript Closures & Scope',
    category: 'Computer Science',
    questions: [
      {
        text: 'Which keyword defines block-scoped variables in modern JavaScript?',
        choices: ['var', 'let/const', 'function', 'define'],
        correctAnswerIndex: 1
      },
      {
        text: 'What is a closure in JavaScript?',
        choices: [
          'A way to close the browser tab',
          'A function combined with its lexical environment',
          'An error handling block',
          'A type of loop construct'
        ],
        correctAnswerIndex: 1
      },
      {
        text: 'What is the output of typeof null in JavaScript?',
        choices: ['"null"', '"undefined"', '"object"', '"boolean"'],
        correctAnswerIndex: 2
      }
    ]
  }
];

let quizzes = JSON.parse(localStorage.getItem('aetherflow_quizzes')) || DEFAULT_QUIZZES;
let history = JSON.parse(localStorage.getItem('aetherflow_quiz_history')) || [];

let gameState = {
  activeQuiz: null,
  currentIndex: 0,
  score: 0,
  selectedIdx: null,
  isAnswered: false
};

// Save helpers
function saveQuizzes() {
  localStorage.setItem('aetherflow_quizzes', JSON.stringify(quizzes));
}

function saveHistory() {
  localStorage.setItem('aetherflow_quiz_history', JSON.stringify(history));
}

// Module API
export function getQuizzes() {
  return quizzes;
}

export function getQuizHistory() {
  return history;
}

export function createQuiz(title, category, questions) {
  const newQuiz = {
    id: 'quiz_' + Date.now(),
    title,
    category,
    questions
  };
  quizzes.push(newQuiz);
  saveQuizzes();
  return newQuiz;
}

export function deleteQuiz(id) {
  quizzes = quizzes.filter(q => q.id !== id);
  saveQuizzes();
  // Clear related history
  history = history.filter(h => h.quizId !== id);
  saveHistory();
}

export function startQuiz(quizId) {
  const quiz = quizzes.find(q => q.id === quizId);
  if (!quiz) return null;
  
  gameState.activeQuiz = quiz;
  gameState.currentIndex = 0;
  gameState.score = 0;
  gameState.selectedIdx = null;
  gameState.isAnswered = false;
  
  return gameState;
}

export function submitAnswer(choiceIdx) {
  if (gameState.isAnswered) return null;
  
  const currentQuestion = gameState.activeQuiz.questions[gameState.currentIndex];
  gameState.selectedIdx = choiceIdx;
  gameState.isAnswered = true;
  
  const isCorrect = choiceIdx === currentQuestion.correctAnswerIndex;
  if (isCorrect) {
    gameState.score++;
  }
  
  return {
    isCorrect,
    correctIdx: currentQuestion.correctAnswerIndex,
    score: gameState.score
  };
}

export function nextQuestion() {
  if (!gameState.isAnswered) return null;
  
  gameState.currentIndex++;
  gameState.selectedIdx = null;
  gameState.isAnswered = false;
  
  const isFinished = gameState.currentIndex >= gameState.activeQuiz.questions.length;
  if (isFinished) {
    // Save history record
    const record = {
      id: 'history_' + Date.now(),
      quizId: gameState.activeQuiz.id,
      quizTitle: gameState.activeQuiz.title,
      score: gameState.score,
      maxScore: gameState.activeQuiz.questions.length,
      date: new Date().toLocaleDateString()
    };
    history.push(record);
    saveHistory();
  }
  
  return {
    isFinished,
    gameState
  };
}

/**
 * Get Average Quiz Score (Percentage) across all attempts
 */
export function getAverageScore() {
  if (history.length === 0) return 'N/A';
  const sum = history.reduce((acc, curr) => acc + (curr.score / curr.maxScore), 0);
  return Math.round((sum / history.length) * 100) + '%';
}

/**
 * UI Render: Available Quizzes Grid
 */
export function renderQuizzesList(containerEl, onPlay, onDelete) {
  if (!containerEl) return;
  containerEl.innerHTML = '';
  
  if (quizzes.length === 0) {
    containerEl.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <p>No custom quizzes available. Create one to test your knowledge!</p>
      </div>
    `;
    return;
  }
  
  quizzes.forEach(quiz => {
    // Find best attempt if exists
    const attempts = history.filter(h => h.quizId === quiz.id);
    let bestScoreString = 'Not taken yet';
    if (attempts.length > 0) {
      const bestScore = Math.max(...attempts.map(a => Math.round((a.score / a.maxScore) * 100)));
      bestScoreString = `Best Score: ${bestScore}%`;
    }
    
    const card = document.createElement('div');
    card.className = 'card glass-card quiz-card';
    
    card.innerHTML = `
      <div class="quiz-card-header">
        <span class="quiz-badge">${escapeHTML(quiz.category)}</span>
        <button class="icon-btn delete-quiz-btn" data-id="${quiz.id}" title="Delete Quiz">
          <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
        </button>
      </div>
      <div class="quiz-card-body">
        <h4>${escapeHTML(quiz.title)}</h4>
        <p>${quiz.questions.length} Questions</p>
      </div>
      <div class="quiz-card-footer">
        <span class="quiz-stat">${bestScoreString}</span>
        <button class="btn btn-primary btn-sm play-quiz-btn" data-id="${quiz.id}">
          <i data-lucide="play" style="width: 14px; height: 14px;"></i> Play
        </button>
      </div>
    `;
    
    const playBtn = card.querySelector('.play-quiz-btn');
    playBtn.addEventListener('click', () => onPlay(quiz.id));
    
    const deleteBtn = card.querySelector('.delete-quiz-btn');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onDelete(quiz.id);
    });
    
    containerEl.appendChild(card);
  });
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

/**
 * UI Render: Active Question Card
 */
export function renderActiveQuestion(
  playContainerEl, 
  questionTextEl, 
  progressEl, 
  choicesContainerEl, 
  nextBtnEl,
  onChoiceSelected
) {
  const quiz = gameState.activeQuiz;
  const currentQ = quiz.questions[gameState.currentIndex];
  
  if (progressEl) {
    progressEl.textContent = `Question ${gameState.currentIndex + 1} of ${quiz.questions.length}`;
  }
  
  if (questionTextEl) {
    questionTextEl.textContent = currentQ.text;
  }
  
  if (choicesContainerEl) {
    choicesContainerEl.innerHTML = '';
    
    currentQ.choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.innerHTML = `
        <span>${escapeHTML(choice)}</span>
        <span class="choice-badge">${String.fromCharCode(65 + idx)}</span>
      `;
      btn.disabled = gameState.isAnswered;
      
      // Styling if already answered
      if (gameState.isAnswered) {
        if (idx === currentQ.correctAnswerIndex) {
          btn.classList.add('selected-correct');
        } else if (idx === gameState.selectedIdx) {
          btn.classList.add('selected-incorrect');
        }
      } else {
        btn.addEventListener('click', () => {
          onChoiceSelected(idx);
        });
      }
      
      choicesContainerEl.appendChild(btn);
    });
  }
  
  if (nextBtnEl) {
    if (gameState.isAnswered) {
      nextBtnEl.classList.remove('hidden');
      if (gameState.currentIndex === quiz.questions.length - 1) {
        nextBtnEl.innerHTML = 'View Results <i data-lucide="award" class="btn-icon-right"></i>';
      } else {
        nextBtnEl.innerHTML = 'Next Question <i data-lucide="arrow-right" class="btn-icon-right"></i>';
      }
      if (window.lucide) window.lucide.createIcons();
    } else {
      nextBtnEl.classList.add('hidden');
    }
  }
}

function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}
