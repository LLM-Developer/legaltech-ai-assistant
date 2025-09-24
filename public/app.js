// LegalTech AI Assistant - Frontend Application
class LegalTechDashboard {
    constructor() {
        this.projects = [];
        this.categories = {};
        this.filteredProjects = [];
        this.chatHistory = [];
        this.currentTheme = localStorage.getItem('theme') || 'light';
        this.isRecording = false;
        this.mediaRecorder = null;
        this.audioChunks = [];
        
        this.init();
    }

    async init() {
        this.setupEventListeners();
        this.applyTheme();
        await this.loadProjects();
        this.renderProjects();
        this.updateStats();
        this.populateFilters();
    }

    setupEventListeners() {
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        
        // Refresh button
        document.getElementById('refreshBtn').addEventListener('click', () => this.refreshData());
        
        // Filter controls
        document.getElementById('categoryFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('statusFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('priorityFilter').addEventListener('change', () => this.applyFilters());
        
        // Chat functionality
        document.getElementById('sendBtn').addEventListener('click', () => this.sendMessage());
        document.getElementById('messageInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        document.getElementById('messageInput').addEventListener('input', (e) => {
            const sendBtn = document.getElementById('sendBtn');
            sendBtn.disabled = !e.target.value.trim();
        });
        
        // Voice functionality
        document.getElementById('voiceBtn').addEventListener('click', () => this.toggleVoiceRecording());
        document.getElementById('uploadAudioBtn').addEventListener('click', () => {
            document.getElementById('audioUpload').click();
        });
        document.getElementById('audioUpload').addEventListener('change', (e) => {
            if (e.target.files[0]) {
                this.uploadAudio(e.target.files[0]);
            }
        });
        
        // Clear chat
        document.getElementById('clearChatBtn').addEventListener('click', () => this.clearChat());
        
        // Modal functionality
        document.getElementById('modalClose').addEventListener('click', () => this.closeModal());
        document.getElementById('projectModal').addEventListener('click', (e) => {
            if (e.target.id === 'projectModal') {
                this.closeModal();
            }
        });
    }

    async loadProjects() {
        try {
            const response = await fetch('/data/projects.json');
            if (!response.ok) throw new Error('Failed to load projects');
            
            const data = await response.json();
            this.projects = data.projects || [];
            this.categories = data.categories || {};
            this.filteredProjects = [...this.projects];
            
            this.showToast('Projects loaded successfully', 'success');
        } catch (error) {
            console.error('Error loading projects:', error);
            this.showToast('Failed to load projects', 'error');
            this.renderError();
        }
    }

    renderProjects() {
        const grid = document.getElementById('projectsGrid');
        
        if (this.filteredProjects.length === 0) {
            grid.innerHTML = `
                <div class="loading-state">
                    <p>No projects found matching your filters.</p>
                    <button class="action-btn" onclick="dashboard.clearFilters()">Clear Filters</button>
                </div>
            `;
            return;
        }

        grid.innerHTML = this.filteredProjects.map(project => this.createProjectCard(project)).join('');
        
        // Add click listeners to project cards
        grid.querySelectorAll('.project-card').forEach(card => {
            card.addEventListener('click', () => {
                const projectId = card.dataset.projectId;
                const project = this.projects.find(p => p.id === projectId);
                if (project) {
                    this.showProjectModal(project);
                }
            });
        });
    }

    createProjectCard(project) {
        const category = this.categories[project.category];
        const statusClass = `status-${project.status}`;
        const priorityClass = `priority-${project.priority}`;
        
        return `
            <div class="project-card" data-project-id="${project.id}">
                <div class="project-header">
                    <div>
                        <h3 class="project-title">${this.escapeHtml(project.name)}</h3>
                        <span class="project-platform">${this.escapeHtml(project.platform)}</span>
                    </div>
                    <div class="project-status">
                        <span class="status-indicator ${statusClass}"></span>
                        <span>${this.capitalizeFirst(project.status)}</span>
                    </div>
                </div>
                
                <p class="project-description">${this.escapeHtml(project.description)}</p>
                
                <div class="project-meta">
                    <span class="priority-badge ${priorityClass}">${this.capitalizeFirst(project.priority)}</span>
                    <span class="project-updated">Updated: ${project.lastUpdated}</span>
                </div>
                
                <div class="project-technologies">
                    ${project.technologies.map(tech => 
                        `<span class="tech-tag">${this.escapeHtml(tech)}</span>`
                    ).join('')}
                </div>
                
                <div class="project-actions">
                    ${project.url ? `<a href="${project.url}" target="_blank" class="action-btn" onclick="event.stopPropagation()">🌐 View</a>` : ''}
                    ${project.localPath ? `<a href="file:///${project.localPath}" class="action-btn" onclick="event.stopPropagation()">📁 Open</a>` : ''}
                    <button class="action-btn" onclick="event.stopPropagation(); dashboard.chatAboutProject('${project.id}')">💬 Chat</button>
                </div>
            </div>
        `;
    }

