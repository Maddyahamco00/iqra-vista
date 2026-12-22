import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

type ApiErrorCode =
  | 'DUPLICATE_EMAIL'
  | 'INVALID_CREDENTIALS'
  | 'VALIDATION_ERROR'
  | 'UNKNOWN';

const FALLBACK_MESSAGE = 'Something went wrong. Please try again later.';

function mapCode(status: number): ApiErrorCode {
  switch (status) {
    case HttpStatus.CONFLICT:
      return 'DUPLICATE_EMAIL';
    case HttpStatus.UNAUTHORIZED:
      return 'INVALID_CREDENTIALS';
    case HttpStatus.BAD_REQUEST:
      return 'VALIDATION_ERROR';
    default:
      return 'UNKNOWN';
  }
}

// Only the register endpoint raises a 409 (duplicate email), so the offending
// field is always `email` for conflicts.
function mapField(status: number): string | null {
  return status === HttpStatus.CONFLICT ? 'email' : null;
}

function extractMessage(exception: HttpException): string {
  const res = exception.getResponse();
  if (typeof res === 'string') return res || FALLBACK_MESSAGE;
  if (res && typeof res === 'object') {
    const raw = (res as { message?: string | string[] }).message;
    if (Array.isArray(raw)) return raw.join('; ') || FALLBACK_MESSAGE;
    if (typeof raw === 'string') return raw || FALLBACK_MESSAGE;
  }
  return FALLBACK_MESSAGE;
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    let message = FALLBACK_MESSAGE;
    if (isHttpException) {
      message = extractMessage(exception);
    } else {
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json({
      statusCode: status,
      error: {
        code: mapCode(status),
        message,
        field: mapField(status),
      },
    });
  }
}
