import { StorageError, toError } from './errors';

const isStorageAvailable = (): boolean => {
  try {
    return typeof window !== 'undefined' && window.localStorage !== null;
  } catch {
    return false;
  }
};

/**
 * Reads and parses a JSON value. Corrupt entries are removed so a single bad
 * write cannot permanently break the feature, and the caller is told about it.
 */
export const readJson = <T>(key: string, validate: (value: unknown) => T): { value: T | null; error: StorageError | null } => {
  if (!isStorageAvailable()) {
    return { value: null, error: new StorageError('Local storage is unavailable in this browser.') };
  }

  let raw: string | null;
  try {
    raw = window.localStorage.getItem(key);
  } catch (error) {
    return { value: null, error: new StorageError(`Unable to read "${key}" from local storage.`, error) };
  }

  if (raw === null) return { value: null, error: null };

  try {
    return { value: validate(JSON.parse(raw)), error: null };
  } catch (error) {
    removeItem(key);
    return {
      value: null,
      error: new StorageError(`Stored data for "${key}" was corrupt and has been reset: ${toError(error).message}`, error)
    };
  }
};

export const writeJson = (key: string, value: unknown): void => {
  if (!isStorageAvailable()) {
    throw new StorageError('Local storage is unavailable in this browser.');
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    throw new StorageError(`Unable to save "${key}". Your browser storage may be full or blocked.`, error);
  }
};

export const removeItem = (key: string): void => {
  if (!isStorageAvailable()) {
    throw new StorageError('Local storage is unavailable in this browser.');
  }
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    throw new StorageError(`Unable to clear "${key}" from local storage.`, error);
  }
};
