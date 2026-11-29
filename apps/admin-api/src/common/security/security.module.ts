import { Module } from '@nestjs/common';
import { PasswordService } from '@crmpro/nest-common';

@Module({
  providers: [PasswordService],
  exports: [PasswordService],
})
export class SecurityModule {}
