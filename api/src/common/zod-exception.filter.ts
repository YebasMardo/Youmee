import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { ZodValidationException } from 'nestjs-zod';
import type { ZodError } from 'zod';

/** Turns zod validation failures into a flat, front-friendly 400 body. */
@Catch(ZodValidationException)
export class ZodExceptionFilter implements ExceptionFilter {
  catch(exception: ZodValidationException, host: ArgumentsHost) {
    const { issues } = exception.getZodError() as ZodError;
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(400)
      .json({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Validation failed',
        errors: issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
  }
}
