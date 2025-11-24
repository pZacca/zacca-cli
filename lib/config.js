import { homedir } from 'os';
import { join } from 'path';
import { expandPath, fileExists, readFileContent, writeFileContent, logInfo } from './utils.js';
import chalk from 'chalk';

const CONFIG_FILE = join(homedir(), '.zaccarc');

const DEFAULT_CONFIG = {
  aliasesFile: join(homedir(), '.oh-my-zsh/custom/aliases.zsh'),
  templatesDir: join(homedir(), 'templates'),
  version: '1.0.0'
};

/**
 * Get configuration with defaults
 */
export async function getConfig() {
  try {
    if (await fileExists(CONFIG_FILE)) {
      const content = await readFileContent(CONFIG_FILE);
      const config = JSON.parse(content);
      // Merge with defaults to ensure all keys exist
      return { ...DEFAULT_CONFIG, ...config };
    }
  } catch (error) {
    console.error(chalk.yellow('Warning: Failed to read config file, using defaults'));
  }

  return DEFAULT_CONFIG;
}

/**
 * Set a configuration value
 */
export async function setConfig(key, value) {
  try {
    const config = await getConfig();
    config[key] = value;
    await writeFileContent(CONFIG_FILE, JSON.stringify(config, null, 2));
    console.log(chalk.green('✓'), `Configuration updated: ${key} = ${value}`);
  } catch (error) {
    console.error(chalk.red('❌'), `Failed to update configuration: ${error.message}`);
    process.exit(1);
  }
}

/**
 * Show current configuration
 */
export async function showConfig() {
  const config = await getConfig();

  console.log(chalk.bold('\nZacca CLI Configuration'));
  console.log(chalk.gray('─'.repeat(40)));
  console.log();

  for (const [key, value] of Object.entries(config)) {
    console.log(`  ${chalk.cyan(key.padEnd(15))} ${chalk.gray('→')} ${value}`);
  }

  console.log();
  console.log(chalk.gray(`Config file: ${CONFIG_FILE}`));
  console.log();
}

/**
 * Initialize config file with defaults if it doesn't exist
 */
export async function initConfig() {
  if (!(await fileExists(CONFIG_FILE))) {
    await writeFileContent(CONFIG_FILE, JSON.stringify(DEFAULT_CONFIG, null, 2));
  }
}
