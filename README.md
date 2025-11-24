# Zacca CLI

Personal CLI for alias management and Claude Code project setup.

## Features

- **Alias Management**: Create, list, edit, and remove shell aliases interactively
- **Claude Code Setup**: Initialize Claude Code projects with templates
- **Configuration**: Manage settings via `~/.zaccarc`
- **Interactive Menus**: Uses fzf for smooth interactive experiences

## Installation

```bash
# Install globally
npm link

# Or install from npm (if published)
npm install -g zacca-cli
```

## Usage

### Alias Management

```bash
# Create a new alias
zacca new
zacca n          # Short version

# List all aliases
zacca list
zacca l          # Short version

# Edit an alias (interactive fzf menu)
zacca edit
zacca e          # Short version

# Remove an alias
zacca rm
zacca r          # Short version
```

### Claude Code Project Setup

```bash
# Setup Claude Code configuration in current directory
zacca claude
zacca c          # Short version
```

This command will:
- Copy `.mcp.json` from your templates directory
- Let you select skills to copy from templates
- Optionally create a navigation alias for the project

### Configuration

```bash
# Show current configuration
zacca config
```

## Configuration File

Configuration is stored in `~/.zaccarc`:

```json
{
  "aliasesFile": "/home/user/.oh-my-zsh/custom/aliases.zsh",
  "templatesDir": "/home/user/templates",
  "version": "1.0.0"
}
```

## Templates Structure

Create a templates directory at `~/templates/`:

```
~/templates/
├── .mcp.json              # MCP servers base configuration
└── .claude/
    └── skills/            # Skill folders to copy
        ├── skill-1/
        └── skill-2/
```

## Requirements

- Node.js >= 16
- fzf (for interactive menus)
- zsh (for alias management)

## Commands

| Command | Short | Description |
|---------|-------|-------------|
| `new` | `n` | Create a new alias interactively |
| `list` | `l` | List all custom aliases |
| `rm` | `r` | Remove an alias |
| `edit` | `e` | Edit an alias using fzf |
| `claude` | `c` | Setup Claude Code config |
| `config` | - | Show configuration |

## Development

```bash
# Clone the repository
git clone <repo-url>
cd zacca-cli

# Install dependencies
npm install

# Link for local development
npm link

# Test commands
zacca list
```

## License

MIT
