import type { Request } from 'express';

export interface RequestContext {
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
}

type RequestWithId = Request & { requestId?: string };

/** Extrae datos no sensibles de la solicitud para auditoría. */
export function getRequestContext(request: RequestWithId): RequestContext {
  const userAgent = request.headers['user-agent'];
  return {
    ipAddress: request.ip ? request.ip.slice(0, 45) : null,
    userAgent: typeof userAgent === 'string' ? userAgent.slice(0, 500) : null,
    requestId: request.requestId ? request.requestId.slice(0, 100) : null,
  };
}
