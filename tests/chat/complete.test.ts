import { describe, expect, it } from 'vitest';
import { COMMANDS } from '../../src/skins/claudecode/commands.ts';
import {
  type Command,
  matchCommands as match,
  matchFiles as matchIn,
  pathAt,
  tokenAt,
} from '../../src/skins/claudecode/complete.ts';
import { Demo } from '../../src/skins/claudecode/demo.ts';

const matchCommands = (q: string, list: readonly Command[] = COMMANDS) => match(q, list);
const matchFiles = (q: string, list: readonly string[] = new Demo().list(true)) => matchIn(q, list);

const names = (q: string, list?: readonly Command[]) =>
  matchCommands(q, list).list.map((c) => c.name);

describe('a path in shell mode', () => {
  it('is a word with a slash in it', () => {
    expect(pathAt('cat ./src/', 10)).toMatchObject({ text: 'src/', from: 4 });
    expect(pathAt('cat src', 7)).toBeNull();
  });
});

describe('the command menu, as the docs say it matches', () => {
  it('lists every command for a bare slash, the first highlighted', () => {
    const m = matchCommands('');
    expect(m.list).toHaveLength(COMMANDS.length);
    expect(m.sure).toBe(true);
  });

  it('highlights when the letters begin a name or an alias', () => {
    expect(names('re')).toEqual(['/rename', '/resume', '/rewind', '/clear']);
    expect(matchCommands('re').sure).toBe(true);
    expect(names('q')).toEqual(['/exit']);
    expect(names('MOD')).toEqual(['/model']);
  });

  it('matches from a word within the name, the separators aside', () => {
    const list: Command[] = [
      { name: '/review-pr', about: '' },
      { name: '/plugin:do_thing', about: '' },
      { name: '/clear', about: '' },
    ];
    expect(names('pr', list)).toEqual(['/review-pr']);
    expect(names('reviewpr', list)).toEqual(['/review-pr']);
    expect(names('do-thing', list)).toEqual(['/plugin:do_thing']);
    expect(names('thing', list)).toEqual(['/plugin:do_thing']);
    // Not from the middle of a word: a slip at most, none highlighted.
    expect(matchCommands('lear', list).sure).toBe(false);
  });

  it('keeps close matches listed for a slip, none highlighted', () => {
    const m = matchCommands('hlep');
    expect(m.sure).toBe(false);
    expect(m.list.map((c) => c.name)).toEqual(['/help']);
    expect(names('modle')).toEqual(['/model']);
    expect(names('rsume')).toContain('/resume');
  });

  it('lists nothing for letters like no command', () => {
    expect(matchCommands('zzz')).toEqual({ list: [], sure: false });
    expect(matchCommands('xyzzy').list).toEqual([]);
  });
});

describe('the file list after @', () => {
  it('lists the demo project, names that begin with the letters first', () => {
    expect(matchFiles('')).toHaveLength(12);
    expect(matchFiles('read')).toEqual(['README.md']);
    expect(matchFiles('test')[0]).toBe('tests/');
    // A file in a folder by its own name, then paths that only hold the letters.
    expect(matchFiles('app')).toEqual(['app.py', 'tests/test_app.py']);
    expect(matchFiles('nothing-here')).toEqual([]);
    expect(matchFiles('static/')).toEqual(['static/index.html', 'static/style.css']);
  });
});

describe('the word at the caret', () => {
  it('finds a command at the start, or mid-prompt', () => {
    expect(tokenAt('/mo', 3)).toEqual({ mark: '/', text: 'mo', from: 0, lead: true });
    expect(tokenAt('  /mo', 5)).toMatchObject({ from: 2, lead: true });
    expect(tokenAt('then /cl', 8)).toEqual({ mark: '/', text: 'cl', from: 5, lead: false });
  });

  it('finds a file anywhere, a path included', () => {
    expect(tokenAt('看看 @tests/te', 12)).toEqual({
      mark: '@',
      text: 'tests/te',
      from: 3,
      lead: false,
    });
  });

  it('finds nothing once a space follows, inside a word, or for a path after a slash', () => {
    expect(tokenAt('/model 3', 8)).toBeNull();
    expect(tokenAt('a/b', 3)).toBeNull();
    expect(tokenAt('mail@host', 9)).toBeNull();
    expect(tokenAt('/usr/bin', 8)).toBeNull();
    // Only up to the caret.
    expect(tokenAt('/model 3', 3)).toMatchObject({ text: 'mo' });
  });
});
