import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { UserRepository } from '../user.repository.js';
import { UserLoggedInEvent } from '../events/user-logged-in.event.js';
import { CryptoService } from '../../shared/services/crypto.service.js';

@Injectable()
export class UserAuthListener {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly cryptoService: CryptoService,
  ) {}

  @OnEvent('auth.login_success')
  async handleUserLogin(event: UserLoggedInEvent) {
    const hashedRefreshToken = await this.cryptoService.hash(
      event.refreshToken,
    );
    await this.userRepository.updateById(event.userId, {
      refreshToken: hashedRefreshToken,
    });
  }
}
