import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';

@Injectable()
export class PasswordService {
  private dummyHash: Promise<string> | undefined;

  async hash(plain: string): Promise<string> {
    return argon2.hash(plain);
  }

  async verify(hash: string, plain: string): Promise<boolean> {
    return argon2.verify(hash, plain);
  }

  /**
   * Spends the same time as `verify` when there is no account to check, so
   * response time doesn't reveal whether an email or workspace exists.
   * Always resolves false.
   */
  async verifyNothing(plain: string): Promise<false> {
    this.dummyHash ??= argon2.hash(randomBytes(32).toString('hex'));
    await argon2.verify(await this.dummyHash, plain);
    return false;
  }
}
