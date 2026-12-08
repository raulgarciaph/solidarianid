import { Global, Module } from '@nestjs/common';
import Redis from 'ioredis';

export const REDIS_CLIENT = 'REDIS_CLIENT';

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: () => {
        const url = process.env.USER_SERVICE_REDIS_URL;
        if (!url) {
          throw new Error(
            'USER_SERVICE_REDIS_URL environment variable is not defined',
          );
        }
        const client = new Redis(url);
        client.on('error', (err) => console.error('Redis error', err));
        return client;
      },
    },
  ],
  exports: [REDIS_CLIENT],
})
export class RedisModule {}
