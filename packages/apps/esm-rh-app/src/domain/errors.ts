export type RhErrorCode =
  | 'UNAVAILABLE'
  | 'NOT_FOUND'
  | 'FORBIDDEN'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'UNAUTHENTICATED';

export class RhApiError extends Error {
  readonly code: RhErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: RhErrorCode, message: string, options: { status?: number; details?: unknown } = {}) {
    super(message);
    this.name = 'RhApiError';
    this.code = code;
    this.status = options.status ?? statusForCode(code);
    this.details = options.details;
  }
}

function statusForCode(code: RhErrorCode): number {
  switch (code) {
    case 'UNAUTHENTICATED':
      return 401;
    case 'FORBIDDEN':
      return 403;
    case 'NOT_FOUND':
      return 404;
    case 'VALIDATION':
      return 422;
    case 'CONFLICT':
      return 409;
    case 'UNAVAILABLE':
    default:
      return 503;
  }
}

export function isRhApiError(error: unknown): error is RhApiError {
  return error instanceof RhApiError;
}

export function notFound(resource: string, id?: string): RhApiError {
  return new RhApiError('NOT_FOUND', `${resource} introuvable${id ? ` : ${id}` : ''}`, { status: 404 });
}

export function forbidden(message = 'Accès refusé'): RhApiError {
  return new RhApiError('FORBIDDEN', message, { status: 403 });
}

export function validation(message: string, details?: unknown): RhApiError {
  return new RhApiError('VALIDATION', message, { status: 422, details });
}

export function conflict(message: string, details?: unknown): RhApiError {
  return new RhApiError('CONFLICT', message, { status: 409, details });
}

export function unavailable(message: string, details?: unknown): RhApiError {
  return new RhApiError('UNAVAILABLE', message, { status: 503, details });
}
