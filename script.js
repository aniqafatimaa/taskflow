// ============ STATE MANAGEMENT ============
let tasks = [];
let lists = [];
let stickyNotes = [];
let currentView = 'today';
let currentList = 'all';
let selectedTaskId = null;
let sidebarOpen = true;
let detailPanelOpen = true;
let screenSize = 'desktop';

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    renderTasks();
    renderLists();
    renderStickyNotes();
    setupEventListeners();
    checkReminders();
    updateUIForScreenSize();
    setInterval(checkReminders, 60000); // Check reminders every minute
    
    // Handle window resize
    window.addEventListener('resize', handleWindowResize);
});

// ============ TOGGLE FUNCTIONS ============
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    
    sidebarOpen = !sidebarOpen;
    
    if (sidebarOpen) {
        sidebar.classList.remove('collapsed', 'hidden');
        sidebar.classList.add('show');
    } else {
        sidebar.classList.add('hidden', 'collapsed');
        sidebar.classList.remove('show');
    }
    
    updateToggleButtons();
}

function toggleDetailPanel() {
    const detailPanel = document.getElementById('task-detail');
    
    detailPanelOpen = !detailPanelOpen;
    
    if (detailPanelOpen) {
        detailPanel.classList.remove('collapsed', 'hidden');
        detailPanel.classList.add('show');
    } else {
        detailPanel.classList.add('hidden', 'collapsed');
        detailPanel.classList.remove('show');
    }
    
    updateToggleButtons();
}

function updateUIForScreenSize() {
    const width = window.innerWidth;
    const sidebar = document.querySelector('.sidebar');
    const detailPanel = document.getElementById('task-detail');
    const menuToggle = document.querySelector('.menu-toggle');
    const detailToggle = document.getElementById('detail-panel-toggle-btn');
    
    // Determine screen size
    if (width <= 600) {
        screenSize = 'mobile';
    } else if (width <= 900) {
        screenSize = 'tablet';
    } else if (width <= 1200) {
        screenSize = 'desktop-tablet';
    } else {
        screenSize = 'desktop';
    }
    
    // Check if user has explicitly opened the panels
    const sidebarIsOpen = sidebar.classList.contains('show');
    const detailPanelIsOpen = detailPanel.classList.contains('show');

    // Reset states on resize
    if (screenSize === 'desktop') {
        // Desktop: both sidebars always visible
        sidebarOpen = true;
        detailPanelOpen = true;
        sidebar.classList.remove('collapsed', 'show', 'hidden', 'mobile-overlay');
        detailPanel.classList.remove('collapsed', 'show', 'hidden', 'mobile-overlay');
        menuToggle.classList.add('hidden');
        detailToggle.classList.add('hidden');
    } else if (screenSize === 'desktop-tablet') {
        // 900-1200px: sidebar collapsible, detail panel always visible
        sidebar.classList.remove('collapsed');
        if (sidebarIsOpen) {
            sidebar.classList.add('mobile-overlay', 'show');
            sidebar.classList.remove('hidden');
            sidebarOpen = true;
        } else {
            sidebar.classList.add('mobile-overlay', 'hidden');
            sidebar.classList.remove('show');
            sidebarOpen = false;
        }
        detailPanel.classList.remove('mobile-overlay', 'collapsed', 'hidden', 'show');
        // Detail panel always visible in this range
        detailPanelOpen = true;
        menuToggle.classList.remove('hidden');
        detailToggle.classList.add('hidden');
    } else if (screenSize === 'tablet' || screenSize === 'mobile') {
        // <900px: both sidebars as overlays
        sidebar.classList.remove('collapsed');
        if (sidebarIsOpen) {
            sidebar.classList.add('mobile-overlay', 'show');
            sidebar.classList.remove('hidden');
            sidebarOpen = true;
        } else {
            sidebar.classList.add('mobile-overlay', 'hidden');
            sidebar.classList.remove('show');
            sidebarOpen = false;
        }
        if (detailPanelIsOpen) {
            detailPanel.classList.add('mobile-overlay', 'show');
            detailPanel.classList.remove('hidden');
            detailPanelOpen = true;
        } else {
            detailPanel.classList.add('mobile-overlay', 'hidden');
            detailPanel.classList.remove('show');
            detailPanelOpen = false;
        }
        menuToggle.classList.remove('hidden');
        detailToggle.classList.remove('hidden');
    }
    
    updateToggleButtons();
}

