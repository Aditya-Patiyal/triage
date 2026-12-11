import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data with `fn()` whenever `key` changes (e.g. an id or a query string).
 *
 * Returns { data, error, loading, reload, setData }:
 * - `loading` is true while results for the current key are not in yet. Previous
 *   data stays visible meanwhile, so lists dim instead of flashing a spinner.
 * - Responses that arrive after a newer request started are ignored, so quick
 *   filter changes can never show results for an older query.
 * - `reload()` refetches and returns a promise, so callers can `await` it.
 */
export function useAsync(fn, key) {
  const [state, setState] = useState({ key: undefined, data: null, error: null });
  const [reloading, setReloading] = useState(false);
  const fnRef = useRef(fn);
  const requestId = useRef(0);

  // Always call the latest `fn` (it may close over new props) without re-running effects.
  useEffect(() => {
    fnRef.current = fn;
  });

  const run = useCallback((forKey) => {
    const id = ++requestId.current;
    return fnRef.current().then(
      (data) => {
        if (id === requestId.current) setState({ key: forKey, data, error: null });
      },
      (error) => {
        if (id === requestId.current) setState((s) => ({ ...s, key: forKey, error }));
      },
    );
  }, []);

  useEffect(() => {
    run(key);
  }, [key, run]);

  const reload = useCallback(async () => {
    setReloading(true);
    setState((s) => ({ ...s, error: null }));
    try {
      await run(key);
    } finally {
      setReloading(false);
    }
  }, [key, run]);

  const setData = useCallback(
    (updater) =>
      setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })),
    [],
  );

  const isCurrent = state.key === key;
  return {
    data: state.data,
    error: isCurrent ? state.error : null,
    loading: !isCurrent || reloading,
    reload,
    setData,
  };
}
