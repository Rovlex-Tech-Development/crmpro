import { BadRequestException, ValidationPipeOptions } from '@nestjs/common';
import { API_ERROR_CODES, formatValidationErrors } from '@crmpro/shared/errors';
import type { ValidationError } from 'class-validator';

/**
 * The global ValidationPipe of both APIs: unknown fields are stripped
 * (whitelist), values are transformed to their DTO types, and failures use
 * the shared VALIDATION_ERROR shape. The admin API also rejects unknown
 * fields outright (forbidNonWhitelisted); the tenant API does not yet,
 * because its clients may still send extra fields.
 */
export function createValidationPipeOptions(
  overrides: Partial<ValidationPipeOptions> = {},
): ValidationPipeOptions {
  return {
    whitelist: true,
    transform: true,
    exceptionFactory: (errors: ValidationError[]) =>
      new BadRequestException({
        code: API_ERROR_CODES.VALIDATION_ERROR,
        message: 'Validation failed',
        details: formatValidationErrors(errors),
      }),
    ...overrides,
  };
}