function updateToggleButtons() {
    const menuToggle = document.querySelector('.menu-toggle');
    const detailToggle = document.getElementById('detail-panel-toggle-btn');
    
    // Always show both buttons on all screens
    // Hide menu toggle if sidebar is open
    if (sidebarOpen) {
        menuToggle.classList.add('hidden');
    } else {
        menuToggle.classList.remove('hidden');
    }
    
    // Hide detail toggle if panel is open
    if (detailPanelOpen) {
        detailToggle.classList.add('hidden');
    } else {
        detailToggle.classList.remove('hidden');
    }
}

function handleWindowResize() {
    updateUIForScreenSize();
}

// ============ LOCAL STORAGE ============
function loadData() {
    const savedTasks = localStorage.getItem('tasks');
    const savedLists = localStorage.getItem('lists');
    const savedStickyNotes = localStorage.getItem('stickyNotes');

    tasks = savedTasks ? JSON.parse(savedTasks) : [];
    lists = savedLists ? JSON.parse(savedLists) : [
        { id: 'personal', name: 'Personal', color: '#FF6B9D' },
        { id: 'work', name: 'Work', color: '#4A90E2' },
        { id: 'shopping', name: 'Shopping', color: '#F5A623' }
    ];
    stickyNotes = savedStickyNotes ? JSON.parse(savedStickyNotes) : [];
}

function saveData() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
    localStorage.setItem('lists', JSON.stringify(lists));
    localStorage.setItem('stickyNotes', JSON.stringify(stickyNotes));
}

// ============ EVENT LISTENERS ============
function setupEventListeners() {
    // Menu items
    document.querySelectorAll('.menu-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.menu-item').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentView = btn.dataset.view;
            selectedTaskId = null;
            
            // Close sidebar on mobile/tablet after selection
            if (screenSize === 'tablet' || screenSize === 'mobile' || screenSize === 'desktop-tablet') {
                sidebarOpen = false;
                const sidebar = document.querySelector('.sidebar');
                sidebar.classList.add('hidden');
                updateToggleButtons();
            }
            
            if (currentView === 'calendar') {
                openCalendar();
            } else if (currentView === 'sticky-wall') {
                openStickyWall();
            } else {
                renderTasks();
                updateDetailPanel();
            }
        });
    });

    // List items
    document.querySelectorAll('.list-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.list-item').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentList = btn.dataset.list;
            renderTasks();
            selectedTaskId = null;
            updateDetailPanel();
        });
    });
}

// ============ TASK MANAGEMENT ============
function openAddTaskModal() {
    const modal = document.getElementById('add-task-modal');
    modal.classList.add('show');
    document.getElementById('task-form').reset();
    document.getElementById('task-date').valueAsDate = new Date();
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}

function updateDateField() {
    const taskType = document.getElementById('task-type').value;
    const dateInput = document.getElementById('task-date');
    
    if (taskType === 'today') {
        dateInput.valueAsDate = new Date();
        dateInput.disabled = true;
    } else if (taskType === 'upcoming') {
        dateInput.disabled = false;
    } else if (taskType === 'anytime') {
        dateInput.disabled = true;
        dateInput.value = '';
    }
}

function saveTask(e) {
    e.preventDefault();

    const newTask = {
        id: Date.now(),
        title: document.getElementById('task-title').value,
        description: document.getElementById('task-description').value,
        category: document.getElementById('task-category').value,
        type: document.getElementById('task-type').value,
        dueDate: document.getElementById('task-date').value,
        priority: document.getElementById('task-priority').value,
        link: document.getElementById('task-link').value,
        reminder: document.getElementById('task-reminder').checked,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.push(newTask);
    saveData();
    closeModal('add-task-modal');
    renderTasks();
    showNotification(`Task "${newTask.title}" created! ✨`);
}

function deleteTask(taskId) {
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex > -1) {
        const taskName = tasks[taskIndex].title;
        tasks.splice(taskIndex, 1);
        saveData();
        renderTasks();
        selectedTaskId = null;
        updateDetailPanel();
        showNotification(`Task "${taskName}" deleted.`);
    }
}

