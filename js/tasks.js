/* ==========================================================================
   AetherFlow - Tasks & Reminders Module
   ========================================================================== */

let tasks = JSON.parse(localStorage.getItem('aetherflow_tasks')) || [];

export function getTasks() {
  return tasks;
}

export function saveTasks() {
  localStorage.setItem('aetherflow_tasks', JSON.stringify(tasks));
}

export function addTask(title, category, priority, due) {
  const newTask = {
    id: 'task_' + Date.now(),
    title,
    category,
    priority,
    due: due ? new Date(due).toISOString() : null,
    completed: false,
    reminderTriggered: false
  };
  tasks.push(newTask);
  saveTasks();
  return newTask;
}

export function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
  }
  return task;
}

export function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
}

/**
 * Periodically checks if any tasks have reached their scheduled reminder time.
 * @param {Function} callback - Executed when a reminder is active.
 */
export function startReminderDaemon(callback) {
  setInterval(() => {
    const now = new Date();
    tasks.forEach(task => {
      if (task.due && !task.completed && !task.reminderTriggered) {
        const dueDate = new Date(task.due);
        if (now >= dueDate) {
          task.reminderTriggered = true;
          saveTasks();
          callback(task);
        }
      }
    });
  }, 1000);
}

/**
 * Render task elements into target DOM containers.
 */
export function renderTasks(containerEl, filter = 'all', onToggle, onDelete) {
  if (!containerEl) return;
  
  containerEl.innerHTML = '';
  
  const filteredTasks = tasks.filter(task => {
    if (filter === 'completed') return task.completed;
    if (filter === 'active') return !task.completed;
    return true; // 'all'
  });
  
  if (filteredTasks.length === 0) {
    containerEl.innerHTML = `
      <div class="empty-state">
        <p>No tasks found in this section. Add some tasks to begin!</p>
      </div>
    `;
    return;
  }
  
  filteredTasks.forEach(task => {
    const card = document.createElement('div');
    card.className = `task-card ${task.completed ? 'completed' : ''}`;
    card.id = task.id;
    
    // Format Due Time
    let dueString = '';
    if (task.due) {
      const date = new Date(task.due);
      dueString = `
        <div class="task-due-time">
          <i data-lucide="clock" style="width: 12px; height: 12px;"></i>
          <span>${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      `;
    }
    
    card.innerHTML = `
      <div class="task-card-left">
        <div class="task-checkbox-container">
          <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}">
          <div class="checkbox-visual">
            <i data-lucide="check" style="width: 14px; height: 14px;"></i>
          </div>
        </div>
        <div class="task-details">
          <span class="task-title-text">${escapeHTML(task.title)}</span>
          <div class="task-meta">
            <span class="meta-tag">${escapeHTML(task.category)}</span>
            <span class="prio-badge prio-${task.priority}">${task.priority}</span>
            ${dueString}
          </div>
        </div>
      </div>
      <button class="icon-btn delete-task-btn" data-id="${task.id}" title="Delete Task">
        <i data-lucide="trash-2" style="width: 18px; height: 18px;"></i>
      </button>
    `;
    
    // Event listeners
    const checkbox = card.querySelector('.task-checkbox');
    checkbox.addEventListener('change', () => {
      onToggle(task.id);
    });
    
    const deleteBtn = card.querySelector('.delete-task-btn');
    deleteBtn.addEventListener('click', () => {
      onDelete(task.id);
    });
    
    containerEl.appendChild(card);
  });
  
  // Re-run Lucide to render newly injected icons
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
