import fs from 'fs';
import chalk from 'chalk';

const projects = JSON.parse(fs.readFileSync('src/data/projects.json', 'utf8'));

console.log(chalk.cyan.bold('\n📊 LEGALTECH PROJECT DASHBOARD'));
console.log('='.repeat(50));

// Group by category
const categories = {};
projects.projects.forEach(project => {
    if (!categories[project.category]) {
        categories[project.category] = [];
    }
    categories[project.category].push(project);
});

for (const [categoryId, projectList] of Object.entries(categories)) {
    const categoryInfo = projects.categories[categoryId];
    console.log('\n' + chalk.hex(categoryInfo.color).bold(`📁 ${categoryInfo.name}`));
    console.log(chalk.gray(categoryInfo.description));
    
    projectList.forEach(project => {
        const statusIcon = project.status === 'active' ? '🟢' : 
                          project.status === 'completed' ? '🔵' : 
                          project.status === 'consolidating' ? '🔄' : '🟡';
        
        const priorityColor = project.priority === 'high' ? chalk.red.bold : 
                             project.priority === 'medium' ? chalk.yellow.bold : chalk.gray;
        
        console.log(`  ${statusIcon} ${chalk.white.bold(project.name)} ${priorityColor(`[${project.priority.toUpperCase()}]`)}`);
        console.log(`    ${chalk.gray(`Platform: ${project.platform} | Updated: ${project.lastUpdated}`)}`);
        console.log(`    ${chalk.gray(project.description)}`);
        
        if (project.nextSteps && project.nextSteps.length > 0) {
            console.log(`    ${chalk.yellow('Next: ' + project.nextSteps[0])}`);
        }
    });
}

console.log('\n' + '='.repeat(50));
console.log(chalk.green(`Total Projects: ${projects.projects.length}`));
console.log(chalk.blue(`Active Projects: ${projects.projects.filter(p => p.status === 'active').length}`));
console.log(chalk.yellow(`High Priority: ${projects.projects.filter(p => p.priority === 'high').length}`));

console.log(chalk.cyan.bold('\n🎯 CONSOLIDATION PLAN'));
console.log('='.repeat(30));

const remotePlatforms = projects.projects.filter(p => p.platform !== 'Local');
console.log(`${remotePlatforms.length} projects need consolidation:`);

remotePlatforms.forEach(project => {
    console.log(`📦 ${chalk.white.bold(project.name)} (${project.platform})`);
    console.log(`   Priority: ${project.priority} | Status: ${project.status}`);
});

console.log('\n' + chalk.cyan('Ready to consolidate? Run: npm start'));