    showProjectModal(project) {
        const category = this.categories[project.category];
        const modal = document.getElementById('projectModal');
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        
        modalTitle.textContent = project.name;
        
        modalBody.innerHTML = `
            <div class="project-detail">
                <div class="detail-section">
                    <h4>Project Information</h4>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <label>Status:</label>
                            <span class="status-indicator status-${project.status}"></span>
                            <span>${this.capitalizeFirst(project.status)}</span>
                        </div>
                        <div class="detail-item">
                            <label>Priority:</label>
                            <span class="priority-badge priority-${project.priority}">${this.capitalizeFirst(project.priority)}</span>
                        </div>
                        <div class="detail-item">
                            <label>Platform:</label>
                            <span>${this.escapeHtml(project.platform)}</span>
                        </div>
                        <div class="detail-item">
                            <label>Category:</label>
                            <span style="color: ${category?.color || '#666'}">${category?.name || 'Unknown'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Last Updated:</label>
                            <span>${project.lastUpdated}</span>
                        </div>
                        ${project.url ? `
                        <div class="detail-item">
                            <label>URL:</label>
                            <a href="${project.url}" target="_blank">${project.url}</a>
                        </div>
                        ` : ''}
                        ${project.localPath ? `
                        <div class="detail-item">
                            <label>Local Path:</label>
                            <code>${project.localPath}</code>
                        </div>
                        ` : ''}
                    </div>
                </div>
                
                <div class="detail-section">
                    <h4>Description</h4>
                    <p>${this.escapeHtml(project.description)}</p>
                </div>
                
                <div class="detail-section">
                    <h4>Technologies</h4>
                    <div class="project-technologies">
                        ${project.technologies.map(tech => 
                            `<span class="tech-tag">${this.escapeHtml(tech)}</span>`
                        ).join('')}
                    </div>
                </div>
                
                ${project.nextSteps && project.nextSteps.length > 0 ? `
                <div class="detail-section">
                    <h4>Next Steps</h4>
                    <ul class="next-steps-list">
                        ${project.nextSteps.map(step => 
                            `<li>${this.escapeHtml(step)}</li>`
                        ).join('')}
                    </ul>
                </div>
                ` : ''}
                
                <div class="detail-actions">
                    <button class="action-btn" onclick="dashboard.chatAboutProject('${project.id}')">
                        💬 Chat about this project
                    </button>
                    ${project.url ? `
                    <a href="${project.url}" target="_blank" class="action-btn">
                        🌐 Open in browser
                    </a>
                    ` : ''}
                    ${project.localPath ? `
                    <a href="file:///${project.localPath}" class="action-btn">
                        📁 Open folder
                    </a>
                    ` : ''}
                </div>
            </div>
        `;
        
        modal.classList.add('active');
    }

    closeModal() {
        document.getElementById('projectModal').classList.remove('active');
    }

    populateFilters() {
        const categoryFilter = document.getElementById('categoryFilter');
        const categories = Object.values(this.categories);
        
        categoryFilter.innerHTML = '<option value="">All Categories</option>' +
            categories.map(cat => 
                `<option value="${cat.name}">${this.escapeHtml(cat.name)}</option>`
            ).join('');
    }

    applyFilters() {
        const categoryFilter = document.getElementById('categoryFilter').value;
        const statusFilter = document.getElementById('statusFilter').value;
        const priorityFilter = document.getElementById('priorityFilter').value;
        
        this.filteredProjects = this.projects.filter(project => {
            const category = this.categories[project.category];
            const categoryMatch = !categoryFilter || category?.name === categoryFilter;
            const statusMatch = !statusFilter || project.status === statusFilter;
            const priorityMatch = !priorityFilter || project.priority === priorityFilter;
            
            return categoryMatch && statusMatch && priorityMatch;
        });
        
        this.renderProjects();
    }

