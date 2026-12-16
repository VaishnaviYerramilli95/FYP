export function normalizeStoredTokenInput(value: unknown): string {
  if (typeof value !== 'string') {
    throw new Error('Authentication session could not be saved.');
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error('Authentication session could not be saved.');
  }
  return trimmed;
}

export function parseStoredToken(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const candidate = parsed.accessToken;
        if (typeof candidate === 'string' && candidate.trim().length > 0) {
          return candidate.trim();
        }
      }
      return null;
    } catch {
      return null;
    }
  }
  return trimmed;
}

export function serializeJsonRecord(value: Record<string, unknown>): string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Secure credential payload is invalid.');
  }
  const entries = Object.entries(value);
  if (entries.length === 0) {
    throw new Error('Secure credential payload is empty.');
  }
  const normalized: Record<string, string> = {};
  for (const [key, fieldValue] of entries) {
    if (typeof fieldValue !== 'string' || !fieldValue.trim()) {
      throw new Error('Secure credential payload contains an invalid field.');
    }
    normalized[key] = fieldValue.trim();
  }
  return JSON.stringify(normalized);
}

export function parseStoredJsonRecord(
  raw: unknown,
  requiredKeys: string[]
): Record<string, string> | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const record = parsed as Record<string, unknown>;
    const result: Record<string, string> = {};
    for (const key of requiredKeys) {
      const candidate = record[key];
      if (typeof candidate !== 'string' || !candidate.trim()) {
        return null;
      }
      result[key] = candidate.trim();
    }
    for (const [key, candidate] of Object.entries(record)) {
      if (typeof candidate === 'string' && candidate.trim()) {
        result[key] = candidate.trim();
      }
    }
    return result;
  } catch {
    return null;
  }
}
