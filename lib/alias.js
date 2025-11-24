import inquirer from 'inquirer';
import chalk from 'chalk';
import { exec } from 'child_process';
import { promisify } from 'util';
import {
  expandPath,
  fileExists,
  readFileContent,
  writeFileContent,
  spawnFzf,
  checkFzf,
  parseAliasLine,
  formatAliasLine,
  logSuccess,
  logError,
  logWarning
} from './utils.js';
import { getConfig } from './config.js';

const execAsync = promisify(exec);

/**
 * Get the aliases file path from config
 */
async function getAliasesFilePath() {
  const config = await getConfig();
  return expandPath(config.aliasesFile);
}

/**
 * Check if an alias exists in the shell
 */
async function aliasExists(name) {
  try {
    await execAsync(`zsh -i -c "alias ${name}"`, { shell: '/bin/zsh' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Create aliases file with header if it doesn't exist
 */
async function ensureAliasesFile(filepath) {
  if (!(await fileExists(filepath))) {
    const header = `# Custom Aliases - Managed by zacca
# Created on ${new Date().toISOString().split('T')[0]}

`;
    await writeFileContent(filepath, header);
  }
}

/**
 * Read all aliases from file
 */
async function readAliases(filepath) {
  const content = await readFileContent(filepath);
  const lines = content.split('\n');
  const aliases = [];

  for (const line of lines) {
    const parsed = parseAliasLine(line);
    if (parsed) {
      aliases.push(parsed);
    }
  }

  return aliases;
}

/**
 * Create a new alias interactively
 */
export async function newAlias() {
  console.log(chalk.bold('Create a new alias'));
  console.log(chalk.gray('─'.repeat(40)));
  console.log();

  const aliasesFile = await getAliasesFilePath();
  await ensureAliasesFile(aliasesFile);

  // Prompt for alias name
  const { aliasName } = await inquirer.prompt([
    {
      type: 'input',
      name: 'aliasName',
      message: 'Alias name:',
      validate: (input) => {
        if (!input.trim()) {
          return 'Alias name cannot be empty';
        }
        if (input.includes(' ')) {
          return 'Alias name cannot contain spaces';
        }
        if (input.includes('=')) {
          return 'Alias name cannot contain =';
        }
        return true;
      }
    }
  ]);

  // Check if alias already exists
  if (await aliasExists(aliasName)) {
    logWarning(`Alias '${aliasName}' already exists`);
    const { overwrite } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'overwrite',
        message: 'Overwrite?',
        default: false
      }
    ]);

    if (!overwrite) {
      console.log('Cancelled');
      return;
    }

    // Remove old alias first
    await removeAliasInternal(aliasName, true);
  }

  // Prompt for command
  const { command } = await inquirer.prompt([
    {
      type: 'input',
      name: 'command',
      message: 'Command:',
      validate: (input) => {
        if (!input.trim()) {
          return 'Command cannot be empty';
        }
        return true;
      }
    }
  ]);

  // Add the alias to file
  const content = await readFileContent(aliasesFile);
  const newLine = formatAliasLine(aliasName, command);
  await writeFileContent(aliasesFile, content + newLine + '\n');

  logSuccess(`Alias '${aliasName}' added successfully`);
  console.log(chalk.gray('  →'), command);
  console.log();
  console.log(chalk.yellow('Note:'), 'Restart your shell or run', chalk.cyan('source ~/.zshrc'), 'to use the new alias');
}

/**
 * List all custom aliases
 */
export async function listAliases() {
  const aliasesFile = await getAliasesFilePath();

  if (!(await fileExists(aliasesFile))) {
    console.log('No custom aliases found');
    console.log(`Use ${chalk.cyan('zacca --new')} to create your first alias`);
    return;
  }

  const aliases = await readAliases(aliasesFile);

  console.log(chalk.bold('Custom Aliases'));
  console.log(chalk.gray('─'.repeat(40)));
  console.log();

  if (aliases.length === 0) {
    console.log(chalk.gray('  (none)'));
  } else {
    for (const { name, command } of aliases) {
      console.log(`  ${chalk.cyan(name)} ${chalk.gray('→')} ${command}`);
    }
    console.log();
    console.log(chalk.gray(`Total: ${aliases.length} aliases`));
  }
  console.log();
}

/**
 * Remove an alias (internal function with silent mode)
 */
async function removeAliasInternal(aliasName, silent = false) {
  const aliasesFile = await getAliasesFilePath();

  if (!(await fileExists(aliasesFile))) {
    if (!silent) logError('No custom aliases file found');
    return false;
  }

  const content = await readFileContent(aliasesFile);
  const lines = content.split('\n');
  const newLines = [];
  let found = false;

  for (const line of lines) {
    const parsed = parseAliasLine(line);
    if (parsed && parsed.name === aliasName) {
      found = true;
      // Skip this line (remove it)
    } else {
      newLines.push(line);
    }
  }

  if (!found) {
    if (!silent) logError(`Alias '${aliasName}' not found`);
    return false;
  }

  await writeFileContent(aliasesFile, newLines.join('\n'));
  if (!silent) {
    logSuccess(`Alias '${aliasName}' removed successfully`);
    console.log();
    console.log(chalk.yellow('Note:'), 'Restart your shell or run', chalk.cyan('source ~/.zshrc'), 'to apply changes');
  }
  return true;
}

/**
 * Remove an alias interactively
 */
export async function removeAlias() {
  const aliasesFile = await getAliasesFilePath();

  if (!(await fileExists(aliasesFile))) {
    logError('No custom aliases file found');
    return;
  }

  const aliases = await readAliases(aliasesFile);

  if (aliases.length === 0) {
    console.log('No aliases to remove');
    console.log(`Use ${chalk.cyan('zacca --new')} to create your first alias`);
    return;
  }

  // Show list of aliases to remove
  const { aliasName } = await inquirer.prompt([
    {
      type: 'input',
      name: 'aliasName',
      message: 'Alias name to remove:',
      validate: (input) => {
        if (!input.trim()) {
          return 'Alias name cannot be empty';
        }
        return true;
      }
    }
  ]);

  await removeAliasInternal(aliasName, false);
}

/**
 * Edit an alias using fzf interactive menu
 */
export async function editAlias() {
  const aliasesFile = await getAliasesFilePath();

  if (!(await fileExists(aliasesFile))) {
    console.log('Creating aliases file...');
    await ensureAliasesFile(aliasesFile);
  }

  // Check if fzf is installed
  if (!(await checkFzf())) {
    logError('fzf is not installed');
    console.log('Install fzf to use interactive menu');
    return;
  }

  const aliases = await readAliases(aliasesFile);

  if (aliases.length === 0) {
    console.log('No aliases to edit');
    console.log(`Use ${chalk.cyan('zacca --new')} to create your first alias`);
    return;
  }

  // Build list for fzf
  const items = aliases.map(({ name, command }) => `${name} → ${command}`);

  // Show fzf menu
  const selected = await spawnFzf(items, {
    prompt: 'Select alias to edit: ',
    height: '40%',
    reverse: true,
    border: true
  });

  if (!selected) {
    console.log('Cancelled');
    return;
  }

  // Extract alias name from selection
  const aliasName = selected.split(' → ')[0];
  const currentCommand = selected.split(' → ')[1];

  console.log();
  console.log(`Editing alias: ${chalk.cyan(aliasName)}`);
  console.log(`Current command: ${chalk.gray(currentCommand)}`);
  console.log();

  // Prompt for new command
  const { newCommand } = await inquirer.prompt([
    {
      type: 'input',
      name: 'newCommand',
      message: 'New command (or press Enter to cancel):',
      default: currentCommand
    }
  ]);

  if (!newCommand || newCommand === currentCommand) {
    console.log('Cancelled');
    return;
  }

  // Update the alias in the file
  const content = await readFileContent(aliasesFile);
  const lines = content.split('\n');
  const newLines = lines.map(line => {
    const parsed = parseAliasLine(line);
    if (parsed && parsed.name === aliasName) {
      return formatAliasLine(aliasName, newCommand);
    }
    return line;
  });

  await writeFileContent(aliasesFile, newLines.join('\n'));

  logSuccess(`Alias '${aliasName}' updated successfully`);
  console.log(chalk.gray('  →'), newCommand);
  console.log();
  console.log(chalk.yellow('Note:'), 'Restart your shell or run', chalk.cyan('source ~/.zshrc'), 'to apply changes');
}
