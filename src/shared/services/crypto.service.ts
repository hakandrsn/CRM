import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

@Injectable()
export class CryptoService {
  /**
   * Hashes a plain text password.
   * @param data The data to hash (password, refresh token, etc.)
   * @returns The hashed string
   */
  async hash(data: string): Promise<string> {
    return bcrypt.hash(data, SALT_ROUNDS);
  }

  /**
   * Compares a plain text data with a hash.
   * @param data The plain text data
   * @param encrypted The hash to compare against
   * @returns True if matches, false otherwise
   */
  async compare(data: string, encrypted: string): Promise<boolean> {
    return bcrypt.compare(data, encrypted);
  }
}
