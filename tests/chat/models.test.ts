import { describe, expect, it } from 'vitest';
import { ENTRY_IDS } from '../../src/data/ids.ts';
import {
  findModel,
  homeRows,
  type Lineups,
  MODELS,
  type Model,
  modelFor,
  saidOf,
  startModel,
} from '../../src/data/models.ts';
import { PERSONAS } from '../../src/personas/registry.ts';

const labels = (ms: readonly Model[]) => ms.map((m) => m.label);

describe('model names', () => {
  it('come from one list: a chat starts with one the list has', () => {
    for (const id of ENTRY_IDS) {
      expect(MODELS[id].list).toContain(startModel(id));
      expect(saidOf(startModel(id))).toBe(PERSONAS[id].model);
      const all = MODELS[id].list.flatMap((m) => [m.label, ...(m.was ?? [])]);
      expect(new Set(all).size, `${id}: a label used twice`).toBe(all.length);
    }
  });

  it('are those of each maker’s highest plan, written as each picker writes them', () => {
    expect(labels(MODELS.chatgpt.list)).toEqual([
      'GPT-6.3 Astra',
      'GPT-6.2 Sol',
      'GPT-6.1 Terra',
      'gpt-saffron',
    ]);
    expect(startModel('chatgpt').label).toBe('GPT-6.2 Sol');
    // claude.ai and Claude Code show “Opus 5.5”; the home page says whose it is.
    expect(MODELS.claude.list[1]).toEqual({ name: 'Claude Opus 5.5', label: 'Opus 5.5' });
    expect(labels(MODELS.claude.list)).toEqual([
      'Fable 5.2',
      'Opus 5.5',
      'Sonnet 5.5',
      'Haiku 5.5',
      'Opus 5.6',
      'Fable 5.5',
      'Model 7',
      'Mythos 5.2',
    ]);
    expect(MODELS.claudecode.list).toEqual(MODELS.claude.list);
    expect(startModel('claude').label).toBe('Opus 5.5');
    expect(labels(MODELS.gemini.list)).toEqual([
      '4 Hydrogen',
      '4 Neon',
      '4 Carbon',
      '4 Krypton',
      '4 Cobalt',
      '4 Gluon',
    ]);
    expect(startModel('gemini').label).toBe('4 Neon');
    expect(saidOf(startModel('gemini'))).toBe('Gemini 4 Neon');
    expect(labels(MODELS.deepseek.list)).toEqual(['DeepSeek V4.1 Flash', 'DeepSeek V4.1 Pro']);
  });

  it('mark the ones not out yet', () => {
    const marked = Object.fromEntries(
      ENTRY_IDS.map((id) => [id, MODELS[id].list.filter((m) => m.badge).map((m) => m.label)]),
    );
    expect(marked).toEqual({
      chatgpt: ['gpt-saffron'],
      claude: ['Opus 5.6', 'Fable 5.5', 'Model 7', 'Mythos 5.2'],
      gemini: ['4 Krypton', '4 Cobalt', '4 Gluon'],
      deepseek: ['DeepSeek V4.1 Pro'],
      claudecode: ['Opus 5.6', 'Fable 5.5', 'Model 7', 'Mythos 5.2'],
    });
    expect(findModel('claude', 'Model 7')?.badge).toBe('内部');
    expect(findModel('gemini', '4 Krypton')?.badge).toBe('预览');
  });

  it('find a model from a home-page link, by its name, label or an old label', () => {
    expect(findModel('claude', 'Claude Sonnet 5.5')?.label).toBe('Sonnet 5.5');
    expect(findModel('gemini', '4 hydrogen')?.label).toBe('4 Hydrogen');
    expect(findModel('gemini', 'Hydrogen')?.label).toBe('4 Hydrogen');
    expect(findModel('deepseek', 'DeepSeek V4.1-Flash')?.label).toBe('DeepSeek V4.1 Flash');
    expect(findModel('chatgpt', 'GPT-9')).toBeNull();
    expect(findModel('chatgpt', null)).toBeNull();
  });

  it('are listed on the home page, one row per maker', () => {
    expect(homeRows().map((r) => r.id)).toEqual(['chatgpt', 'claude', 'gemini', 'deepseek']);
  });

  describe('change in one place', () => {
    /** The lineups with Claude's list changed, as an update would change it. */
    const withClaude = (list: Model[]): Lineups => ({
      ...MODELS,
      claude: { ...MODELS.claude, list },
      claudecode: { ...MODELS.claudecode, list },
    });
    const base = [...MODELS.claude.list];

    it('an added model is on the home page and in both pickers', () => {
      const added = withClaude([...base, { name: 'Claude Opus 6', label: 'Opus 6' }]);
      expect(labels(added.claude.list)).toContain('Opus 6');
      expect(labels(added.claudecode.list)).toContain('Opus 6');
      const row = homeRows(added).find((r) => r.id === 'claude');
      expect(row?.models.map((m) => m.name)).toContain('Claude Opus 6');
      expect(findModel('claude', 'Claude Opus 6', added)?.label).toBe('Opus 6');
    });

    it('a replaced model takes over chats saved with the old one', () => {
      const opus = { name: 'Claude Opus 5.7', label: 'Opus 5.7', was: ['Opus 5.5'] };
      const replaced = withClaude(base.map((m) => (m.label === 'Opus 5.5' ? opus : m)));
      expect(modelFor('claude', 'Opus 5.5', replaced).label).toBe('Opus 5.7');
      expect(labels(replaced.claude.list)).not.toContain('Opus 5.5');
    });

    it('a removed model leaves chats saved with it on the starting model', () => {
      const removed = withClaude(base.filter((m) => m.label !== 'Haiku 5.5'));
      expect(findModel('claude', 'Haiku 5.5', removed)).toBeNull();
      expect(modelFor('claude', 'Haiku 5.5', removed).label).toBe('Opus 5.5');
      expect(homeRows(removed).find((r) => r.id === 'claude')?.models).toHaveLength(
        base.length - 1,
      );
      // Models gone from the real lists already.
      for (const gone of ['GPT-6 Luna', 'GPT-6 Sol', 'GPT-6.1 Sol', 'GPT-6 Pro'])
        expect(modelFor('chatgpt', gone).label).toBe('GPT-6.2 Sol');
      expect(modelFor('gemini', 'Auto').label).toBe('4 Neon');
      expect(modelFor('deepseek', 'DeepSeek V4-Pro').label).toBe('DeepSeek V4.1 Flash');
    });
  });
});
