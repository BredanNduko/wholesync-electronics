import { Request, Response, NextFunction } from 'express';
import { HttpError } from '../lib/http';

export const errorHandler = (err: Error, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(err);

  // Messages we wrote ourselves are safe to show in every environment.
  if (err instanceof HttpError) return res.status(err.statusCode).json({ error: err.message });

  const statusCode = (err as { statusCode?: number }).statusCode ?? 500;
  if (statusCode >= 500) console.error(`[${new Date().toISOString()}]`, err);
  res.status(statusCode).json({
    error: process.env.NODE_ENV === 'production' ? 'Something went wrong. Please try again.' : err.message,
  });
};
