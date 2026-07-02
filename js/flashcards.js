/* ==========================================================================
   AetherFlow - Flashcard Deck Manager Module
   ========================================================================== */

const DEFAULT_DECKS = [
  {
    id: 'deck_demo_french',
    name: 'French Vocabulary (Basics)',
    cards: [
      { id: 'fc_1', front: 'Bonjour', back: 'Hello / Good morning', status: 'new' },
      { id: 'fc_2', front: 'Merci beaucoup', back: 'Thank you very much', status: 'new' },
      { id: 'fc_3', front: 'S\'il vous plaît', back: 'Please (formal)', status: 'new' },
      { id: 'fc_4', front: 'Au revoir', back: 'Goodbye', status: 'new' }
    ]
  },
  {
    id: 'deck_demo_math',
    name: 'Calculus Derivatives',
    cards: [
      { id: 'fc_m1', front: 'd/dx of sin(x)', back: 'cos(x)', status: 'new' },
      { id: 'fc_m2', front: 'd/dx of cos(x)', back: '-sin(x)', status: 'new' },
      { id: 'fc_m3', front: 'd/dx of e^x', back: 'e^x', status: 'new' },
      { id: 'fc_m4', front: 'd/dx of ln(x)', back: '1/x', status: 'new' }
    ]
  }
];

let decks = JSON.parse(localStorage.getItem('aetherflow_decks')) || DEFAULT_DECKS;

let studySession = {
  activeDeck: null,
  cards: [],
  currentIndex: 0,
  isFlipped: false
};

// Local storage saving
function saveDecks() {
  localStorage.setItem('aetherflow_decks', JSON.stringify(decks));
}

// Module API
export function getDecks() {
  return decks;
}

export function createDeck(name) {
  const newDeck = {
    id: 'deck_' + Date.now(),
    name,
    cards: []
  };
  decks.push(newDeck);
  saveDecks();
  return newDeck;
}

export function deleteDeck(deckId) {
  decks = decks.filter(d => d.id !== deckId);
  saveDecks();
}

export function addCardToDeck(deckId, front, back) {
  const deck = decks.find(d => d.id === deckId);
  if (!deck) return null;
  
  const newCard = {
    id: 'card_' + Date.now(),
    front,
    back,
    status: 'new'
  };
  deck.cards.push(newCard);
  saveDecks();
  return newCard;
}

export function deleteCardFromDeck(deckId, cardId) {
  const deck = decks.find(d => d.id === deckId);
  if (!deck) return;
  
  deck.cards = deck.cards.filter(c => c.id !== cardId);
  saveDecks();
}

export function startStudySession(deckId) {
  const deck = decks.find(d => d.id === deckId);
  if (!deck || deck.cards.length === 0) return null;
  
  studySession.activeDeck = deck;
  // Deep copy cards for session and shuffle or use as-is
  studySession.cards = [...deck.cards];
  studySession.currentIndex = 0;
  studySession.isFlipped = false;
  
  return studySession;
}

export function markCard(status) {
  const deck = studySession.activeDeck;
  const currentCardInSession = studySession.cards[studySession.currentIndex];
  
  // Find card in source deck and update status
  const sourceDeck = decks.find(d => d.id === deck.id);
  if (sourceDeck) {
    const sourceCard = sourceDeck.cards.find(c => c.id === currentCardInSession.id);
    if (sourceCard) {
      sourceCard.status = status;
      saveDecks();
    }
  }
  
  studySession.isFlipped = false;
  studySession.currentIndex++;
  
  const isFinished = studySession.currentIndex >= studySession.cards.length;
  return {
    isFinished,
    session: studySession
  };
}

/**
 * Gets the total card count across all decks
 */
export function getTotalCardCount() {
  return decks.reduce((acc, curr) => acc + curr.cards.length, 0);
}

/**
 * UI Render: Decks grid
 */
