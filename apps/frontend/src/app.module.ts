import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AdminController } from './controllers/admin.controller';
import { HomeController } from './controllers/home.controller';
import { AdminService } from './services/admin.service';
import { BackendService } from './services/backend.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:
        process.env.NODE_ENV === 'production' ? '.env' : '.env.development',
    }),
    HttpModule,
    // Los archivos estáticos se sirven desde main.ts con useStaticAssets
  ],
  controllers: [AppController, AdminController, HomeController],
  providers: [AppService, AdminService, BackendService],
})
export class AppModule {}
