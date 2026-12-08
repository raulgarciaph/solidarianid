import { ICurrentUser, UserRole } from '@app/auth';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

interface JwtPayload {
  sub: string;
  email: string;
  roles: string[];
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret || secret.length < 32) {
      throw new Error(
        'JWT_SECRET no está definido o es demasiado corto (mínimo 32 caracteres)',
      );
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
      algorithms: ['HS256'],
    });
  }
  /**
   * Este método solo se ejecuta si la firma del token es válida y no ha expirado.
   * El parámetro 'payload' contiene los datos decodificados del JWT.
   */
  validate(payload: JwtPayload): ICurrentUser {
    const validRoles = new Set<string>(Object.values(UserRole));
    const roles = (payload.roles || []).filter((r) =>
      validRoles.has(r),
    ) as UserRole[];

    return {
      sub: payload.sub,
      email: payload.email,
      roles,
    };
  }
}
