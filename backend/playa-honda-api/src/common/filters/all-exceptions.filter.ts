import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';

type TrackedRequest = Request & { requestId?: string };

export interface ApiErrorResponse {
  success: false;
  message: string;
  statusCode: number;
  errors?: string[];
}

function isMulterError(exception: unknown): exception is Error & { code?: string } {
  return exception instanceof Error && exception.name === 'MulterError' && 'code' in exception;
}

function extractMessage(exception: HttpException): { message: string; errors?: string[] } {
  const response = exception.getResponse();

  if (typeof response === 'string') {
    return { message: response };
  }

  if (response && typeof response === 'object') {
    const record = response as Record<string, unknown>;
    const raw = record.message;

    if (Array.isArray(raw)) {
      return { message: 'Datos de entrada no válidos.', errors: raw.map(String) };
    }
    if (typeof raw === 'string' && raw.trim().length > 0) {
      return { message: raw };
    }
  }

  return { message: exception.message };
}

/**
 * Manejo centralizado de excepciones.
 * Responde siempre con { success: false, message, statusCode } y nunca expone
 * trazas internas ni detalles de la base de datos.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<TrackedRequest>();
    const response = ctx.getResponse<Response>();

    if (response.headersSent) {
      return;
    }

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Error interno del servidor.';
    let errors: string[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const extracted = extractMessage(exception);
      message = extracted.message;
      errors = extracted.errors;

      if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
        this.logUnhandled(exception, request);
      }
    } else if (isMulterError(exception)) {
      status = HttpStatus.BAD_REQUEST;
      message =
        exception.code === 'LIMIT_FILE_SIZE'
          ? 'El archivo supera el tamaño máximo permitido.'
          : 'Archivo no válido o campo de archivo incorrecto.';
    } else {
      this.logUnhandled(exception, request);
    }

    const body: ApiErrorResponse = {
      success: false,
      message,
      statusCode: status,
      ...(errors ? { errors } : {}),
    };

    response.status(status).json(body);
  }

  private logUnhandled(exception: unknown, request: TrackedRequest): void {
    const error = exception instanceof Error ? exception : new Error(String(exception));
    this.logger.error('Error no controlado', {
      error: error.message,
      stack: error.stack,
      method: request.method,
      path: request.originalUrl ?? request.url,
      requestId: request.requestId,
    });
  }
}
