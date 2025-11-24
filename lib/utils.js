import { readFile, writeFile, access, constants } from 'fs/promises';
import { spawn } from 'child_process';
import { homedir } from 'os';
import { join } from 'path';
import chalk from 'chalk';

/**
 * Expand ~ to home directory in paths
 */
export function expandPath(filepath) {
  if (filepath.startsWith('~/')) {
    return join(homedir(), filepath.slice(2));
  }
  if (filepath === '~') {
    return homedir();
  }
  return filepath;
}

/**
 * Check if a file exists
 */
export async function fileExists(filepath) {
  try {
    await access(filepath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Read file with error handling
 */
export async function readFileContent(filepath) {
  try {
    const expandedPath = expandPath(filepath);
    return await readFile(expandedPath, 'utf-8');
  } catch (error) {
    throw new Error(`Failed to read file ${filepath}: ${error.message}`);
  }
}

/**
 * Write file with error handling
 */
export async function writeFileContent(filepath, content) {
  try {
    const expandedPath = expandPath(filepath);
    await writeFile(expandedPath, content, 'utf-8');
  } catch (error) {
    throw new Error(`Failed to write file ${filepath}: ${error.message}`);
  }
}

/**
 * Spawn fzf with options and return selected value(s)
 */
export function spawnFzf(items, options = {}) {
  return new Promise((resolve, reject) => {
    const args = [];

    if (options.prompt) args.push('--prompt', options.prompt);
    if (options.multi) args.push('--multi');
    if (options.height) args.push('--height', options.height);
    if (options.reverse) args.push('--reverse');
    if (options.border) args.push('--border');
    if (options.header) args.push('--header', options.header);

    const fzf = spawn('fzf', args, {
      stdio: ['pipe', 'pipe', 'inherit']
    });

    let output = '';

    fzf.stdout.on('data', (data) => {
      output += data.toString();
    });

    fzf.on('close', (code) => {
      if (code === 0) {
        const selected = output.trim();
        resolve(selected || null);
      } else if (code === 130) {
        // User cancelled with Ctrl+C
        resolve(null);
      } else {
        reject(new Error(`fzf exited with code ${code}`));
      }
    });

    fzf.on('error', (error) => {
      reject(new Error(`Failed to spawn fzf: ${error.message}`));
    });

    // Write items to fzf stdin
    fzf.stdin.write(items.join('\n'));
    fzf.stdin.end();
  });
}

/**
 * Check if fzf is installed
 */
export function checkFzf() {
  return new Promise((resolve) => {
    const which = spawn('which', ['fzf']);
    which.on('close', (code) => {
      resolve(code === 0);
    });
  });
}

/**
 * Parse alias line from zsh aliases file
 * Returns { name, command } or null if not a valid alias line
 */
export function parseAliasLine(line) {
  // Skip comments and empty lines
  if (line.trim().startsWith('#') || line.trim() === '') {
    return null;
  }

  // Match alias pattern: alias name='command' or alias name="command" or alias name=command
  const match = line.match(/^alias\s+([^=]+)=(.+)$/);
  if (!match) {
    return null;
  }

  const name = match[1].trim();
  let command = match[2].trim();

  // Remove surrounding quotes
  if ((command.startsWith("'") && command.endsWith("'")) ||
      (command.startsWith('"') && command.endsWith('"'))) {
    command = command.slice(1, -1);
  }

  return { name, command };
}

/**
 * Format alias line for writing to file
 */
export function formatAliasLine(name, command) {
  return `alias ${name}='${command}'`;
}

/**
 * Log success message
 */
export function logSuccess(message) {
  console.log(chalk.green('✓'), message);
}

/**
 * Log error message
 */
export function logError(message) {
  console.log(chalk.red('❌'), message);
}

/**
 * Log warning message
 */
export function logWarning(message) {
  console.log(chalk.yellow('⚠️ '), message);
}

/**
 * Log info message
 */
export function logInfo(message) {
  console.log(chalk.cyan('→'), message);
}
