#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Import command handlers
import { newAlias, listAliases, removeAlias, editAlias } from '../lib/alias.js';
import { setupClaude } from '../lib/claude.js';
import { showConfig } from '../lib/config.js';

// Get package version
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const packageJson = JSON.parse(readFileSync(join(__dirname, '../package.json'), 'utf-8'));

const program = new Command();

program
  .name('zacca')
  .description('Personal CLI for alias management and Claude Code project setup')
  .version(packageJson.version, '-v, --version', 'Show version number');

// New alias command
program
  .option('-n, --new', 'Create a new alias interactively')
  .action((options) => {
    if (options.new) {
      newAlias();
    }
  });

// List aliases command
program
  .option('-l, --list', 'List all custom aliases')
  .action((options) => {
    if (options.list) {
      listAliases();
    }
  });

// Remove alias command
program
  .option('-r, --rm', 'Remove an alias interactively')
  .action((options) => {
    if (options.rm) {
      removeAlias();
    }
  });

// Edit alias command
program
  .option('-e, --edit', 'Edit an alias using fzf interactive menu')
  .action((options) => {
    if (options.edit) {
      editAlias();
    }
  });

// Claude setup command
program
  .option('-c, --claude', 'Setup Claude Code configuration in current directory')
  .action((options) => {
    if (options.claude) {
      setupClaude();
    }
  });

// Config command
program
  .command('config')
  .description('Show current configuration')
  .action(() => {
    showConfig();
  });

// Custom help
program.addHelpText('after', `

${chalk.bold('Examples:')}
  ${chalk.cyan('$ zacca --new')}        ${chalk.gray('Create a new alias')}
  ${chalk.cyan('$ zacca -n')}           ${chalk.gray('Create a new alias (short)')}
  ${chalk.cyan('$ zacca --list')}       ${chalk.gray('List all aliases')}
  ${chalk.cyan('$ zacca --edit')}       ${chalk.gray('Edit an alias')}
  ${chalk.cyan('$ zacca --claude')}     ${chalk.gray('Setup Claude config')}
  ${chalk.cyan('$ zacca config')}       ${chalk.gray('Show configuration')}

${chalk.bold('More info:')}
  ${chalk.gray('https://github.com/zacca/zacca-cli')}
`);

program.parse(process.argv);

// Show help if no arguments provided
if (!process.argv.slice(2).length) {
  program.help();
}
