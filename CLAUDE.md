# Claude Code Context for AI Personal Assistant

## Project Overview
- **Project Name**: LegalTech AI Assistant
- **Purpose**: Personal AI assistant for managing legal tech projects
- **Owner**: David Turner
- **Location**: C:\Users\David\ai-personal-assistant

## Project Structure
- Main application: `src/assistant.js` - Node.js CLI application with menu-driven interface
- Dependencies: OpenAI, Inquirer, Chalk, Figlet, fs-extra
- Data: Project information stored in `src/data/projects.json`
- Workspace: `C:\Users\David\LegalTech-Workspace`
- Obsidian Integration: `C:\Users\David\Documents\Obsidian Vault`

## Features Implemented
- ✅ Menu-driven interface for project management
- ✅ Project dashboard and consolidation
- ✅ Obsidian note generation
- ✅ **Chat interface with OpenAI GPT-3.5-turbo** (newly added)
- ✅ Environment configuration with .env file

## User Profile & Context
- **Name**: David Turner
- **Background**: 55-year-old retired litigation attorney
- **Legal Experience**: 25+ years practicing labor and employment law
- **Bar Status**: Licensed attorney, California State Bar (#192541)
- **Military Service**: U.S. Marine Corps (Sergeant), Navy JAG Corps (trial counsel)
- **Career Path**: U.S. Attorney's office (Seattle prosecutor) → Big Law (San Francisco) → Own law firm
- **Technical Level**: Beginner programmer (started coding 2017)
- **Programming Journey**: Blockchain development → Python → AI/LLM/RAG development
- **Mission**: Develop legal apps to help consumers and employees understand workplace rights
- **Primary Project**: Labor Chat AI - helping employees understand workplace rights
- **Philosophy**: Believes AI can ethically change lives

## Development Context  
- **Primary Use Case**: Managing 6 legal tech projects across different platforms
- **Development Environment**: Windows (MSYS_NT), Node.js, VS Code
- **AI Integration**: OpenAI API for conversational assistance
- **Note-taking**: Obsidian integration for project documentation
- **Communication Style**: Prefer clear, beginner-friendly explanations with legal context when relevant

## Recent Changes
- Added conversational AI chat feature to existing menu system
- Integrated OpenAI API with proper error handling
- Created .env configuration for API keys
- Enhanced user experience with natural language interaction

## Commands & Scripts
- `npm start` - Start the assistant application
- `npm run dev` - Development mode with nodemon
- Chat feature accessible through main menu option

## Security Notes
- API keys stored in .env file (not committed to version control)
- Proper error handling for missing API configurations

## Next Steps / Future Enhancements
- Consider adding more AI providers (Anthropic Claude)
- Enhance project management features
- Add deployment automation
- Expand Obsidian integration

---
*Last updated: 2025-09-10*
*Created during Claude Code session for conversational AI assistant setup*