import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';

import { verifyToken } from './token.js';

export interface AuthedRequest extends Request {
  ownerId: number;
}

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const header = request.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException('Sesión no válida. Inicia sesión de nuevo.');
    }
    const payload = verifyToken(token);
    if (!payload) {
      throw new UnauthorizedException('Sesión no válida o expirada. Inicia sesión de nuevo.');
    }
    request.ownerId = payload.sub;
    return true;
  }
}
