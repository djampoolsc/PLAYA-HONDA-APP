import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator.js';
import type { AuthenticatedRequest } from '../../../common/interfaces/authenticated-user.interface.js';
import { AuthService } from '../auth.service.js';
import type { AccessTokenPayload } from '../auth.types.js';

/** Valida el access token JWT y comprueba que la sesión siga activa en la base. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');

    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException('Sesión no válida. Inicia sesión de nuevo.');
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Sesión no válida o expirada. Inicia sesión de nuevo.');
    }

    if (
      payload.type !== 'access' ||
      typeof payload.sub !== 'number' ||
      typeof payload.sid !== 'string'
    ) {
      throw new UnauthorizedException('Sesión no válida. Inicia sesión de nuevo.');
    }

    const user = await this.authService.resolveAuthenticatedUser(payload.sid, payload.sub);
    if (!user) {
      throw new UnauthorizedException('Sesión no válida o expirada. Inicia sesión de nuevo.');
    }

    request.user = user;
    return true;
  }
}
