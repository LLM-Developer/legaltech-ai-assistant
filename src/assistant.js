#!/usr/bin/env node

import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';
import chalk from 'chalk';
import figlet from 'figlet';
import inquirer from 'inquirer';
import { exec } from 'child_process';
import { promisify } from 'util';
import OpenAI from 'openai';
import dotenv from 'dotenv';
import mic from 'mic';
import Speaker from 'speaker';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const execAsync = promisify(exec);

dotenv.config();

class LegalTechAssistant {
    constructor() {
        this.projectsPath = path.join(__dirname, 'data', 'projects.json');
        this.workspacePath = 'C:\\Users\\David\\LegalTech-Workspace';
        this.projects = null;
        this.openai = process.env.OPENAI_API_KEY ? new OpenAI({
            apiKey: process.env.OPENAI_API_KEY
        }) : null;
        this.init();
    }

    async init() {
        console.clear();
        this.displayBanner();
        await this.loadProjects();
        await this.ensureWorkspace();
        await this.mainMenu();
    }

    displayBanner() {
        console.log(chalk.cyan(figlet.textSync('LegalTech AI', {
            font: 'Standard',
            horizontalLayout: 'default',
            verticalLayout: 'default'
        })));
        console.log(chalk.yellow('🤖 Your Personal AI Assistant for Legal Tech Projects'));
        console.log(chalk.gray('Helping you organize and manage your legal applications\\n'));
    }

    async loadProjects() {
        try {
            const data = await fs.readFile(this.projectsPath, 'utf8');
            this.projects = JSON.parse(data);
            console.log(chalk.green(`✅ Loaded ${this.projects.projects.length} projects\\n`));
        } catch (error) {
            console.log(chalk.red('❌ Error loading projects:', error.message));
            process.exit(1);
        }
    }

    async ensureWorkspace() {
        try {
            await fs.ensureDir(this.workspacePath);
            console.log(chalk.blue(`📁 Workspace ready at: ${this.workspacePath}\\n`));
        } catch (error) {
            console.log(chalk.red('❌ Error creating workspace:', error.message));
        }
    }

    async mainMenu() {
        const choices = [
            { name: '💬 Chat with AI Assistant', value: 'chat' },
            { name: '🎤 Voice Chat with AI', value: 'voice' },
            { name: '📊 View Project Dashboard', value: 'dashboard' },
            { name: '🔄 Consolidate Projects', value: 'consolidate' },
            { name: '📝 Create New Project', value: 'create' },
            { name: '⚙️ Manage Existing Project', value: 'manage' },
            { name: '📋 Generate Project Report', value: 'report' },
            { name: '🔗 Update Obsidian Notes', value: 'obsidian' },
            { name: '🚀 Quick Deploy', value: 'deploy' },
            { name: '❌ Exit', value: 'exit' }
        ];

        const { action } = await inquirer.prompt([
            {
                type: 'list',
                name: 'action',
                message: 'What would you like to do?',
                choices
            }
        ]);

        await this.handleAction(action);
    }

    async handleAction(action) {
        switch (action) {
            case 'chat':
                await this.startChat();
                break;
            case 'voice':
                await this.startVoiceChat();
                break;
            case 'dashboard':
                await this.showDashboard();
                break;
            case 'consolidate':
                await this.consolidateProjects();
                break;
            case 'create':
                await this.createProject();
                break;
            case 'manage':
                await this.manageProject();
                break;
            case 'report':
                await this.generateReport();
                break;
            case 'obsidian':
                await this.updateObsidian();
                break;
            case 'deploy':
                await this.quickDeploy();
                break;
            case 'exit':
                console.log(chalk.yellow('👋 Goodbye! Keep building amazing legal tech!'));
                process.exit(0);
        }
        
        console.log('\\n');
        await this.mainMenu();
    }

