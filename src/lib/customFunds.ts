import { useCallback, useState } from 'react';
import { FUNDS } from './constants';

export interface CustomFund {
  name: string;
  restricted: boolean;
}

const KEY = 'custom-fund-types';

function read(): CustomFund[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((f): f is CustomFund => !!f && typeof f.name === 'string')
      .map((f) => ({ name: f.name, restricted: !!f.restricted }));
  } catch {
    return [];
  }
}

function write(funds: CustomFund[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(funds));
  } catch {
    // storage unavailable: caller keeps in-memory state
  }
}

// Shared fund-type list: the fixed defaults plus admin-created custom funds.
export function useFundList() {
  const [custom, setCustom] = useState<CustomFund[]>(read);

  const add = useCallback((name: string, restricted: boolean) => {
    setCustom((prev) => {
      const trimmed = name.trim();
      const exists = [...FUNDS, ...prev].some((f) => f.toLowerCase() === trimmed.toLowerCase());
      if (exists) return prev;
      const next = [...prev, { name: trimmed, restricted }];
      write(next);
      return next;
    });
  }, []);

  const remove = useCallback((name: string) => {
    setCustom((prev) => {
      const next = prev.filter((f) => f.name !== name);
      write(next);
      return next;
    });
  }, []);

  const allNames = [...FUNDS, ...custom.map((c) => c.name)];
  const restrictedNames = ['Zakat', ...custom.filter((c) => c.restricted).map((c) => c.name)];

  return { custom, allNames, restrictedNames, add, remove };
}
