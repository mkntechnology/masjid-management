const PIN_KEY = 'masjid_login_pin_hash';

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPin(pin: string): Promise<string> {
  const salted = `masjid-pin:${pin}`;
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salted));
    return toHex(buf);
  } catch {
    let h = 5381;
    for (let i = 0; i < salted.length; i++) h = ((h << 5) + h + salted.charCodeAt(i)) | 0;
    return `fnv:${(h >>> 0).toString(16)}`;
  }
}

export function hasPin(): boolean {
  return !!window.localStorage.getItem(PIN_KEY);
}

export async function savePin(pin: string): Promise<void> {
  window.localStorage.setItem(PIN_KEY, await hashPin(pin));
}

export function removePin(): void {
  window.localStorage.removeItem(PIN_KEY);
}

export async function verifyPin(pin: string): Promise<boolean> {
  const stored = window.localStorage.getItem(PIN_KEY);
  return !!stored && stored === (await hashPin(pin));
}