function toggleTaskComplete(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveData();
        renderTasks();
        updateDetailPanel();
        if (task.completed) {
            showNotification(`Great job! "${task.title}" completed! 🎉`);
        }
    }
}

// ============ FILTERING & RENDERING ============
function getFilteredTasks() {
    let filtered = tasks;

    // Filter by view
    switch (currentView) {
        case 'today':
            filtered = filtered.filter(t => {
                if (t.type === 'today') return true;
                if (t.dueDate === getTodayDate()) return true;
                return false;
            });
            break;
        case 'upcoming':
            filtered = filtered.filter(t => {
                if (t.type === 'upcoming') return true;
                if (t.dueDate && t.dueDate > getTodayDate()) return true;
                return false;
            });
            break;
        case 'expired':
            filtered = filtered.filter(t => {
                if (t.dueDate && t.dueDate < getTodayDate() && !t.completed) return true;
                return false;
            });
            break;
        case 'anytime':
            filtered = filtered.filter(t => t.type === 'anytime');
            break;
    }

    // Filter by list
    if (currentList !== 'all') {
        filtered = filtered.filter(t => t.category === currentList);
    }

    return filtered.sort((a, b) => {
        // Incomplete tasks first
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
        }
        // By priority
        const priorityMap = { high: 0, medium: 1, low: 2 };
        return priorityMap[a.priority] - priorityMap[b.priority];
    });
}

