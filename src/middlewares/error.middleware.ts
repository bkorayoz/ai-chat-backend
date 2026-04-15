import { Request, Response, NextFunction } from 'express';
import { AppError, ValidationError } from '@/core/errors';
import { logger } from '@/core/logger';

export function errorMiddleware(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = req.requestId || 'unknown';
  const reqLogger = req.logger || logger;

  // Handle known operational errors
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      reqLogger.error({ err, statusCode: err.statusCode }, err.message);
    } else {
      reqLogger.warn({ code: err.code, statusCode: err.statusCode }, err.message);
    }

    const response: Record<string, unknown> = {
      error: {
        code: err.code,
        message: err.message,
        requestId,
      },
    };

    // Include validation details if present
    if (err instanceof ValidationError && err.details) {
      (response.error as Record<string, unknown>).details = err.details;
    }

    res.status(err.statusCode).json(response);
    return;
  }

  // Handle JSON parse errors from express.json()
  if (err instanceof SyntaxError && 'body' in err) {
    reqLogger.warn({ err }, 'Malformed JSON in request body');
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON in request body',
        requestId,
      },
    });
    return;
  }

  // Handle unexpected errors — never leak internals
  reqLogger.error({ err, stack: err.stack }, 'Unexpected error');
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      requestId,
    },
  });
}
