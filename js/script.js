<script>
// Task Management Application
class TodoApp {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        this.taskIdCounter = this.tasks.length > 0 ? Math.max(...this.tasks.map(t => t.id)) + 1 : 1;
        
        this.initializeElements();
        this.bindEvents();
        this.render();
        this.updateStats();
    }

    initializeElements() {
        this.taskInput = document.getElementById('taskInput');
        this.addTaskBtn = document.getElementById('addTaskBtn');
        this.tasksList = document.getElementById('tasksList');
        this.emptyState = document.getElementById('emptyState');
        this.charCount = document.getElementById('charCount');
        this.totalTasks = document.getElementById('totalTasks');
        this.activeTasks = document.getElementById('activeTasks');
        this.completedTasks = document.getElementById('completedTasks');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        this.clearCompletedBtn = document.getElementById('clearCompletedBtn');
        this.toast = document.getElementById('toast');
        this.toastMessage = document.getElementById('toastMessage');
    }

    bindEvents() {
        // Add task events
        this.addTaskBtn.addEventListener('click', () => this.addTask());
        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });
        
        // Character counter
        this.taskInput.addEventListener('input', () => this.updateCharCounter());
        
        // Filter events
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });
        
        // Clear completed tasks
        this.clearCompletedBtn.addEventListener('click', () => this.clearCompleted());
        
        // Initial character counter update
        this.updateCharCounter();
    }

    addTask() {
        const text = this.taskInput.value.trim();
        
        if (!text) {
            this.showToast('Please enter a task!', 'error');
            this.taskInput.focus();
            return;
        }

        if (text.length > 100) {
            this.showToast('Task is too long! Maximum 100 characters.', 'error');
            return;
        }

        // Check for duplicate tasks
        if (this.tasks.some(task => task.text.toLowerCase() === text.toLowerCase())) {
            this.showToast('This task already exists!', 'error');
            return;
        }

        const newTask = {
            id: this.taskIdCounter++,
            text: text,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };

        this.tasks.push(newTask);
        this.taskInput.value = '';
        this.updateCharCounter();
        this.saveToLocalStorage();
        this.render();
        this.updateStats();
        this.showToast('Task added successfully!', 'success');
        
        // Focus back on input for quick task addition
        this.taskInput.focus();
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? new Date().toISOString() : null;
            this.saveToLocalStorage();
            this.render();
            this.updateStats();
            
            const message = task.completed ? 'Task completed! 🎉' : 'Task marked as active';
            this.showToast(message, 'success');
        }
    }

    deleteTask(id) {
        const taskElement = document.querySelector(`[data-id="${id}"]`);
        taskElement.classList.add('removing');
        
        setTimeout(() => {
            this.tasks = this.tasks.filter(t => t.id !== id);
            this.saveToLocalStorage();
            this.render();
            this.updateStats();
            this.showToast('Task deleted successfully!', 'success');
        }, 300);
    }

    editTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;

        const newText = prompt('Edit task:', task.text);
        if (newText !== null && newText.trim() !== '') {
            const trimmedText = newText.trim();
            
            if (trimmedText.length > 100) {
                this.showToast('Task is too long! Maximum 100 characters.', 'error');
                return;
            }

            // Check for duplicate tasks (excluding current task)
            if (this.tasks.some(t => t.id !== id && t.text.toLowerCase() === trimmedText.toLowerCase())) {
                this.showToast('This task already exists!', 'error');
                return;
            }

            task.text = trimmedText;
            this.saveToLocalStorage();
            this.render();
            this.showToast('Task updated successfully!', 'success');
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update active filter button
        this.filterBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        
        this.render();
    }

    clearCompleted() {
        const completedCount = this.tasks.filter(task => task.completed).length;
        
        if (completedCount === 0) {
            this.showToast('No completed tasks to clear!', 'error');
            return;
        }

        if (confirm(`Delete ${completedCount} completed task${completedCount > 1 ? 's' : ''}?`)) {
            this.tasks = this.tasks.filter(task => !task.completed);
            this.saveToLocalStorage();
            this.render();
            this.updateStats();
            this.showToast(`${completedCount} completed task${completedCount > 1 ? 's' : ''} deleted!`, 'success');
        }
    }

    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'active':
                return this.tasks.filter(task => !task.completed);
            case 'completed':
                return this.tasks.filter(task => task.completed);
            default:
                return this.tasks;
        }
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffInMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffInMinutes < 1) return 'Just now';
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        
        const diffInHours = Math.floor(diffInMinutes / 60);
        if (diffInHours < 24) return `${diffInHours}h ago`;
        
        const diffInDays = Math.floor(diffInHours / 24);
        if (diffInDays < 7) return `${diffInDays}d ago`;
        
        return date.toLocaleDateString();
    }

    render() {
        const filteredTasks = this.getFilteredTasks();
        
        if (filteredTasks.length === 0) {
            this.tasksList.innerHTML = '';
            this.emptyState.classList.remove('hidden');
            
            // Update empty state message based on filter
            const emptyMessages = {
                all: { title: 'No tasks yet!', subtitle: 'Add your first task above to get started' },
                active: { title: 'No active tasks!', subtitle: 'All tasks are completed 🎉' },
                completed: { title: 'No completed tasks!', subtitle: 'Complete some tasks to see them here' }
            };
            
            const message = emptyMessages[this.currentFilter];
            this.emptyState.querySelector('h3').textContent = message.title;
            this.emptyState.querySelector('p').textContent = message.subtitle;
        } else {
            this.emptyState.classList.add('hidden');
            this.tasksList.innerHTML = filteredTasks.map(task => `
                <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                    <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
                         onclick="todoApp.toggleTask(${task.id})">
                    </div>
                    <span class="task-text">${this.escapeHtml(task.text)}</span>
                    <span class="task-created-time">${this.formatDate(task.createdAt)}</span>
                    <div class="task-actions">
                        <button class="task-btn edit-btn" onclick="todoApp.editTask(${task.id})" title="Edit task">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="task-btn delete-btn" onclick="todoApp.deleteTask(${task.id})" title="Delete task">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `).join('');
        }
        
        // Update clear completed button state
        const hasCompleted = this.tasks.some(task => task.completed);
        this.clearCompletedBtn.disabled = !hasCompleted;
    }

    updateStats() {
        const total = this.tasks.length;
        const active = this.tasks.filter(task => !task.completed).length;
        const completed = this.tasks.filter(task => task.completed).length;
        
        this.totalTasks.textContent = total;
        this.activeTasks.textContent = active;
        this.completedTasks.textContent = completed;
        
        // Update add button state
        this.addTaskBtn.disabled = this.taskInput.value.trim().length === 0;
    }

    updateCharCounter() {
        const length = this.taskInput.value.length;
        this.charCount.textContent = `${length}/100`;
        this.charCount.style.color = length > 90 ? '#ef4444' : length > 75 ? '#f59e0b' : '#64748b';
        
        // Update add button state
        this.addTaskBtn.disabled = length === 0;
    }

    saveToLocalStorage() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    showToast(message, type = 'success') {
        this.toastMessage.textContent = message;
        this.toast.className = `toast show ${type}`;
        
        setTimeout(() => {
            this.toast.classList.remove('show');
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.todoApp = new TodoApp();
});

// Add some keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + / to focus on input
    if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        document.getElementById('taskInput').focus();
    }
    
    // Escape to clear input
    if (e.key === 'Escape') {
        const input = document.getElementById('taskInput');
        if (input === document.activeElement) {
            input.value = '';
            todoApp.updateCharCounter();
        }
    }
});
</script>