    clearFilters() {
        document.getElementById('categoryFilter').value = '';
        document.getElementById('statusFilter').value = '';
        document.getElementById('priorityFilter').value = '';
        this.filteredProjects = [...this.projects];
        this.renderProjects();
    }

    updateStats() {
        const totalProjects = this.projects.length;
        const activeProjects = this.projects.filter(p => p.status === 'active').length;
        
        document.getElementById('totalProjects').textContent = totalProjects;
        document.getElementById('activeProjects').textContent = activeProjects;
    }

    async refreshData() {
        const refreshBtn = document.getElementById('refreshBtn');
        const icon = refreshBtn.querySelector('.refresh-icon');
        
        icon.style.animation = 'spin 1s linear infinite';
        refreshBtn.disabled = true;
        
        try {
            await this.loadProjects();
            this.renderProjects();
            this.updateStats();
            this.populateFilters();
        } finally {
            icon.style.animation = '';
            refreshBtn.disabled = false;
        }
    }

    // Chat functionality
    async sendMessage() {
        const input = document.getElementById('messageInput');
        const message = input.value.trim();
        
        if (!message) return;
        
        // Add user message to chat
        this.addMessage('user', message);
        input.value = '';
        document.getElementById('sendBtn').disabled = true;
        
        // Add to chat history
        this.chatHistory.push({ role: 'user', content: message });
        
        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    message, 
                    history: this.chatHistory.slice(-10) // Keep last 10 messages for context
                })
            });
            
            const data = await response.json();
            const reply = data.reply || data.error || 'Sorry, I encountered an error.';
            
            this.addMessage('assistant', reply);
            this.chatHistory.push({ role: 'assistant', content: reply });
            
        } catch (error) {
            console.error('Chat error:', error);
            this.addMessage('assistant', 'Sorry, I encountered an error while processing your message.');
        }
    }

    addMessage(sender, content) {
        const messagesContainer = document.getElementById('chatMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const avatar = sender === 'user' ? '👤' : '🤖';
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        messageDiv.innerHTML = `
            <div class="message-avatar">${avatar}</div>
            <div class="message-content">
                <p>${this.escapeHtml(content)}</p>
                <div class="message-time">${time}</div>
            </div>
        `;
        
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    clearChat() {
        const messagesContainer = document.getElementById('chatMessages');
        messagesContainer.innerHTML = `
            <div class="welcome-message">
                <div class="message assistant-message">
                    <div class="message-avatar">🤖</div>
                    <div class="message-content">
                        <p>Chat cleared! How can I help you today?</p>
                    </div>
                </div>
            </div>
        `;
        this.chatHistory = [];
    }

    chatAboutProject(projectId) {
        const project = this.projects.find(p => p.id === projectId);
        if (project) {
            const messageInput = document.getElementById('messageInput');
            messageInput.value = `Tell me more about the ${project.name} project.`;
            messageInput.focus();
            this.closeModal();
        }
    }

    // Voice functionality
    async toggleVoiceRecording() {
        if (this.isRecording) {
            this.stopRecording();
        } else {
            await this.startRecording();
        }
    }

    async startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            this.audioChunks = [];
            
            this.mediaRecorder.ondataavailable = (event) => {
                this.audioChunks.push(event.data);
            };
            
            this.mediaRecorder.onstop = () => {
                this.processRecording();
            };
            
            this.mediaRecorder.start();
            this.isRecording = true;
            
            // Update UI
            document.getElementById('voiceControls').style.display = 'flex';
            document.getElementById('voiceBtn').innerHTML = '<span class="voice-icon">⏹️</span>';
            document.getElementById('voiceBtn').title = 'Stop recording';
            
        } catch (error) {
            console.error('Error starting recording:', error);
            this.showToast('Could not access microphone', 'error');
        }
    }

    stopRecording() {
        if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop();
            this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
        }
        
        this.isRecording = false;
        
        // Update UI
        document.getElementById('voiceControls').style.display = 'none';
        document.getElementById('voiceBtn').innerHTML = '<span class="voice-icon">🎤</span>';
        document.getElementById('voiceBtn').title = 'Voice input';
    }

    async processRecording() {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        await this.uploadAudio(audioBlob);
    }

    async uploadAudio(audioFile) {
        const formData = new FormData();
        formData.append('audio', audioFile, 'recording.webm');
        
        this.showToast('Transcribing audio...', 'info');
        
        try {
            const response = await fetch('/api/transcribe', {
                method: 'POST',
                body: formData
            });
            
            const data = await response.json();
            
            if (response.ok) {
                const transcription = data.transcription;
                this.addMessage('user', `(Voice) ${transcription}`);
                
                // Send transcription to chat
                this.chatHistory.push({ role: 'user', content: transcription });
                
                const chatResponse = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        message: transcription, 
                        history: this.chatHistory.slice(-10)
                    })
                });
                
                const chatData = await chatResponse.json();
                const reply = chatData.reply || chatData.error || 'Sorry, I encountered an error.';
                
                this.addMessage('assistant', reply);
                this.chatHistory.push({ role: 'assistant', content: reply });
                
                this.showToast('Audio transcribed successfully', 'success');
            } else {
                throw new Error(data.error || 'Transcription failed');
            }
            
        } catch (error) {
            console.error('Transcription error:', error);
            this.showToast('Transcription failed: ' + error.message, 'error');
        }
    }

    // Theme functionality
    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme();
        localStorage.setItem('theme', this.currentTheme);
    }

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.currentTheme);
        const themeIcon = document.querySelector('.theme-icon');
        themeIcon.textContent = this.currentTheme === 'light' ? '🌙' : '☀️';
    }

    // Utility functions
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };
        
        toast.innerHTML = `
            <span class="toast-icon">${icons[type] || icons.info}</span>
            <div class="toast-content">
                <div class="toast-message">${this.escapeHtml(message)}</div>
            </div>
            <button class="toast-close">&times;</button>
        `;
        
        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.remove();
        });
        
        container.appendChild(toast);
        
        // Show toast
        setTimeout(() => toast.classList.add('show'), 100);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    renderError() {
        const grid = document.getElementById('projectsGrid');
        grid.innerHTML = `
            <div class="loading-state">
                <p>Failed to load projects. Please check your connection and try again.</p>
                <button class="action-btn" onclick="dashboard.refreshData()">🔄 Retry</button>
            </div>
        `;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
}

