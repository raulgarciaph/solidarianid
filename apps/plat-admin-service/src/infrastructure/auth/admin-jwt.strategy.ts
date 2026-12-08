import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, Inject, UnauthorizedException } from '@nestjs/common';

import type { AdminRepository } from '../../domain/repositories/admin.repository';

interface AdminJwtPayload {
  sub: string;
  email: string;
  iat?: number; // Token creation date
  exp?: number; // Token expiration date
}

@Injectable()
export class AdminJwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @Inject('AdminRepository')
    private readonly adminRepo: AdminRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET!,
    });
  }

  async validate(payload: AdminJwtPayload) {
    // Search user in DDBB
    const user = await this.adminRepo.findByEmail(payload.email);
    // If user is not an active admin, tokens ends
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Usuario no autorizado o inactivo');
    }

    return user;
  }
}