    async startChat() {
        console.log(chalk.cyan.bold('\\n💬 CHAT WITH YOUR AI ASSISTANT'));
        console.log('='.repeat(50));
        
        if (!this.openai) {
            console.log(chalk.red('❌ OpenAI API key not configured!'));
            console.log(chalk.yellow('💡 To enable chat features:'));
            console.log(chalk.gray('   1. Copy .env.example to .env'));
            console.log(chalk.gray('   2. Add your OpenAI API key to the .env file'));
            console.log(chalk.gray('   3. Restart the application\\n'));
            return;
        }
        
        console.log(chalk.yellow('💡 You can now talk directly to your AI assistant!'));
        console.log(chalk.gray('Type "exit" or "back" to return to the main menu.\\n'));

        const chatHistory = [
            {
                role: 'system',
                content: `You are a helpful AI assistant for David's legal tech project management. You have access to information about ${this.projects.projects.length} projects across different categories. You can help with:
                
- Project planning and management
- Code organization and development
- Legal tech best practices
- Project consolidation and deployment
- Obsidian note management
- General assistance with legal technology projects

Available projects: ${this.projects.projects.map(p => p.name).join(', ')}

Be conversational, helpful, and focused on legal tech development. Keep responses concise but informative.`
            }
        ];

        while (true) {
            const { userInput } = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'userInput',
                    message: chalk.green('You:'),
                    prefix: ''
                }
            ]);

            if (userInput.toLowerCase() === 'exit' || userInput.toLowerCase() === 'back') {
                console.log(chalk.blue('🤖 Chat session ended. Returning to main menu...\\n'));
                break;
            }

            if (!userInput.trim()) {
                console.log(chalk.red('Please enter a message or type "exit" to return.\\n'));
                continue;
            }

            chatHistory.push({
                role: 'user',
                content: userInput
            });

            try {
                console.log(chalk.blue('🤖 AI Assistant: ') + chalk.gray('(thinking...)'));
                
                const response = await this.openai.chat.completions.create({
                    model: 'gpt-3.5-turbo',
                    messages: chatHistory,
                    max_tokens: 500,
                    temperature: 0.7
                });

                const aiResponse = response.choices[0].message.content;
                
                // Clear the "thinking..." line and display response
                process.stdout.write('\\r\\x1b[K');
                console.log(chalk.blue('🤖 AI Assistant: ') + aiResponse + '\\n');

                chatHistory.push({
                    role: 'assistant',
                    content: aiResponse
                });

            } catch (error) {
                process.stdout.write('\\r\\x1b[K');
                if (error.code === 'ENOTFOUND' || error.message.includes('API key')) {
                    console.log(chalk.red('❌ OpenAI API Error: Please check your API key in .env file\\n'));
                    console.log(chalk.yellow('💡 Create a .env file with: OPENAI_API_KEY=your_key_here\\n'));
                } else {
                    console.log(chalk.red(`❌ Error: ${error.message}\\n`));
                }
            }
        }
    }

    async startVoiceChat() {
        console.log(chalk.cyan.bold('\n🎤 VOICE CHAT WITH YOUR AI ASSISTANT'));
        console.log('='.repeat(50));

        if (!this.openai) {
            console.log(chalk.red('❌ OpenAI API key not configured!'));
            console.log(chalk.yellow('💡 To enable voice features:'));
            console.log(chalk.gray('   1. Copy .env.example to .env'));
            console.log(chalk.gray('   2. Add your OpenAI API key to the .env file'));
            console.log(chalk.gray('   3. Restart the application\n'));
            return;
        }

        console.log(chalk.yellow('💡 Voice chat is ready! Press SPACE to start recording, SPACE again to stop.'));
        console.log(chalk.gray('Type "exit" or "back" to return to the main menu.\n'));

        const chatHistory = [
            {
                role: 'system',
                content: `You are a helpful AI assistant for David's legal tech project management. You have access to information about ${this.projects.projects.length} projects across different categories. You can help with:

- Project planning and management
- Code organization and development
- Legal tech best practices
- Project consolidation and deployment
- Obsidian note management
- General assistance with legal technology projects

Available projects: ${this.projects.projects.map(p => p.name).join(', ')}

Be conversational, helpful, and focused on legal tech development. Keep responses concise but informative since this is voice chat.`
            }
        ];

        while (true) {
            const { action } = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'action',
                    message: 'Choose an action:',
                    choices: [
                        { name: '🎤 Record voice message', value: 'record' },
                        { name: '💬 Type message instead', value: 'type' },
                        { name: '🔙 Back to main menu', value: 'back' }
                    ]
                }
            ]);

            if (action === 'back') {
                console.log(chalk.blue('🤖 Voice chat session ended. Returning to main menu...\n'));
                break;
            }

            if (action === 'type') {
                const { userInput } = await inquirer.prompt([
                    {
                        type: 'input',
                        name: 'userInput',
                        message: chalk.green('You:'),
                        prefix: ''
                    }
                ]);

                if (!userInput.trim()) {
                    console.log(chalk.red('Please enter a message.\n'));
                    continue;
                }

                await this.processMessage(userInput, chatHistory);
            } else if (action === 'record') {
                const audioPath = await this.recordAudio();
                if (audioPath) {
                    const transcription = await this.transcribeAudio(audioPath);
                    if (transcription) {
                        console.log(chalk.green(`You said: "${transcription}"\n`));
                        await this.processMessage(transcription, chatHistory);
                    }
                    // Clean up audio file
                    try {
                        await fs.unlink(audioPath);
                    } catch (error) {
                        // Ignore cleanup errors
                    }
                }
            }
        }
    }

    async recordAudio() {
        return new Promise((resolve) => {
            console.log(chalk.yellow('🎤 Press ENTER to start recording...'));

            process.stdin.once('data', () => {
                console.log(chalk.green('🔴 Recording... Press ENTER again to stop.'));

                const micInstance = mic({
                    rate: '16000',
                    channels: '1',
                    debug: false,
                    exitOnSilence: 6
                });

                const micInputStream = micInstance.getAudioStream();
                const outputPath = path.join(__dirname, 'temp_audio.wav');
                const outputFileStream = fs.createWriteStream(outputPath);

                micInputStream.pipe(outputFileStream);

                micInstance.start();

                process.stdin.once('data', () => {
                    console.log(chalk.blue('⏹️ Stopping recording...'));
                    micInstance.stop();

                    setTimeout(() => {
                        resolve(outputPath);
                    }, 500);
                });

                micInputStream.on('error', (error) => {
                    console.log(chalk.red('❌ Recording error:', error.message));
                    resolve(null);
                });
            });
        });
    }

    async transcribeAudio(audioPath) {
        try {
            console.log(chalk.blue('🤖 Transcribing audio...'));

            const transcription = await this.openai.audio.transcriptions.create({
                file: fs.createReadStream(audioPath),
                model: "whisper-1",
            });

            return transcription.text;
        } catch (error) {
            console.log(chalk.red('❌ Transcription error:', error.message));
            return null;
        }
    }

    async synthesizeSpeech(text) {
        try {
            console.log(chalk.blue('🔊 Generating speech...'));

            const mp3 = await this.openai.audio.speech.create({
                model: "tts-1",
                voice: "alloy",
                input: text,
            });

            const buffer = Buffer.from(await mp3.arrayBuffer());
            const outputPath = path.join(__dirname, 'temp_speech.mp3');

            await fs.writeFile(outputPath, buffer);

            // Play the audio (this is basic - you might want to use a better audio player)
            console.log(chalk.green('🔊 Playing response...'));

            return outputPath;
        } catch (error) {
            console.log(chalk.red('❌ Speech synthesis error:', error.message));
            return null;
        }
    }

    async processMessage(message, chatHistory) {
        chatHistory.push({
            role: 'user',
            content: message
        });

        try {
            console.log(chalk.blue('🤖 AI Assistant: ') + chalk.gray('(thinking...)'));

            const response = await this.openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: chatHistory,
                max_tokens: 300,
                temperature: 0.7
            });

            const aiResponse = response.choices[0].message.content;

            // Clear the "thinking..." line and display response
            process.stdout.write('\r\x1b[K');
            console.log(chalk.blue('🤖 AI Assistant: ') + aiResponse + '\n');

            chatHistory.push({
                role: 'assistant',
                content: aiResponse
            });

            // Offer to synthesize speech
            const { wantSpeech } = await inquirer.prompt([
                {
                    type: 'confirm',
                    name: 'wantSpeech',
                    message: 'Would you like to hear the response?',
                    default: true
                }
            ]);

            if (wantSpeech) {
                const audioPath = await this.synthesizeSpeech(aiResponse);
                if (audioPath) {
                    // Clean up audio file after a delay
                    setTimeout(async () => {
                        try {
                            await fs.unlink(audioPath);
                        } catch (error) {
                            // Ignore cleanup errors
                        }
                    }, 5000);
                }
            }

        } catch (error) {
            process.stdout.write('\r\x1b[K');
            if (error.code === 'ENOTFOUND' || error.message.includes('API key')) {
                console.log(chalk.red('❌ OpenAI API Error: Please check your API key in .env file\n'));
                console.log(chalk.yellow('💡 Create a .env file with: OPENAI_API_KEY=your_key_here\n'));
            } else {
                console.log(chalk.red(`❌ Error: ${error.message}\n`));
            }
        }
    }

    async showDashboard() {
        console.log(chalk.cyan.bold('\\n📊 PROJECT DASHBOARD'));
        console.log('='.repeat(50));

        // Group by category
        const categories = {};
        this.projects.projects.forEach(project => {
            if (!categories[project.category]) {
                categories[project.category] = [];
            }
            categories[project.category].push(project);
        });

        for (const [categoryId, projectList] of Object.entries(categories)) {
            const categoryInfo = this.projects.categories[categoryId];
            console.log(`\\n${chalk.hex(categoryInfo.color).bold(`📁 ${categoryInfo.name}`)}`);
            console.log(chalk.gray(categoryInfo.description));
            
            projectList.forEach(project => {
                const statusIcon = this.getStatusIcon(project.status);
                const priorityColor = this.getPriorityColor(project.priority);
                
                console.log(`  ${statusIcon} ${chalk.white.bold(project.name)} ${priorityColor(`[${project.priority.toUpperCase()}]`)}`);
                console.log(`    ${chalk.gray(`Platform: ${project.platform} | Updated: ${project.lastUpdated}`)}`);
                console.log(`    ${chalk.gray(project.description)}`);
            });
        }

        console.log('\\n' + '='.repeat(50));
        console.log(chalk.green(`Total Projects: ${this.projects.projects.length}`));
        console.log(chalk.blue(`Active Projects: ${this.projects.projects.filter(p => p.status === 'active').length}`));
        console.log(chalk.yellow(`High Priority: ${this.projects.projects.filter(p => p.priority === 'high').length}`));
    }

    async consolidateProjects() {
        console.log(chalk.cyan.bold('\\n🔄 PROJECT CONSOLIDATION WIZARD'));
        console.log('='.repeat(50));

        const remotePlatforms = this.projects.projects.filter(p => p.platform !== 'Local');
        
        if (remotePlatforms.length === 0) {
            console.log(chalk.yellow('All projects are already local!'));
            return;
        }

        console.log(`Found ${remotePlatforms.length} projects to consolidate:\\n`);
        
        remotePlatforms.forEach(project => {
            console.log(`📦 ${chalk.white.bold(project.name)} (${project.platform})`);
            console.log(`   ${chalk.gray(project.description)}`);
        });

        const { confirmConsolidate } = await inquirer.prompt([
            {
                type: 'confirm',
                name: 'confirmConsolidate',
                message: 'Start consolidation process?',
                default: true
            }
        ]);

        if (confirmConsolidate) {
            for (const project of remotePlatforms) {
                await this.consolidateProject(project);
            }
        }
    }

    async consolidateProject(project) {
        console.log(`\\n🔄 Consolidating ${chalk.white.bold(project.name)}...`);
        
        const projectDir = path.join(this.workspacePath, project.id);
        await fs.ensureDir(projectDir);
        
        // Create local project structure
        const structure = {
            'README.md': this.generateReadme(project),
            'package.json': this.generatePackageJson(project),
            'src/': {},
            'docs/': {},
            '.env.example': this.generateEnvExample(project)
        };

        await this.createProjectStructure(projectDir, structure);
        
        // Update project data
        project.localPath = projectDir;
        project.status = 'consolidating';
        
        console.log(chalk.green(`✅ ${project.name} structure created at ${projectDir}`));
        console.log(chalk.yellow(`📋 Next: Export code from ${project.platform} and paste into src/`));
    }

    async createProjectStructure(baseDir, structure) {
        for (const [item, content] of Object.entries(structure)) {
            const itemPath = path.join(baseDir, item);
            
            if (typeof content === 'object' && content !== null) {
                await fs.ensureDir(itemPath);
                if (Object.keys(content).length > 0) {
                    await this.createProjectStructure(itemPath, content);
                }
            } else {
                await fs.writeFile(itemPath, content);
            }
        }
    }

    generateReadme(project) {
        return `# ${project.name}

**Platform:** ${project.platform}  
**Category:** ${this.projects.categories[project.category].name}  
**Status:** ${project.status}  
**Priority:** ${project.priority}

## Description

${project.description}

## Technologies

${project.technologies.map(tech => `- ${tech}`).join('\\n')}

## Next Steps

${project.nextSteps.map(step => `- [ ] ${step}`).join('\\n')}

## Development

\`\`\`bash
npm install
npm run dev
\`\`\`

## Notes

- Migrated from ${project.platform}
- Last updated: ${project.lastUpdated}
- Managed by LegalTech AI Assistant
`;
    }

    generatePackageJson(project) {
        return JSON.stringify({
            name: project.id,
            version: "1.0.0",
            description: project.description,
            main: "src/index.js",
            scripts: {
                start: "node src/index.js",
                dev: "nodemon src/index.js",
                build: "npm run build"
            },
            dependencies: {},
            devDependencies: {},
            keywords: ["legal", "ai", project.category],
            author: "David Turner",
            license: "MIT"
        }, null, 2);
    }

    generateEnvExample(project) {
        return `# ${project.name} Environment Variables
# Copy to .env and fill in your values

# API Keys
OPENAI_API_KEY=your_openai_key_here
ANTHROPIC_API_KEY=your_anthropic_key_here

# Database
DATABASE_URL=your_database_url_here

# Platform Specific
${project.platform.toUpperCase()}_CONFIG=your_config_here

# Development
NODE_ENV=development
PORT=3000
`;
    }

    async updateObsidian() {
        console.log(chalk.cyan.bold('\\n🔗 UPDATING OBSIDIAN NOTES'));
        console.log('='.repeat(50));

        const obsidianPath = 'C:\\Users\\David\\Documents\\Obsidian Vault';
        
        // Update main projects file
        let content = `# 🚀 LegalTech Projects Dashboard

*Last updated: ${new Date().toISOString().split('T')[0]}*

## 📊 Project Overview

`;

        // Add statistics
        const stats = this.getProjectStats();
        content += `**Total Projects:** ${stats.total}  
**Active Projects:** ${stats.active}  
**Platforms:** ${stats.platforms.join(', ')}  
**Categories:** ${stats.categories.join(', ')}

## 📁 Projects by Category

`;

        // Group by category
        const categories = {};
        this.projects.projects.forEach(project => {
            if (!categories[project.category]) {
                categories[project.category] = [];
            }
            categories[project.category].push(project);
        });

        for (const [categoryId, projectList] of Object.entries(categories)) {
            const categoryInfo = this.projects.categories[categoryId];
            content += `### ${categoryInfo.name}\\n\\n`;
            
            projectList.forEach(project => {
                const statusEmoji = this.getStatusIcon(project.status);
                const priorityBadge = project.priority === 'high' ? '🔥' : project.priority === 'medium' ? '⚡' : '📋';
                
                content += `- ${statusEmoji} **[[Projects/${project.name}]]** ${priorityBadge}\\n`;
                content += `  *${project.description}*\\n`;
                content += `  Platform: ${project.platform} | Priority: ${project.priority}\\n\\n`;
            });
        }

        content += `## 🎯 Action Items

`;

        // Add next steps from all projects
        this.projects.projects.forEach(project => {
            if (project.nextSteps && project.nextSteps.length > 0) {
                content += `### ${project.name}\\n`;
                project.nextSteps.forEach(step => {
                    content += `- [ ] ${step}\\n`;
                });
                content += '\\n';
            }
        });

        try {
            await fs.writeFile(path.join(obsidianPath, 'LegalTech Dashboard.md'), content);
            console.log(chalk.green('✅ Obsidian dashboard updated successfully!'));
            
            // Also update individual project files
            for (const project of this.projects.projects) {
                await this.updateProjectNote(obsidianPath, project);
            }
            
        } catch (error) {
            console.log(chalk.red('❌ Error updating Obsidian:', error.message));
        }
    }

    async updateProjectNote(obsidianPath, project) {
        const projectNote = `# ${project.name}

**Status:** ${this.getStatusIcon(project.status)} ${project.status}  
**Platform:** ${project.platform}  
**Priority:** ${project.priority}  
**Category:** [[${this.projects.categories[project.category].name}]]  
**Last Updated:** ${project.lastUpdated}

## 📋 Description

${project.description}

## 🛠 Technologies

${project.technologies.map(tech => `- ${tech}`).join('\\n')}

## 📂 Project Info

- **ID:** \`${project.id}\`
- **Platform:** ${project.platform}
${project.localPath ? `- **Local Path:** \`${project.localPath}\`` : ''}
${project.url ? `- **URL:** [${project.url}](${project.url})` : ''}

