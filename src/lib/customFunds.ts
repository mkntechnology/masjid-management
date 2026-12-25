import { useCallback, useState } from 'react';
import { FUNDS } from './constants';

export interface CustomFund {
  name: string;
  restricted: boolean;
}

// Stored change to a built-in fund: a rename and/or a restricted-flag change.
export interface FundOverride {
  name: string;
  restricted: boolean;
}

export interface FundEntry {
  name: string;
  restricted: boolean;
  /** Original constant name for built-in funds; null for custom funds. */
  base: string | null;
}

const CUSTOM_KEY = 'custom-fund-types';
const OVERRIDE_KEY = 'fund-type-overrides';

function readCustom(): CustomFund[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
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

function readOverrides(): Record<string, FundOverride> {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, FundOverride> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v && typeof (v as FundOverride).name === 'string') {
        out[k] = { name: (v as FundOverride).name, restricted: !!(v as FundOverride).restricted };
      }
    }
    return out;
  } catch {
    return {};
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable: caller keeps in-memory state
  }
}

// Shared fund-type list: the fixed defaults plus admin-created custom funds.
// Built-in funds keep their base identity (for colors/aggregation) even when renamed.
export function useFundList() {
  const [custom, setCustom] = useState<CustomFund[]>(readCustom);
  const [overrides, setOverrides] = useState<Record<string, FundOverride>>(readOverrides);

  const add = useCallback((name: string, restricted: boolean) => {
    setCustom((prev) => {
      const trimmed = name.trim();
      const exists = [...FUNDS, ...prev.map((f) => f.name)].some(
        (f) => f.toLowerCase() === trimmed.toLowerCase(),
      );
      if (exists) return prev;
      const next = [...prev, { name: trimmed, restricted }];
      write(CUSTOM_KEY, next);
      return next;
    });
  }, []);

  const remove = useCallback((name: string) => {
    setCustom((prev) => {
      const next = prev.filter((f) => f.name !== name);
      write(CUSTOM_KEY, next);
      return next;
    });
  }, []);

  // oldId is the base constant name for built-in funds, or the current name for custom funds.
  const edit = useCallback((oldId: string, newName: string, restricted: boolean) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if ((FUNDS as readonly string[]).includes(oldId)) {
      setOverrides((prev) => {
        const next = { ...prev, [oldId]: { name: trimmed, restricted } };
        write(OVERRIDE_KEY, next);
        return next;
      });
      return;
    }
    setCustom((prev) => {
      const next = prev.map((f) => (f.name === oldId ? { name: trimmed, restricted } : f));
      write(CUSTOM_KEY, next);
      return next;
    });
  }, []);

  const all: FundEntry[] = [
    ...FUNDS.map((f) => {
      const o = overrides[f];
      return { name: o?.name ?? f, restricted: o?.restricted ?? f === 'Zakat', base: f };
    }),
    ...custom.map((c) => ({ name: c.name, restricted: c.restricted, base: null })),
  ];

  const allNames = all.map((a) => a.name);
  const restrictedNames = all.filter((a) => a.restricted).map((a) => a.name);

  return { custom, all, allNames, restrictedNames, add, remove, edit };
}
