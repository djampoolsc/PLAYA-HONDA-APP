import { Injectable } from '@nestjs/common';
import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { map, type Observable } from 'rxjs';

import { RESPONSE_MESSAGE_KEY } from '../decorators/response-message.decorator.js';

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

const DEFAULT_MESSAGE = 'Operación realizada correctamente';

/** Envuelve todas las respuestas exitosas con el formato estándar de la API. */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiSuccessResponse<T | null>> {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccessResponse<T | null>> {
    const message =
      this.reflector.get<string>(RESPONSE_MESSAGE_KEY, context.getHandler()) ??
      this.reflector.get<string>(RESPONSE_MESSAGE_KEY, context.getClass()) ??
      DEFAULT_MESSAGE;

    return next.handle().pipe(
      map((data) => ({
        success: true as const,
        message,
        data: data === undefined ? null : data,
      })),
    );
  }
}
