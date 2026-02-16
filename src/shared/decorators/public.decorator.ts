import { SetMetadata } from '@nestjs/common';
import { IS_PUBLIC_KEY } from '../constants/app.constants.js';

/**
 * @Public() decorator — AuthGuard'ı bypass eder.
 * Login, register gibi public endpoint'lere uygulanır.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
