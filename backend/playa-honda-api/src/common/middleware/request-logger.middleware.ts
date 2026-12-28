import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

type TrackedRequest = Request & { requestId?: string };

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;

/**
 * Asigna un identificador de solicitud y registra cada petición HTTP.
 * No registra cuerpos, contraseñas ni tokens.
 */
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: TrackedRequest, res: Response, next: NextFunction): void {
    const header = req.headers['x-request-id'];
    const candidate = Array.isArray(header) ? header[0] : header;
    const requestId =
      typeof candidate === 'string' && REQUEST_ID_PATTERN.test(candidate)
        ? candidate
        : randomUUID();

    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    const startedAt = performance.now();

    res.on('finish', () => {
      const entry = {
        method: req.method,
        path: req.originalUrl ?? req.url,
        status: res.statusCode,
        durationMs: Math.round(performance.now() - startedAt),
        requestId,
      };

      if (res.statusCode >= 500) {
        this.logger.error('Solicitud HTTP', entry);
      } else if (res.statusCode >= 400) {
        this.logger.warn('Solicitud HTTP', entry);
      } else {
        this.logger.log('Solicitud HTTP', entry);
      }
    });

    next();
  }
}
