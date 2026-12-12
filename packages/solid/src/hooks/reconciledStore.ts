import { createStore, reconcile, type Store } from 'solid-js/store';

export function createReconciledStore<T extends object>(
  initialData: T
): [Store<T>, (data: T | Partial<T> | ((prev: T) => T | Partial<T>)) => void] {
  const [store, setStore] = createStore<T>(ownCopy(initialData));

  const updateStore: (data: T | Partial<T> | ((prev: T) => T | Partial<T>)) => void = (data) => {
    const newData = typeof data === 'function' ? (data as (prev: T) => T)(store) : (data as T);
    setStore(reconcile(ownCopy(newData)));
  };

  return [store, updateStore];
}

/**
 * The data as a tree the store owns: every plain object and array, once per place it appears.
 *
 * `reconcile` keeps what it is handed and later patches it in place. Handed one object in two places (a
 * presentation that lays the same rows out for the screen and for printing, say), patching one place rewrites
 * the other, and a row ends up showing another row's text. Handed the model a presenter shares with other
 * screens, it would rewrite what those screens hold.
 */
function ownCopy<T>(value: T, ancestors: WeakSet<object> = new WeakSet()): T {
  if (value === null || typeof value !== 'object' || !isPlain(value) || ancestors.has(value)) return value;
  ancestors.add(value);
  const copy = Array.isArray(value)
    ? value.map((item: unknown) => ownCopy(item, ancestors))
    : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, ownCopy(item, ancestors)]));
  ancestors.delete(value);
  return copy as T;
}

// what a Solid store wraps and so patches in place; anything else (a Date, a Map, a class instance) it swaps whole
function isPlain(value: object): boolean {
  if (Array.isArray(value)) return true;
  const prototype = Object.getPrototypeOf(value) as object | null;
  return prototype === Object.prototype || prototype === null;
}
