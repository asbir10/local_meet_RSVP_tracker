import { Request, Response, NextFunction } from 'express';

// Minimal structured request logging: method, path, status, duration.
// Never logs bodies, headers, or tokens.
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(JSON.stringify({
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: duration,
    }));
  });
  next();
}
