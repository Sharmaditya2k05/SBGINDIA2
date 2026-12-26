import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type Compare = {
  list: string[];
  has: (slug: string) => boolean;
  full: boolean;
  toggle: (slug: string) => void;
  replace: (index: number, slug: string) => void;
  remove: (slug: string) => void;
  clear: () => void;
};
const Ctx = createContext<Compare | null>(null);
const KEY = 'sbg-compare';
const MAX = 3;

export function CompareProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<string[]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || '[]');
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      /* storage unavailable */
    }
  }, [list]);
  const value = useMemo<Compare>(
    () => ({
      list,
      has: (s) => list.includes(s),
      full: list.length >= MAX,
      toggle: (s) => setList((l) => (l.includes(s) ? l.filter((x) => x !== s) : l.length >= MAX ? l : [...l, s])),
      replace: (i, s) => setList((l) => {
        const next = [...l];
        next[i] = s;
        return next.filter((x, idx) => x && next.indexOf(x) === idx).slice(0, MAX);
      }),
      remove: (s) => setList((l) => l.filter((x) => x !== s)),
      clear: () => setList([]),
    }),
    [list],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useCompare() {
  const c = useContext(Ctx);
  if (!c) throw new Error('CompareProvider missing');
  return c;
}

export function useTheme(): [string, () => void] {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('sbg-theme') || 'light';
    } catch {
      return 'light';
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('sbg-theme', theme);
    } catch {
      /* storage unavailable */
    }
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))];
}
