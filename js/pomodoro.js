/* ==========================================================================
   AetherFlow - Pomodoro Timer Module
   ========================================================================== */

let config = JSON.parse(localStorage.getItem('aetherflow_pomo_config')) || {
  work: 25,
  shortBreak: 5,
  longBreak: 15
};

let state = {
  currentType: 'work', // 'work', 'shortBreak', 'longBreak'
  timeLeft: config.work * 60,
  isRunning: false,
  totalDuration: config.work * 60,
  completedSessions: parseInt(localStorage.getItem('aetherflow_pomo_completed')) || 0,
  accumulatedFocusMinutes: parseInt(localStorage.getItem('aetherflow_pomo_minutes')) || 0
};

let timerInterval = null;
let onTickCallback = null;
let onCompleteCallback = null;

export function getPomoState() {
  return state;
}

export function getPomoConfig() {
  return config;
}

export function updatePomoConfig(workMin, shortMin, longMin) {
  config.work = parseInt(workMin) || 25;
  config.shortBreak = parseInt(shortMin) || 5;
  config.longBreak = parseInt(longMin) || 15;
  localStorage.setItem('aetherflow_pomo_config', JSON.stringify(config));
  
  if (!state.isRunning) {
    resetTimer();
  }
}

export function startTimer(onTick, onComplete) {
  if (state.isRunning) return;
  
  onTickCallback = onTick;
  onCompleteCallback = onComplete;
  state.isRunning = true;
  
  timerInterval = setInterval(() => {
    tick();
  }, 1000);
  
  if (onTickCallback) onTickCallback(state);
}

export function pauseTimer() {
  if (!state.isRunning) return;
  state.isRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
  if (onTickCallback) onTickCallback(state);
}

export function resetTimer() {
  pauseTimer();
  let duration = config.work;
  if (state.currentType === 'shortBreak') duration = config.shortBreak;
  if (state.currentType === 'longBreak') duration = config.longBreak;
  
  state.timeLeft = duration * 60;
  state.totalDuration = duration * 60;
  if (onTickCallback) onTickCallback(state);
}

export function skipSession() {
  pauseTimer();
  // Cycles work -> shortBreak -> work -> longBreak (after 4 work sessions)
  if (state.currentType === 'work') {
    state.completedSessions++;
    localStorage.setItem('aetherflow_pomo_completed', state.completedSessions);
    
    // Increment accumulated study minutes
    const sessionMins = Math.floor(state.totalDuration / 60);
    state.accumulatedFocusMinutes += sessionMins;
    localStorage.setItem('aetherflow_pomo_minutes', state.accumulatedFocusMinutes);
    
    if (state.completedSessions % 4 === 0) {
      state.currentType = 'longBreak';
    } else {
      state.currentType = 'shortBreak';
    }
  } else {
    state.currentType = 'work';
  }
  
  resetTimer();
}

function tick() {
  if (state.timeLeft > 0) {
    state.timeLeft--;
    if (onTickCallback) onTickCallback(state);
  } else {
    // Session completed!
    playNotificationTone();
    const completedType = state.currentType;
    skipSession();
    
    if (onCompleteCallback) {
      onCompleteCallback(completedType, state);
    }
  }
}

/**
 * High-quality Synthesized Chime alert using browser Web Audio API
 */
export function playNotificationTone() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    // Create oscillator nodes for a complex beautiful chord
    const playTone = (freq, startTime, duration, type = 'sine') => {
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      
      gainNode.gain.setValueAtTime(0.15, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    };
    
    const now = audioCtx.currentTime;
    // Arpeggio chime
    playTone(523.25, now, 0.6, 'triangle');       // C5
    playTone(659.25, now + 0.15, 0.6, 'sine');    // E5
    playTone(783.99, now + 0.3, 0.8, 'sine');     // G5
    playTone(1046.50, now + 0.45, 1.2, 'sine');   // C6
  } catch (e) {
    console.error("Web Audio API failed or blocked: ", e);
  }
}

/**
 * Format helper for timers: seconds to mm:ss
 */
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

/**
 * Renders circular SVG progress ring and timer displays.
 */
export function renderPomoUI(countdownEl, progressRingEl, sessionBadgeEl, stateObj) {
  if (countdownEl) {
    countdownEl.textContent = formatTime(stateObj.timeLeft);
  }
  
  if (sessionBadgeEl) {
    let label = 'Work Session';
    if (stateObj.currentType === 'shortBreak') label = 'Short Break 🍵';
    if (stateObj.currentType === 'longBreak') label = 'Long Break 🌴';
    sessionBadgeEl.textContent = label;
  }
  
  if (progressRingEl) {
    const radius = 130;
    const circumference = 2 * Math.PI * radius; // 816.81
    
    let progress = 0;
    if (stateObj.totalDuration > 0) {
      progress = stateObj.timeLeft / stateObj.totalDuration;
    }
    
    const offset = circumference - (progress * circumference);
    progressRingEl.style.strokeDasharray = `${circumference}`;
    progressRingEl.style.strokeDashoffset = `${offset}`;
  }
}
