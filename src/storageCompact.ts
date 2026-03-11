function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((entry) => cloneValue(entry)) as T;
  }
  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, cloneValue(entry)])
    ) as T;
  }
  return value;
}

export function compactWithDefaults<T>(value: T, defaults?: unknown): T | undefined {
  if (value === undefined) return undefined;

  if (Array.isArray(value)) {
    const itemDefaults =
      Array.isArray(defaults) && defaults.length === 1 ? defaults[0] : undefined;
    const next = value.map((entry) => {
      const compacted = compactWithDefaults(entry, itemDefaults);
      if (compacted === undefined) {
        return isPlainObject(entry) ? ({} as typeof entry) : entry;
      }
      return compacted;
    });
    if (next.length === 0 && Array.isArray(defaults) && defaults.length === 0) {
      return undefined;
    }
    return next as T;
  }

  if (isPlainObject(value)) {
    const defaultObject = isPlainObject(defaults) ? defaults : {};
    const next: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      const compacted = compactWithDefaults(entry, defaultObject[key]);
      if (compacted !== undefined) {
        next[key] = compacted;
      }
    }
    if (Object.keys(next).length === 0 && isPlainObject(defaults)) {
      return undefined;
    }
    return next as T;
  }

  if (defaults !== undefined && Object.is(value, defaults)) {
    return undefined;
  }

  return value;
}

export function hydrateWithDefaults<T>(value: unknown, defaults: T): T {
  if (Array.isArray(defaults)) {
    if (!Array.isArray(value)) return cloneValue(defaults);
    const itemDefaults = defaults.length === 1 ? defaults[0] : undefined;
    return value.map((entry) => {
      if (itemDefaults === undefined) return cloneValue(entry);
      return hydrateWithDefaults(entry, itemDefaults);
    }) as T;
  }

  if (isPlainObject(defaults)) {
    const source = isPlainObject(value) ? value : {};
    const next: Record<string, unknown> = {};
    for (const [key, defaultValue] of Object.entries(defaults)) {
      if (key in source) {
        next[key] = hydrateWithDefaults(source[key], defaultValue);
      } else {
        next[key] = cloneValue(defaultValue);
      }
    }
    for (const [key, entry] of Object.entries(source)) {
      if (key in next) continue;
      next[key] = cloneValue(entry);
    }
    return next as T;
  }

  if (value === undefined) {
    return cloneValue(defaults);
  }

  return value as T;
}
