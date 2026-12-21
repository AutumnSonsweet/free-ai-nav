// What the terminal says, in one place, for a translation to come. The commands' own names and
// descriptions are in ./commands.ts, the demo project's files in ./demo.ts.

export const VERSION = '2.1.346';

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export const T = {
  placeholder: 'Try "把 README 里的 Hello World 改成小写"',
  placeholderShort: 'Try "把 Hello World 改成小写"',
  unsaved: '⚠ 浏览器存储不可用，对话不会保存，刷新或关闭页面后将丢失',
  shortcutsHint: '? for shortcuts',
  /** The on-screen keys under the prompt, as a screen reader names them. */
  keyNames: { up: '上一条', down: '下一条', slash: '命令' },
  bashHint: '! for shell mode',
  cycleHint: ' (shift+tab to cycle)',
  again: {
    clear: 'Press Esc again to clear',
    rewind: 'Press Esc again to rewind',
    ctrlC: 'Press Ctrl-C again to exit',
    ctrlD: 'Press Ctrl-D again to exit',
  },
  stashed: 'Stashed · ctrl+s to restore',
  queued: 'Press up to edit queued messages',
  searching: 'search prompts: ',
  noPrompt: 'no matching prompt: ',
  noCommand: (q: string) => `No commands match "/${q}"`,
  /** The panel `?` opens. */
  shortcuts: [
    '! for shell mode',
    '/ for commands',
    '@ for file paths',
    'double tap esc to clear input, or to rewind',
    'esc to interrupt',
    'shift + tab to cycle modes',
    'ctrl + o for the full transcript',
    'ctrl + r to search prompts',
    'ctrl + s to stash prompt',
    'alt + p to switch model',
    '↑ for earlier messages',
    '\\⏎ or shift + ⏎ for newline',
    'ctrl + c twice to exit',
  ],
  modes: {
    default: '⏸ manual mode on',
    acceptEdits: '⏵⏵ accept edits on',
    plan: '⏸ plan mode on',
    auto: '⏵⏵ auto mode on',
  },

  unknown: (name: string) => `Unknown command: ${name}`,
  near: (name: string) => `Did you mean ${name}?`,
  interrupted: 'Interrupted · What should Claude do instead?',
  hidden: (n: number, time: string) =>
    `═══ ${n} earlier steps hidden · ${time} · ctrl+o for history ═══`,
  compacted: 'Conversation compacted (ctrl+o for history)',
  summarized: 'Summarized conversation (ctrl+o for history)',
  expand: (n: number) => `… +${many(n, 'line')} (ctrl+o to expand)`,
  noOutput: '(No output)',
  denied: (tool: string, arg: string) =>
    tool === 'Bash'
      ? `Permission to use Bash with command ${arg} has been denied.`
      : `Permission to use ${tool} has been denied.`,

  keys: {
    cancel: 'to cancel',
    close: 'to close',
    back: 'to go back',
    confirm: 'to confirm',
    select: 'to select',
    tabs: 'to switch tabs',
    save: 'to save',
    find: 'to search',
    adjust: 'to adjust',
    less: 'for less effort',
    more: 'for more',
  },

  model: {
    title: 'Select model',
    about: 'Switch between Claude models. Your pick becomes the default for new sessions.',
    effort: (level: string, usual: boolean) =>
      `${level.charAt(0).toUpperCase()}${level.slice(1)} effort${usual ? ' (default)' : ''}`,
    asDefault: 'to set as default',
    once: 'to use this session only',
    set: (model: string, effort: string, kept: boolean) =>
      `Set model to ${model}${effort && ` with ${effort} effort`}${
        kept ? ' and saved as your default for new sessions' : ' for this session only'
      }`,
    kept: (model: string) => `Kept model as ${model}`,
    missing: (model: string) => `Model '${model}' not found`,
    /** By family, for the models out now; the others carry their mark instead. */
    lines: {
      Fable: 'Most capable for your hardest and longest-running tasks',
      Opus: 'Most capable for complex work',
      Sonnet: 'Best for everyday tasks',
      Haiku: 'Fastest for quick answers',
    } as Readonly<Record<string, string>>,
  },

  effort: {
    title: 'Effort',
    faster: 'Faster',
    smarter: 'Smarter',
    once: 'for this session only',
    lines: {
      low: 'Quick, straightforward implementation with minimal overhead',
      medium: 'Balanced approach with standard implementation and testing',
      high: 'Comprehensive implementation with extensive testing and documentation',
      xhigh: 'Deeper reasoning than high, just below maximum',
      max: 'Maximum capability with deepest reasoning',
    },
    set: (level: string, line: string, kept: boolean) =>
      `Set effort level to ${level}${kept ? '' : ' (this session only)'}: ${line}`,
    auto: (level: string) => `Effort level set to auto (currently ${level})`,
    status: (level: string, auto: boolean) =>
      `Effort level: ${auto ? `auto (currently ${level})` : level}`,
    invalid: (arg: string) =>
      `Invalid argument: ${arg}. Valid options are: low, medium, high, xhigh, max, auto, status`,
    kept: (level: string) => `Kept effort level as ${level}`,
  },

  theme: {
    title: 'Theme',
    ask: 'Choose the text style that looks best with your terminal',
    set: (name: string) => `Theme set to ${name}`,
    dismissed: 'Theme picker dismissed',
    names: {
      auto: 'Auto (match terminal)',
      dark: 'Dark mode',
      light: 'Light mode',
      'dark-daltonized': 'Dark mode (colorblind-friendly)',
      'light-daltonized': 'Light mode (colorblind-friendly)',
      'dark-ansi': 'Dark mode (ANSI colors only)',
      'light-ansi': 'Light mode (ANSI colors only)',
    },
    sample: [
      [' ', 'function greet() {'],
      ['-', '  console.log("Hello, World!");'],
      ['+', '  console.log("Hello, Claude!");'],
      [' ', '}'],
    ],
  },

  settings: {
    title: 'Settings',
    tabs: { status: 'Status', config: 'Config', usage: 'Usage', stats: 'Stats' },
    dismissed: (tab: string) => `${tab} dialog dismissed`,
    about: 'Configure Claude Code preferences',
    search: 'Search settings…',
    none: (q: string) => `No settings match "${q}"`,
    change: 'to change',
    labels: {
      tips: 'Show tips',
      still: 'Reduce motion',
      verbose: 'Verbose output',
      mode: 'Default permission mode',
      gitignore: 'Respect .gitignore in file picker',
      theme: 'Theme',
      model: 'Model',
    },
    modes: { default: 'Manual', acceptEdits: 'Accept edits', plan: 'Plan', auto: 'Auto' },
    set: (key: string, value: string) => `Set ${key} to ${value}`,
    unknown: (key: string) => `Unknown setting: ${key}. Run /config --help to list the keys`,
    invalid: (key: string, value: string, options: string) =>
      `Invalid value for ${key}: ${value}. Valid options are: ${options}`,
    usage: 'Usage: /config key=value',
  },

  status: {
    version: 'Version',
    name: 'Session name',
    noName: '/rename to add a name',
    id: 'Session ID',
    noId: 'none until your first message',
    kind: 'Session kind',
    interactive: 'interactive',
    cwd: 'cwd',
    login: 'Login method',
    account: (plan: string) => `Claude ${plan} account`,
    model: 'Model',
    memory: 'Memory',
    noMemory: 'none (/memory to add one)',
  },

  usage: {
    session: 'Session',
    cost: 'Total cost',
    api: 'Total duration (API)',
    wall: 'Total duration (wall)',
    code: 'Total code changes',
    noCode: '0 lines added, 0 lines removed',
    tokens: 'Output tokens',
    limit: 'Current session',
    week: 'Current week (all models)',
    used: (n: number) => `${n}% used`,
    resets: (when: string) => `Resets ${when}`,
  },

  stats: {
    none: 'No stats available yet. Start using Claude Code!',
    favorite: 'Favorite model',
    sessions: 'Sessions',
    longest: 'Longest session',
    days: 'Active days',
    streak: 'Current streak',
    best: 'Longest streak',
    day: (n: number) => many(n, 'day'),
    less: 'Less',
    more: 'More',
  },

  context: {
    title: 'Context Usage',
    parts: {
      system: 'System prompt',
      tools: 'System tools',
      memory: 'Memory files',
      messages: 'Messages',
      free: 'Free space',
      buffer: 'Autocompact buffer',
    },
    files: 'Memory files · /memory',
    tokens: (n: string) => `${n} tokens`,
  },

  help: {
    tabs: { general: 'general', commands: 'commands' },
    general:
      'Claude understands your codebase, makes edits with your permission, and executes commands — right from your terminal.',
    shortcuts: 'Shortcuts',
    commands: 'Browse default commands:',
    scroll: 'to scroll',
    dismissed: 'Help dialog dismissed',
  },

  resume: {
    title: 'Resume session',
    search: 'Search…',
    none: 'No conversations found to resume',
    noMatch: (q: string) => `No sessions match "${q}"`,
    missing: (q: string) => `Session "${q}" was not found. Run /resume to pick one`,
    several: (q: string) => `More than one session matches "${q}". Run /resume to pick one`,
    messages: (n: number) => many(n, 'message'),
    current: 'current',
    preview: 'to preview',
    rename: 'to rename',
    remove: 'to delete',
    again: 'again to delete',
    sure: 'Press Ctrl+D again to delete this session',
    resume: 'to resume',
    naming: 'Rename session:',
    cancelled: 'Resume cancelled',
  },

  rename: {
    none: 'No conversation to rename',
    empty: 'That name is empty once invisible characters are removed. Usage: /rename <name>',
    done: (name: string) => `Session renamed to: ${name}`,
  },

  compact: {
    none: 'No messages to compact',
    busy: 'Compacting conversation',
    cancelled: 'Compaction canceled.',
  },

  copy: {
    none: 'No assistant message to copy',
    few: (n: number) => `Only ${many(n, 'assistant message')} available to copy`,
    usage: 'Usage: /copy [N] where N is 1 (latest), 2, 3, …',
    done: (chars: number, lines: number) =>
      `Copied to clipboard (${many(chars, 'character')}, ${many(lines, 'line')})`,
    failed: 'Failed to copy to clipboard. Select the text and copy it by hand',
  },

  export: {
    title: 'Export conversation',
    ask: 'Select export method:',
    clipboard: 'Copy to clipboard',
    file: 'Save to file',
    name: 'Enter filename:',
    copied: 'Conversation copied to clipboard',
    saved: (name: string) => `Conversation exported to: ${name}`,
    exists: (name: string) => `${name} already exists. Choose another filename`,
    cancelled: 'Export cancelled',
    none: 'No conversation to export',
  },

  rewind: {
    title: 'Rewind',
    about: 'Restore the conversation to the point before…',
    none: 'Nothing to rewind to yet.',
    ask: 'Confirm you want to restore to the point before you sent this message:',
    restore: 'Restore conversation',
    from: 'Summarize from here',
    upTo: 'Summarize up to here',
    never: 'Never mind',
  },

  memory: {
    title: 'Memory',
    project: ['Project memory', 'Checked in at ./CLAUDE.md'],
    user: ['User memory', 'Saved in ~/.claude/CLAUDE.md'],
    opened: (path: string) => `Opened memory file at ${path}`,
    cancelled: 'Cancelled memory editing',
  },

  editor: {
    title: 'GNU nano 7.2',
    modified: 'Modified',
    write: 'Write Out',
    exit: 'Exit',
    ask: 'Save modified buffer?',
    yes: 'Yes',
    no: 'No',
    cancel: 'Cancel',
    wrote: (lines: number) => `[ Wrote ${many(lines, 'line')} ]`,
  },

  permissions: {
    title: 'Permissions',
    tabs: { allow: 'Allow', deny: 'Deny', dirs: 'Workspace' },
    about: {
      allow: "Claude Code won't ask before using allowed tools.",
      deny: 'Claude Code will always reject requests to use denied tools.',
      dirs: 'Claude Code can read files in the workspace.',
    },
    add: { allow: 'Add a new rule…', deny: 'Add a new rule…', dirs: 'Add directory…' },
    ask: {
      allow: 'Add allow permission rule',
      deny: 'Add deny permission rule',
      dirs: 'Add directory to workspace',
    },
    hint: {
      allow:
        'Permission rules are a tool name, optionally followed by a specifier in parentheses, e.g., WebFetch or Bash(ls:*)',
      deny: 'Permission rules are a tool name, optionally followed by a specifier in parentheses, e.g., WebFetch or Bash(ls:*)',
      dirs: 'Enter the path to the directory:',
    },
    badRule: (rule: string) =>
      `Invalid permission rule "${rule}": tool names must start with a capital letter`,
    hasRule: (rule: string) => `${rule} is already in the list`,
    badDir: (path: string) => `Path ${path} was not found.`,
    notDir: (path: string) => `${path} is not a directory.`,
    hasDir: (path: string) => `${path} is already accessible within an existing working directory.`,
    original: '(Original working directory)',
    remove: {
      allow: 'Delete allowed tool?',
      deny: 'Delete denied tool?',
      dirs: 'Remove directory from workspace?',
    },
    yes: 'Yes',
    no: 'No',
    dismissed: 'Permissions dialog dismissed',
  },

  transcript: {
    showing: 'Showing detailed transcript',
    toggle: 'to toggle',
    all: 'to show all',
    less: 'to show less',
    earlier: (n: number) => `${many(n, 'earlier step')} not shown`,
    empty: 'No messages yet',
  },

  /** Shown under the spinner, one a turn. */
  tips: [
    'Use /theme to change the color theme',
    'Name your conversations with /rename to find them easily in /resume later',
    'Double-tap esc to rewind the conversation to a previous point in time',
    'Send messages to Claude while it works to steer Claude in real-time',
    'Hit shift+tab to cycle between manual, accept edits, plan and auto mode',
    'Use /memory to view and manage Claude memory',
    'Press ctrl+o to see the full transcript',
    'Use /context to see what is taking up the context window',
    'Start with ! to run a shell command and add its output to the conversation',
  ],
};
