import { describe, it, expect } from 'vitest';
import { createReconciledStore } from '../../src/hooks/reconciledStore';

describe('createReconciledStore', () => {
  it('starts on the value it was given', () => {
    const [store] = createReconciledStore({ value: { n: 1 } });

    expect(store.value.n).toBe(1);
  });

  it('takes a replacement value', () => {
    const [store, update] = createReconciledStore<{ value: { n: number } }>({ value: { n: 1 } });

    update({ value: { n: 2 } });

    expect(store.value.n).toBe(2);
  });

  it('takes an updater, which is handed what is on screen now', () => {
    const [store, update] = createReconciledStore<{ value: { n: number } }>({ value: { n: 1 } });
    const seen: number[] = [];

    update((previous) => {
      seen.push(previous.value.n);
      return { value: { n: previous.value.n + 1 } };
    });

    expect(seen).toEqual([1]);
    expect(store.value.n).toBe(2);
  });

  it('reconciles rather than replacing, so an untouched branch keeps its identity', () => {
    const untouched = { kept: true };
    const [store, update] = createReconciledStore<{ a: { kept: boolean }; b: { n: number } }>({
      a: untouched,
      b: { n: 1 },
    });
    const before = store.a;

    update({ a: { kept: true }, b: { n: 2 } });

    expect(store.a).toBe(before);
    expect(store.b.n).toBe(2);
  });

  describe('a model that holds one object in two places', () => {
    type Row = { id: string; label: { text: string } };
    type Model = { rows: Row[]; printed: { text: string }[] };
    // a presentation that lays the same rows out twice, once for the screen and once for printing, often reuses
    // each row's objects in both places
    const model = (...texts: string[]): Model => {
      const rows = texts.map((text) => ({ id: text, label: { text } }));
      return { rows, printed: rows.map((row) => row.label) };
    };

    it('keeps every row its own text when rows move', () => {
      const [store, update] = createReconciledStore<{ value?: Model }>({});

      update({ value: model('rent', 'fee') });
      update({ value: model('deposit', 'rent', 'fee') });

      expect(store.value?.rows.map((row) => row.label.text)).toEqual(['deposit', 'rent', 'fee']);
      expect(store.value?.printed.map((label) => label.text)).toEqual(['deposit', 'rent', 'fee']);
    });

    it('keeps every row its own text when ids repeat', () => {
      const [store, update] = createReconciledStore<{ value?: Model }>({});
      const repeated = (...texts: string[]): Model => {
        const shaped = model(...texts);
        return {
          ...shaped,
          rows: shaped.rows.map((row) => ({ ...row, id: row.id.startsWith('payout') ? 'payout' : row.id })),
        };
      };

      update({ value: repeated('rent', 'payout to Healy') });
      update({ value: repeated('rent', 'payout to Madison') });
      update({ value: repeated('fee', 'rent', 'payout to Madison') });

      expect(store.value?.rows.map((row) => row.label.text)).toEqual(['fee', 'rent', 'payout to Madison']);
      expect(store.value?.printed.map((label) => label.text)).toEqual(['fee', 'rent', 'payout to Madison']);
    });

    it('leaves the model it was handed as it was', () => {
      const [, update] = createReconciledStore<{ value?: Model }>({});
      const first = model('rent', 'fee');

      update({ value: first });
      update({ value: model('deposit') });

      expect(first.rows.map((row) => row.label.text)).toEqual(['rent', 'fee']);
    });
  });
});