function renderTasks() {
    const tasksList = document.getElementById('tasks-list');
    const emptyState = document.getElementById('empty-state');
    const filteredTasks = getFilteredTasks();

    // Update section title
    const titles = {
        today: "Today's Tasks",
        upcoming: 'Upcoming Tasks',
        expired: 'Expired Tasks',
        anytime: 'Anytime',
        calendar: 'Calendar',
        'sticky-wall': 'Sticky Wall'
    };
    document.getElementById('section-title').textContent = titles[currentView] || "Tasks";

    if (filteredTasks.length === 0) {
        tasksList.style.display = 'none';
        emptyState.style.display = 'flex';
        return;
    }

    tasksList.style.display = 'flex';
    emptyState.style.display = 'none';

    tasksList.innerHTML = filteredTasks.map(task => `
        <div class="task-card ${task.completed ? 'completed' : ''} ${selectedTaskId === task.id ? 'selected' : ''}" 
             onclick="selectTask(${task.id})"
             data-task-id="${task.id}">
            <div class="task-header">
                <div class="checkbox" onclick="event.stopPropagation(); toggleTaskComplete(${task.id})">
                    ${task.completed ? '✓' : ''}
                </div>
                <div class="task-info">
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
                    <div class="task-meta">
                        <span class="task-category" style="background: ${getListColor(task.category)}20; color: ${getListColor(task.category)};">
                            ${getListName(task.category)}
                        </span>
                        ${task.dueDate ? `
                            <span class="task-due ${isExpired(task.dueDate) && !task.completed ? 'urgent' : ''}">
                                <i class="fas fa-calendar"></i> ${formatDate(task.dueDate)}
                            </span>
                        ` : ''}
                        <div class="task-priority ${task.priority}"></div>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function selectTask(taskId) {
    selectedTaskId = taskId;
    renderTasks();
    updateDetailPanel();
}

function updateDetailPanel() {
    const detailContent = document.getElementById('detail-content');

    if (!selectedTaskId) {
        detailContent.innerHTML = `
            <div class="no-selection">
                <i class="fas fa-hand-point-left"></i>
                <p>Select a task to see details</p>
            </div>
        `;
        return;
    }

    const task = tasks.find(t => t.id === selectedTaskId);
    if (!task) return;

    detailContent.innerHTML = `
        <div class="detail-header">
            <div class="detail-title">${escapeHtml(task.title)}</div>
            <button class="detail-close" onclick="selectedTaskId = null; updateDetailPanel()">×</button>
        </div>

        ${task.description ? `
            <div class="detail-section">
                <div class="detail-section-title">Description</div>
                <div class="detail-section-content">${escapeHtml(task.description)}</div>
            </div>
        ` : ''}

        <div class="detail-section">
            <div class="detail-section-title">Details</div>
            <div class="detail-section-content">
                <p><strong>List:</strong> ${getListName(task.category)}</p>
                <p><strong>Priority:</strong> <span style="text-transform: capitalize;">${task.priority}</span></p>
                ${task.dueDate ? `<p><strong>Due Date:</strong> ${formatDate(task.dueDate)}</p>` : ''}
                <p><strong>Status:</strong> ${task.completed ? '✓ Completed' : 'Pending'}</p>
            </div>
        </div>

        ${task.link ? `
            <div class="detail-section">
                <div class="detail-section-title">Reference Link</div>
                <div class="detail-section-content">
                    <a href="${task.link}" target="_blank" class="detail-link">
                        <i class="fas fa-external-link-alt"></i> Open Link
                    </a>
                </div>
            </div>
        ` : ''}

        <div class="detail-section">
            <div class="detail-section-title">Actions</div>
            <div class="detail-actions">
                <button class="detail-btn" onclick="toggleTaskComplete(${task.id})">
                    <i class="fas fa-check"></i> ${task.completed ? 'Mark Incomplete' : 'Mark Complete'}
                </button>
                <button class="detail-btn danger" onclick="deleteTask(${task.id})">
                    <i class="fas fa-trash"></i> Delete Task
                </button>
            </div>
        </div>
    `;
}

// ============ LIST MANAGEMENT ============
function openAddListModal() {
    document.getElementById('add-list-modal').classList.add('show');
    document.getElementById('list-form').reset();
}

function saveList(e) {
    e.preventDefault();
    
    const listName = document.getElementById('list-name').value;
    const listColor = document.querySelector('input[name="list-color"]:checked')?.value || '#000';

    const newList = {
        id: listName.toLowerCase().replace(/\s+/g, '-'),
        name: listName,
        color: listColor
    };

    lists.push(newList);
    saveData();
    closeModal('add-list-modal');
    renderLists();
    showNotification(`List "${listName}" created! ✅`);
}

function renderLists() {
    const listContainer = document.querySelector('.list-container');
    
    listContainer.innerHTML = `
        <button class="list-item ${currentList === 'all' ? 'active' : ''}" data-list="all">
            <span class="list-color" style="background: #000;"></span>
            All Tasks
        </button>
    ` + lists.map(list => `
        <button class="list-item ${currentList === list.id ? 'active' : ''}" data-list="${list.id}">
            <span class="list-color" style="background: ${list.color};"></span>
            ${list.name}
        </button>
    `).join('');

    // Re-attach event listeners
    setupEventListeners();
}

function getListName(listId) {
    const list = lists.find(l => l.id === listId);
    return list ? list.name : 'Unknown';
}

function getListColor(listId) {
    const list = lists.find(l => l.id === listId);
    return list ? list.color : '#000';
}

// ============ CALENDAR ============
function openCalendar() {
    const modal = document.getElementById('calendar-modal');
    renderCalendar();
    modal.classList.add('show');
}

function renderCalendar() {
    const container = document.getElementById('calendar-container');
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    let html = `
        <div class="calendar-header">
            <button onclick="changeMonth(-1)">← Previous</button>
            <h3>${firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
            <button onclick="changeMonth(1)">Next →</button>
        </div>
        <div class="calendar-days">
            <div class="calendar-day-name">Sun</div>
            <div class="calendar-day-name">Mon</div>
            <div class="calendar-day-name">Tue</div>
            <div class="calendar-day-name">Wed</div>
            <div class="calendar-day-name">Thu</div>
            <div class="calendar-day-name">Fri</div>
            <div class="calendar-day-name">Sat</div>
    `;

    // Empty cells before first day
    for (let i = 0; i < startingDayOfWeek; i++) {
        html += '<div class="calendar-date disabled"></div>';
    }

    // Days of month
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const dateStr = date.toISOString().split('T')[0];
        const taskCount = tasks.filter(t => t.dueDate === dateStr).length;
        const isToday = dateStr === getTodayDate();

        html += `
            <div class="calendar-date ${isToday ? 'today' : ''} ${taskCount > 0 ? 'has-tasks' : ''}" 
                 onclick="filterByDate('${dateStr}')" title="${taskCount} tasks">
                ${day}
            </div>
        `;
    }

    html += '</div>';
    container.innerHTML = html;
}

function changeMonth(offset) {
    // Add month navigation logic here if needed
    renderCalendar();
}

function filterByDate(dateStr) {
    closeModal('calendar-modal');
    currentView = 'upcoming';
    document.querySelectorAll('.menu-item').forEach(b => {
        b.classList.remove('active');
        if (b.dataset.view === 'upcoming') b.classList.add('active');
    });
    renderTasks();
}

// ============ STICKY NOTES ============
function openStickyWall() {
    const modal = document.getElementById('sticky-wall-modal');
    renderStickyNotes();
    modal.classList.add('show');
}

function openStickyNoteForm() {
    document.getElementById('sticky-note-form-modal').classList.add('show');
    document.getElementById('sticky-form').reset();
    document.getElementById('color-yellow').checked = true;
}

function saveStickyNote(e) {
    e.preventDefault();
    
    const content = document.getElementById('sticky-text').value;
    const color = document.querySelector('input[name="sticky-color"]:checked').value;

    const newNote = {
        id: Date.now(),
        content: content,
        color: color,
        createdAt: new Date().toISOString()
    };

    stickyNotes.push(newNote);
    saveData();
    closeModal('sticky-note-form-modal');
    renderStickyNotes();
    showNotification(`Note added to sticky wall! 🎀`);
}

function deleteStickyNote(noteId) {
    const noteIndex = stickyNotes.findIndex(n => n.id === noteId);
    if (noteIndex > -1) {
        stickyNotes.splice(noteIndex, 1);
        saveData();
        renderStickyNotes();
    }
}

function renderStickyNotes() {
    const wall = document.getElementById('sticky-wall');
    if (!wall) return;

    document.getElementById('note-count').textContent = stickyNotes.length;

    wall.innerHTML = stickyNotes.map(note => {
        const createdDate = new Date(note.createdAt);
        const timeStr = createdDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        
        return `
            <div class="sticky-note ${note.color}">
                <div class="sticky-content">${escapeHtml(note.content)}</div>
                <div class="sticky-actions">
                    <span class="sticky-time">${timeStr}</span>
                    <button class="sticky-delete" onclick="deleteStickyNote(${note.id})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// ============ REMINDERS ============
function checkReminders() {
    const now = new Date();
    const today = getTodayDate();

    tasks.forEach(task => {
        if (task.reminder && !task.completed && task.dueDate === today) {
            const taskTime = new Date(task.dueDate + 'T09:00:00'); // 9 AM reminder
            if (now.getHours() === 9 && now.getMinutes() === 0) {
                showNotification(`⏰ Reminder: "${task.title}" is due today!`);
            }
        }

        // Show expired task notification
        if (!task.completed && task.dueDate && task.dueDate < today) {
            if (now.getHours() === 8 && now.getMinutes() === 0) { // 8 AM check
                showNotification(`⚠️ Task "${task.title}" is overdue!`, 'warning');
            }
        }
    });
}

// ============ UTILITIES ============
function getTodayDate() {
    const today = new Date();
    return today.toISOString().split('T')[0];
}

function formatDate(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    const today = new Date(getTodayDate() + 'T00:00:00');
    const dayDiff = Math.floor((date - today) / (1000 * 60 * 60 * 24));

    if (dayDiff === 0) return 'Today';
    if (dayDiff === 1) return 'Tomorrow';
    if (dayDiff === -1) return 'Yesterday';

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function isExpired(dateStr) {
    return dateStr < getTodayDate();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    document.getElementById('notification-text').textContent = message;
    notification.classList.add('show');

    setTimeout(() => {
        notification.classList.remove('show');
    }, 4000);
}

// ============ MODAL CLOSE ON BACKGROUND CLICK ============
window.addEventListener('click', (e) => {
    const modals = document.querySelectorAll('.modal.show');
    modals.forEach(modal => {
        if (e.target === modal) {
            modal.classList.remove('show');
        }
    });
});

// ============ KEYBOARD SHORTCUTS ============
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal.show').forEach(m => {
            m.classList.remove('show');
        });
    }
    if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        openAddTaskModal();
    }
});
