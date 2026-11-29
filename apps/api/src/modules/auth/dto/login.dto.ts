import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

/** Lengths match the admin API's LoginDto and the password rules. */
export class LoginDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  tenantSlug: string;

  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password: string;

  // Stored on the session and listed in /auth/sessions.
  @IsOptional()
  @IsString()
  @MaxLength(120)
  deviceName?: string;
}