export function renderDecks(containerEl, onStudy, onManage, onDelete) {
  if (!containerEl) return;
  containerEl.innerHTML = '';
  
  if (decks.length === 0) {
    containerEl.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <p>No study decks available. Create one to begin revision!</p>
      </div>
    `;
    return;
  }
  
  decks.forEach(deck => {
    // Calculate mastery percentages
    const total = deck.cards.length;
    const mastered = deck.cards.filter(c => c.status === 'mastered').length;
    const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    
    const card = document.createElement('div');
    card.className = 'card glass-card deck-card';
    
    card.innerHTML = `
      <div class="deck-card-header">
        <span class="quiz-badge" style="background: rgba(20, 184, 166, 0.1); color: var(--color-teal); border-color: rgba(20, 184, 166, 0.2);">
          ${total} Cards
        </span>
        <button class="icon-btn delete-deck-btn" data-id="${deck.id}" title="Delete Deck">
          <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
        </button>
      </div>
      <div class="deck-card-body">
        <h4>${escapeHTML(deck.name)}</h4>
        <p>${mastered} Mastered (${pct}%)</p>
      </div>
      <div class="deck-card-actions">
        <button class="btn btn-secondary btn-sm manage-deck-btn" data-id="${deck.id}">
          <i data-lucide="edit" style="width: 14px; height: 14px;"></i> Edit
        </button>
        <button class="btn btn-primary btn-sm study-deck-btn" data-id="${deck.id}" ${total === 0 ? 'disabled' : ''}>
          <i data-lucide="book-open" style="width: 14px; height: 14px;"></i> Study
        </button>
      </div>
    `;
    
    const studyBtn = card.querySelector('.study-deck-btn');
    if (total > 0) {
      studyBtn.addEventListener('click', () => onStudy(deck.id));
    }
    
    const manageBtn = card.querySelector('.manage-deck-btn');
    manageBtn.addEventListener('click', () => onManage(deck.id));
    
    const deleteBtn = card.querySelector('.delete-deck-btn');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onDelete(deck.id);
    });
    
    containerEl.appendChild(card);
  });
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

/**
 * UI Render: Study card state
 */
export function renderActiveCard(frontEl, backEl, progressEl, flipperEl) {
  const currentCard = studySession.cards[studySession.currentIndex];
  
  if (progressEl) {
    progressEl.textContent = `${studySession.currentIndex + 1} / ${studySession.cards.length} Cards`;
  }
  
  if (frontEl) {
    frontEl.textContent = currentCard.front;
  }
  
  if (backEl) {
    backEl.textContent = currentCard.back;
  }
  
  if (flipperEl) {
    flipperEl.classList.remove('flipped');
  }
}

/**
 * UI Render: Cards list inside Deck editor
 */
export function renderCardsEditList(containerEl, deckId, onDeleteCard) {
  if (!containerEl) return;
  containerEl.innerHTML = '';
  
  const deck = decks.find(d => d.id === deckId);
  if (!deck) return;
  
  if (deck.cards.length === 0) {
    containerEl.innerHTML = `
      <li class="empty-state">No cards in this deck yet. Create some on the left!</li>
    `;
    return;
  }
  
  deck.cards.forEach(card => {
    const li = document.createElement('li');
    li.className = 'card-edit-item';
    
    li.innerHTML = `
      <div class="card-edit-text-pair">
        <span class="card-edit-q">${escapeHTML(card.front)}</span>
        <span class="card-edit-a">${escapeHTML(card.back)}</span>
      </div>
      <button class="icon-btn delete-card-btn" data-id="${card.id}" title="Remove Card">
        <i data-lucide="x" style="width: 16px; height: 16px; color: var(--color-danger);"></i>
      </button>
    `;
    
    const deleteBtn = li.querySelector('.delete-card-btn');
    deleteBtn.addEventListener('click', () => {
      onDeleteCard(deckId, card.id);
    });
    
    containerEl.appendChild(li);
  });
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}
