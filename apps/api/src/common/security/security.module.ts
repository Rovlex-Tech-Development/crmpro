import { Global, Module } from '@nestjs/common';
import { PasswordService } from '@crmpro/nest-common';
import { UserTokensService } from './user-tokens.service';

@Global()
@Module({
  providers: [PasswordService, UserTokensService],
  exports: [PasswordService, UserTokensService],
})
export class SecurityModule {}
