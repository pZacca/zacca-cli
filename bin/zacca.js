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
  .version(packageJson.version);

// New alias command
program
  .command('new')
  .alias('n')
  .description('Create a new alias interactively')
  .action(async () => {
    await newAlias();
  });

// List aliases command
program
  .command('list')
  .alias('l')
  .description('List all custom aliases')
  .action(async () => {
    await listAliases();
  });

// Remove alias command
program
  .command('rm')
  .alias('r')
  .description('Remove an alias interactively')
  .action(async () => {
    await removeAlias();
  });

// Edit alias command
program
  .command('edit')
  .alias('e')
  .description('Edit an alias using fzf interactive menu')
  .action(async () => {
    await editAlias();
  });

// Claude setup command
program
  .command('claude')
  .alias('c')
  .description('Setup Claude Code configuration in current directory')
  .action(async () => {
    await setupClaude();
  });

// Config command
program
  .command('config')
  .description('Show current configuration')
  .action(async () => {
    await showConfig();
  });

// Custom help
program.addHelpText('after', `

${chalk.bold('Examples:')}
  ${chalk.cyan('$ zacca new')}         ${chalk.gray('Create a new alias')}
  ${chalk.cyan('$ zacca n')}           ${chalk.gray('Create a new alias (short)')}
  ${chalk.cyan('$ zacca list')}        ${chalk.gray('List all aliases')}
  ${chalk.cyan('$ zacca l')}           ${chalk.gray('List all aliases (short)')}
  ${chalk.cyan('$ zacca edit')}        ${chalk.gray('Edit an alias')}
  ${chalk.cyan('$ zacca e')}           ${chalk.gray('Edit an alias (short)')}
  ${chalk.cyan('$ zacca claude')}      ${chalk.gray('Setup Claude config')}
  ${chalk.cyan('$ zacca c')}           ${chalk.gray('Setup Claude config (short)')}
  ${chalk.cyan('$ zacca config')}      ${chalk.gray('Show configuration')}

${chalk.bold('More info:')}
  ${chalk.gray('https://github.com/pZacca/zacca-cli')}
`);

program.parse(process.argv);

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.help();
}
