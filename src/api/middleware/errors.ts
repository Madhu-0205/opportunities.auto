import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../../utils/logger.js';

export class HttpError extends Error { constructor(public status: number, message: string, public code = 'REQUEST_ERROR') { super(message); } }
export const asyncHandler = (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { void handler(req, res, next).catch(next); };

export const notFound: RequestHandler = (_req, res) => { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }); };

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, _next) => {
  void _next;
  if (error instanceof ZodError) {
    response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid request', details: error.flatten() } }); return;
  }
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: { code: error.code, message: error.message } }); return;
  }
  const pgError = error as { code?: string };
  if (pgError?.code === '23505') {
    response.status(409).json({ error: { code: 'DUPLICATE', message: 'An equivalent opportunity already exists' } }); return;
  }
  logger.error('Unhandled request error', { error, method: request.method, path: request.path });
  response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } });
};