## ✅ Next Steps

${project.nextSteps.map(step => `- [ ] ${step}`).join('\\n')}

## 🔗 Links

- [[LegalTech Dashboard]] - Back to main dashboard
- [[Projects]] - All projects

---

*Managed by LegalTech AI Assistant*
`;

        const projectsDir = path.join(obsidianPath, 'Projects');
        await fs.ensureDir(projectsDir);
        await fs.writeFile(path.join(projectsDir, `${project.name}.md`), projectNote);
    }

    getProjectStats() {
        return {
            total: this.projects.projects.length,
            active: this.projects.projects.filter(p => p.status === 'active').length,
            platforms: [...new Set(this.projects.projects.map(p => p.platform))],
            categories: [...new Set(this.projects.projects.map(p => this.projects.categories[p.category].name))]
        };
    }

    getStatusIcon(status) {
        const icons = {
            active: '🟢',
            completed: '🔵',
            planning: '🟡',
            consolidating: '🔄',
            paused: '🔴'
        };
        return icons[status] || '⚫';
    }

    getPriorityColor(priority) {
        const colors = {
            high: chalk.red.bold,
            medium: chalk.yellow.bold,
            low: chalk.gray
        };
        return colors[priority] || chalk.white;
    }

    // Additional methods for other features...
    async createProject() {
        console.log(chalk.yellow('🚧 Create Project feature coming soon!'));
    }

    async manageProject() {
        console.log(chalk.yellow('🚧 Manage Project feature coming soon!'));
    }

    async generateReport() {
        console.log(chalk.yellow('🚧 Generate Report feature coming soon!'));
    }

    async quickDeploy() {
        console.log(chalk.yellow('🚧 Quick Deploy feature coming soon!'));
    }
}

// Start the assistant
new LegalTechAssistant();