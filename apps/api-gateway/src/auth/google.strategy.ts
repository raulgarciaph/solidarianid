import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-google-oauth20';

export interface GoogleProfile {
  email: string;
  googleId: string;
  name: string;
  surname: string;
  picture: string;
  birthdate?: string;
}

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(configService: ConfigService) {
    super({
      clientID: configService.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clientSecret: configService.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      callbackURL: configService.getOrThrow<string>('GOOGLE_CALLBACK_URL'),
      scope: [
        'email',
        'profile',
        'https://www.googleapis.com/auth/user.birthday.read',
      ],
    });
  }

  async validate(
    accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): Promise<GoogleProfile> {
    const email = profile.emails?.[0]?.value ?? '';
    const picture = profile.photos?.[0]?.value ?? '';

    let birthdate: string | undefined;
    try {
      const res = await fetch(
        'https://people.googleapis.com/v1/people/me?personFields=birthdays',
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (res.ok) {
        const data = (await res.json()) as {
          birthdays?: {
            date?: { year?: number; month?: number; day?: number };
          }[];
        };
        const date = data.birthdays?.[0]?.date;
        if (date?.year && date?.month && date?.day) {
          const month = String(date.month).padStart(2, '0');
          const day = String(date.day).padStart(2, '0');
          birthdate = `${date.year}-${month}-${day}`;
        }
      }
    } catch {
      // birthday is optional — proceed without it
    }

    return {
      email,
      googleId: profile.id,
      name: profile.name?.givenName ?? profile.displayName,
      surname: profile.name?.familyName ?? '',
      picture,
      birthdate,
    };
  }
}