// Initialize the dashboard when the page loads
let dashboard;
document.addEventListener('DOMContentLoaded', () => {
    dashboard = new LegalTechDashboard();
});

// Add some additional CSS for the modal and detail views
const additionalStyles = `
    .project-detail {
        display: flex;
        flex-direction: column;
        gap: var(--space-lg);
    }
    
    .detail-section {
        background: var(--bg-secondary);
        border-radius: var(--radius-md);
        padding: var(--space-lg);
        border: 1px solid var(--border-color);
    }
    
    .detail-section h4 {
        margin-bottom: var(--space-md);
        color: var(--text-primary);
        font-weight: 600;
    }
    
    .detail-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: var(--space-md);
    }
    
    .detail-item {
        display: flex;
        align-items: center;
        gap: var(--space-sm);
    }
    
    .detail-item label {
        font-weight: 500;
        color: var(--text-secondary);
        min-width: 100px;
    }
    
    .next-steps-list {
        list-style: none;
        padding: 0;
    }
    
    .next-steps-list li {
        padding: var(--space-sm) 0;
        border-bottom: 1px solid var(--border-color);
        position: relative;
        padding-left: var(--space-lg);
    }
    
    .next-steps-list li:before {
        content: '📋';
        position: absolute;
        left: 0;
    }
    
    .next-steps-list li:last-child {
        border-bottom: none;
    }
    
    .detail-actions {
        display: flex;
        gap: var(--space-sm);
        flex-wrap: wrap;
        margin-top: var(--space-lg);
        padding-top: var(--space-lg);
        border-top: 1px solid var(--border-color);
    }
    
    .toast-success {
        border-left: 4px solid var(--success-color);
    }
    
    .toast-error {
        border-left: 4px solid var(--error-color);
    }
    
    .toast-warning {
        border-left: 4px solid var(--warning-color);
    }
    
    .toast-info {
        border-left: 4px solid var(--info-color);
    }
`;

// Inject additional styles
const styleSheet = document.createElement('style');
styleSheet.textContent = additionalStyles;
document.head.appendChild(styleSheet);
