// Öğrenci: Eylül - 2021XXX
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const status =
      exception?.getStatus?.() || HttpStatus.INTERNAL_SERVER_ERROR;
    const message = exception?.message || 'Internal server error';

    // RFC 7807 Problem Details
    response.status(status).json({
      type: `https://httpstatuses.com/${status}`,
      title: 'Internal Server Error',
      status: status,
      detail: message,
    });
  }
}
