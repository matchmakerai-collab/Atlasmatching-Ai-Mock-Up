export class AppError extends Error {
  public readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = 'AppError';
    this.cause = cause;
  }
}

export class StorageError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = 'StorageError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = 'ValidationError';
  }
}

export const toError = (value: unknown): Error => {
  if (value instanceof Error) return value;
  if (typeof value === 'string') return new Error(value);
  try {
    return new Error(JSON.stringify(value));
  } catch {
    return new Error(String(value));
  }
};

export const getErrorMessage = (value: unknown, fallback = 'Something went wrong.'): string => {
  const message = toError(value).message.trim();
  return message.length > 0 ? message : fallback;
};

/**
 * Logs an error with a stable context prefix so failures are traceable even
 * when they are also rendered in the UI.
 */
export const logError = (context: string, value: unknown): Error => {
  const error = toError(value);
  console.error(`[${context}] ${error.message}`, error);
  return error;
};
