import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Request, Response } from "express";

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { correlationId?: string }>();
    const correlationId = request.correlationId ?? "unknown";

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "INTERNAL_ERROR";
    let message = "Something went wrong";
    let details: unknown = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === "string") {
        message = body;
      } else if (typeof body === "object" && body !== null) {
        const record = body as Record<string, unknown>;
        if (typeof record.code === "string") code = record.code;
        if (typeof record.message === "string") {
          message = record.message;
        } else if (Array.isArray(record.message)) {
          message = record.message.join("; ");
        }
        if ("details" in record) details = record.details;
      }
      if (code === "INTERNAL_ERROR") {
        code = status === 401 ? "UNAUTHORIZED" : status === 403 ? "FORBIDDEN" : status === 404 ? "NOT_FOUND" : status === 409 ? "CONFLICT" : "HTTP_ERROR";
      }
    }

    if (status >= 500) {
      this.logger.error(
        {
          correlationId,
          method: request.method,
          path: request.originalUrl,
          err: exception instanceof Error ? exception.message : String(exception),
        },
        "Unhandled server exception",
      );
    }

    response.status(status).json({
      error: {
        code,
        message,
        correlationId,
        ...(details !== undefined ? { details } : {}),
      },
    });
  }
}
