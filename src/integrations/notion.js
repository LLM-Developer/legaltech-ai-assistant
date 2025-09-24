// Notion Integration Service
import { Client } from '@notionhq/client';

class NotionIntegration {
    constructor() {
        this.notion = null;
        this.databaseId = null;
        this.initialized = false;
    }

    async initialize(apiKey, databaseId) {
        try {
            this.notion = new Client({ auth: apiKey });
            this.databaseId = databaseId;
            
            // Test the connection
            await this.notion.databases.retrieve({ database_id: databaseId });
            this.initialized = true;
            
            console.log('✅ Notion integration initialized successfully');
            return true;
        } catch (error) {
            console.error('❌ Notion integration failed:', error.message);
            return false;
        }
    }

    async syncProjects(projects) {
        if (!this.initialized) {
            throw new Error('Notion integration not initialized');
        }

        try {
            const results = [];
            
            for (const project of projects) {
                const notionPage = await this.createOrUpdateProject(project);
                results.push(notionPage);
            }
            
            return results;
        } catch (error) {
            console.error('Error syncing projects to Notion:', error);
            throw error;
        }
    }

    async createOrUpdateProject(project) {
        try {
            // Check if project already exists
            const existingPages = await this.notion.databases.query({
                database_id: this.databaseId,
                filter: {
                    property: 'Project ID',
                    rich_text: {
                        equals: project.id
                    }
                }
            });

            const pageData = this.formatProjectForNotion(project);

            if (existingPages.results.length > 0) {
                // Update existing page
                const pageId = existingPages.results[0].id;
                const updatedPage = await this.notion.pages.update({
                    page_id: pageId,
                    properties: pageData.properties
                });
                
                console.log(`📝 Updated Notion page for ${project.name}`);
                return updatedPage;
            } else {
                // Create new page
                const newPage = await this.notion.pages.create({
                    parent: { database_id: this.databaseId },
                    properties: pageData.properties
                });
                
                console.log(`✨ Created new Notion page for ${project.name}`);
                return newPage;
            }
        } catch (error) {
            console.error(`Error processing project ${project.name}:`, error);
            throw error;
        }
    }

    formatProjectForNotion(project) {
        return {
            properties: {
                'Project Name': {
                    title: [
                        {
                            text: {
                                content: project.name
                            }
                        }
                    ]
                },
                'Project ID': {
                    rich_text: [
                        {
                            text: {
                                content: project.id
                            }
                        }
                    ]
                },
                'Status': {
                    select: {
                        name: this.capitalizeFirst(project.status)
                    }
                },
                'Priority': {
                    select: {
                        name: this.capitalizeFirst(project.priority)
                    }
                },
                'Platform': {
                    rich_text: [
                        {
                            text: {
                                content: project.platform
                            }
                        }
                    ]
                },
                'Description': {
                    rich_text: [
                        {
                            text: {
                                content: project.description
                            }
                        }
                    ]
                },
                'Technologies': {
                    multi_select: project.technologies.map(tech => ({
                        name: tech
                    }))
                },
                'Last Updated': {
                    date: {
                        start: project.lastUpdated
                    }
                },
                'URL': project.url ? {
                    url: project.url
                } : undefined,
                'Local Path': project.localPath ? {
                    rich_text: [
                        {
                            text: {
                                content: project.localPath
                            }
                        }
                    ]
                } : undefined
            }
        };
    }

    async getProjectsFromNotion() {
        if (!this.initialized) {
            throw new Error('Notion integration not initialized');
        }

        try {
            const response = await this.notion.databases.query({
                database_id: this.databaseId
            });

            return response.results.map(page => this.formatNotionPageToProject(page));
        } catch (error) {
            console.error('Error fetching projects from Notion:', error);
            throw error;
        }
    }

    formatNotionPageToProject(page) {
        const properties = page.properties;
        
        return {
            id: this.getPropertyValue(properties['Project ID'], 'rich_text'),
            name: this.getPropertyValue(properties['Project Name'], 'title'),
            status: this.getPropertyValue(properties['Status'], 'select')?.toLowerCase() || 'planning',
            priority: this.getPropertyValue(properties['Priority'], 'select')?.toLowerCase() || 'medium',
            platform: this.getPropertyValue(properties['Platform'], 'rich_text') || 'Unknown',
            description: this.getPropertyValue(properties['Description'], 'rich_text') || '',
            technologies: this.getPropertyValue(properties['Technologies'], 'multi_select') || [],
            url: this.getPropertyValue(properties['URL'], 'url'),
            localPath: this.getPropertyValue(properties['Local Path'], 'rich_text'),
            lastUpdated: this.getPropertyValue(properties['Last Updated'], 'date') || new Date().toISOString().split('T')[0],
            category: 'legal-ai' // Default category, could be made configurable
        };
    }

    getPropertyValue(property, type) {
        if (!property || !property[type]) return null;
        
        switch (type) {
            case 'title':
            case 'rich_text':
                return property[type][0]?.text?.content || '';
            case 'select':
                return property[type]?.name || null;
            case 'multi_select':
                return property[type].map(item => item.name);
            case 'date':
                return property[type]?.start || null;
            case 'url':
                return property[type] || null;
            default:
                return null;
        }
    }

    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    async testConnection() {
        if (!this.initialized) {
            return { success: false, error: 'Not initialized' };
        }

        try {
            await this.notion.databases.retrieve({ database_id: this.databaseId });
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
}

export default NotionIntegration;
