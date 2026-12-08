import {
  Controller,
  Get,
  Inject,
  OnModuleInit,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import type { Request, Response } from 'express';
import { Public } from '@app/auth';
import { ConfigService } from '@nestjs/config';
import { USER_SERVICE_NAME } from '@app/proto';
import type { UserServiceClient } from '@app/proto';
import type { GoogleProfile } from './google.strategy';

@Controller('auth/google')
export class GoogleAuthController implements OnModuleInit {
  private userService!: UserServiceClient;

  constructor(
    @Inject('USER_PACKAGE') private readonly client: ClientGrpc,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    this.userService =
      this.client.getService<UserServiceClient>(USER_SERVICE_NAME);
  }

  @Get()
  @Public()
  @UseGuards(AuthGuard('google'))
  login() {
    // Passport redirige automáticamente a Google
  }

  @Get('callback')
  @Public()
  @UseGuards(AuthGuard('google'))
  async callback(
    @Req() req: Request & { user: GoogleProfile },
    @Res() res: Response,
  ) {
    const profile = req.user;

    const response = await firstValueFrom(
      this.userService.loginWithGoogle({
        email: profile.email,
        googleId: profile.googleId,
        name: profile.name,
        surname: profile.surname,
        picture: profile.picture,
        birthdate: profile.birthdate,
      }),
    );

    const frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:3000',
    );
    const params = new URLSearchParams({
      token: response.accessToken,
      userId: response.user?.id ?? '',
      username: response.user?.username ?? '',
      userIconUrl: response.user?.userIconUrl ?? '',
    });

    res.redirect(`${frontendUrl}/auth/google/callback?${params.toString()}`);
  }
}
