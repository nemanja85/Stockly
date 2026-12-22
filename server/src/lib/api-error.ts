export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INTERNAL_SERVER_ERROR'
  | 'UNAUTHORIZED'
  | 'PAYLOAD_TOO_LARGE';

export type ApiErrorBody = {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: unknown;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static notFound(message = 'Resource not found.'): ApiError {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(message = 'Resource already exists.'): ApiError {
    return new ApiError(409, 'CONFLICT', message);
  }

  static unauthorized(message = 'Unauthorized.'): ApiError {
    return new ApiError(401, 'UNAUTHORIZED', message);
  }

  static validation(
    message = 'Request validation failed.',
    details?: unknown,
  ): ApiError {
    return new ApiError(
      400,
      'VALIDATION_ERROR',
      message,
      details,
    );
  }
}
