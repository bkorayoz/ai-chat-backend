import { Request, Response, NextFunction } from 'express';

export function loggingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();

  req.logger.info(
    { method: req.method, url: req.originalUrl },
    'Request started',
  );

  res.on('finish', () => {
    const durationMs = Date.now() - startTime;
    const logData = {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      durationMs,
      contentLength: res.getHeader('content-length'),
      userId: req.user?.id,
    };

    if (res.statusCode >= 500) {
      req.logger.error(logData, 'Request completed with server error');
    } else if (res.statusCode >= 400) {
      req.logger.warn(logData, 'Request completed with client error');
    } else {
      req.logger.info(logData, 'Request completed');
    }
  });

  next();
}
