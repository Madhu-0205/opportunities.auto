import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../../config/env.js';

function equalSecret(value: string | undefined, expected: string): boolean {
  if (!value) return false;
  const left = Buffer.from(value); const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function token(request: Request): string | undefined {
  const auth = request.header('authorization');
  return auth?.startsWith('Bearer ') ? auth.slice(7) : request.header('x-api-key');
}

export function requireApiKey(request: Request, response: Response, next: NextFunction): void {
  if (!equalSecret(token(request), env.API_KEY) && !equalSecret(token(request), env.ADMIN_API_KEY)) {
    response.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'A valid API key is required' } }); return;
  }
  next();
}

export function requireAdmin(request: Request, response: Response, next: NextFunction): void {
  if (!equalSecret(token(request), env.ADMIN_API_KEY)) {
    response.status(403).json({ error: { code: 'FORBIDDEN', message: 'An admin API key is required' } }); return;
  }
  next();
}
