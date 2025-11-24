import inquirer from 'inquirer';
import chalk from 'chalk';
import { readdir, mkdir, cp } from 'fs/promises';
import { basename } from 'path';
import {
  expandPath,
  fileExists,
  readFileContent,
  writeFileContent,
  spawnFzf,
  checkFzf,
  logSuccess,
  logError,
  logWarning,
  formatAliasLine
} from './utils.js';
import { getConfig } from './config.js';

/**
 * Setup Claude Code configuration in current directory
 */
export async function setupClaude() {
  console.log(chalk.bold('Claude Code Project Setup'));
  console.log(chalk.gray('═'.repeat(40)));
  console.log();

  const config = await getConfig();
  const templatesDir = expandPath(config.templatesDir);
  const currentDir = basename(process.cwd());
  const currentPath = process.cwd();

  // Check if templates directory exists
  if (!(await fileExists(templatesDir))) {
    logError(`Templates directory not found at ${templatesDir}`);
    console.log('Please create the templates directory first');
    return;
  }

  // Check if fzf is available
  if (!(await checkFzf())) {
    logError('fzf is not installed');
    console.log('fzf is required for interactive skill selection');
    return;
  }

  console.log('Setting up Claude Code configuration in:');
  console.log(chalk.gray('  ' + currentPath));
  console.log();

  // 1. Handle .mcp.json
  const mcpTemplatePath = `${templatesDir}/.mcp.json`;
  const mcpDestPath = './.mcp.json';

  if (await fileExists(mcpDestPath)) {
    logWarning('.mcp.json already exists in this directory');
    const { overwrite } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'overwrite',
        message: 'Overwrite?',
        default: false
      }
    ]);

    if (overwrite && (await fileExists(mcpTemplatePath))) {
      const content = await readFileContent(mcpTemplatePath);
      await writeFileContent(mcpDestPath, content);
      logSuccess('.mcp.json copied from templates');
    } else if (!overwrite) {
      console.log('Skipping .mcp.json copy');
    } else {
      logWarning('Template .mcp.json not found, skipping');
    }
  } else {
    if (await fileExists(mcpTemplatePath)) {
      const content = await readFileContent(mcpTemplatePath);
      await writeFileContent(mcpDestPath, content);
      logSuccess('.mcp.json copied from templates');
    } else {
      logWarning('Template .mcp.json not found, skipping');
    }
  }

  console.log();

  // 2. Handle .claude/skills/ selection
  const skillsTemplateDir = `${templatesDir}/.claude/skills`;

  if (!(await fileExists(skillsTemplateDir))) {
    logWarning('No skills directory found in templates, skipping skill selection');
  } else {
    try {
      // Get list of skill folders
      const entries = await readdir(skillsTemplateDir, { withFileTypes: true });
      const skillFolders = entries
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name);

      if (skillFolders.length === 0) {
        console.log('No skill folders found in templates');
      } else {
        console.log('Select skills to copy (use TAB to select multiple, ENTER to confirm):');
        console.log();

        // Show fzf multi-select menu
        const selected = await spawnFzf(skillFolders, {
          multi: true,
          prompt: 'Select skills: ',
          height: '40%',
          reverse: true,
          border: true,
          header: 'TAB: select/deselect | ENTER: confirm'
        });

        if (selected) {
          // Create .claude/skills directory
          await mkdir('./.claude/skills', { recursive: true });

          // Copy selected skills
          const selectedSkills = selected.split('\n').filter(s => s.trim());
          let count = 0;

          for (const skill of selectedSkills) {
            const srcPath = `${skillsTemplateDir}/${skill}`;
            const destPath = `./.claude/skills/${skill}`;

            try {
              await cp(srcPath, destPath, { recursive: true });
              console.log(chalk.green('  ✓'), `Copied skill: ${skill}`);
              count++;
            } catch (error) {
              logWarning(`Failed to copy skill ${skill}: ${error.message}`);
            }
          }

          console.log();
          logSuccess(`Copied ${count} skill(s) to .claude/skills/`);
        } else {
          console.log('No skills selected');
        }
      }
    } catch (error) {
      logWarning(`Failed to read skills directory: ${error.message}`);
    }
  }

  console.log();

  // 3. Create alias
  console.log(chalk.gray('─'.repeat(40)));
  console.log('Create navigation alias?');

  const { createAlias } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'createAlias',
      message: 'Would you like to create a navigation alias?',
      default: true
    }
  ]);

  if (createAlias) {
    const { aliasName } = await inquirer.prompt([
      {
        type: 'input',
        name: 'aliasName',
        message: 'Alias name:',
        default: currentDir,
        validate: (input) => {
          if (!input.trim()) {
            return 'Alias name cannot be empty';
          }
          if (input === 'skip' || input === 'no') {
            return true; // Allow skip
          }
          if (input.includes(' ')) {
            return 'Alias name cannot contain spaces';
          }
          return true;
        }
      }
    ]);

    if (aliasName !== 'skip' && aliasName !== 'no') {
      try {
        const aliasesFile = expandPath(config.aliasesFile);

        if (await fileExists(aliasesFile)) {
          // Check if alias already exists in file
          const content = await readFileContent(aliasesFile);
          const aliasPattern = new RegExp(`^alias ${aliasName}=`, 'm');

          if (aliasPattern.test(content)) {
            logWarning(`Alias '${aliasName}' already exists, skipping`);
          } else {
            // Add the alias
            const newLine = formatAliasLine(aliasName, `cd ${currentPath}`);
            await writeFileContent(aliasesFile, content + newLine + '\n');
            logSuccess(`Alias '${aliasName}' created → cd ${currentPath}`);
          }
        } else {
          logWarning('Alias manager not found, skipping alias creation');
        }
      } catch (error) {
        logWarning(`Failed to create alias: ${error.message}`);
      }
    }
  } else {
    console.log('Skipping alias creation');
  }

  console.log();
  console.log(chalk.gray('═'.repeat(40)));
  logSuccess('Project setup complete!');
  console.log();
  console.log(chalk.bold('Next steps:'));
  console.log('  - Edit .mcp.json to configure your MCP servers');
  console.log('  - Add skills to .claude/skills/ as needed');
  if (createAlias) {
    console.log(chalk.gray('  - Restart your shell or run'), chalk.cyan('source ~/.zshrc'), chalk.gray('to use the new alias'));
  }
  console.log();
}
