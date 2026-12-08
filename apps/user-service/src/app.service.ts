import { Inject, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { InjectDataSource } from '@nestjs/typeorm';
import { Connection } from 'mongoose';
import { DataSource } from 'typeorm';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './infrastructure/persistence/redis.module';

@Injectable()
export class AppService {
  returnValue = 'Hello World!';

  constructor(
    @InjectConnection() private readonly mongoConnection: Connection,
    @InjectDataSource() private readonly sqlDataSource: DataSource,
    @Inject(REDIS_CLIENT) private readonly redisClient: Redis,
  ) {}

  getHello(): string {
    return this.returnValue;
  }

  async testDatabaseConnections(): Promise<any> {
    const results = {
      mongodb: { status: 'disconnected', message: '' },
      mysql: { status: 'disconnected', message: '' },
      redis: { status: 'disconnected', message: '' },
    };

    // Test MongoDB
    try {
      if (this.mongoConnection.readyState === 1) {
        results.mongodb.status = 'connected';
        results.mongodb.message = `Connected to database: ${this.mongoConnection.name}`;
      } else {
        results.mongodb.message = 'MongoDB is not connected';
      }
    } catch (error) {
      results.mongodb.message = `Error: ${error.message}`;
    }

    // Test MySQL
    try {
      if (this.sqlDataSource.isInitialized) {
        results.mysql.status = 'connected';
        results.mysql.message = `Connected to database: ${this.sqlDataSource.options.database}`;
      } else {
        results.mysql.message = 'MySQL is not initialized';
      }
    } catch (error) {
      results.mysql.message = `Error: ${error.message}`;
    }

    // Test Redis
    try {
      const pong = await this.redisClient.ping();
      if (pong === 'PONG') {
        results.redis.status = 'connected';
        results.redis.message = 'Redis connection successful';
      }
    } catch (error) {
      results.redis.message = `Error: ${error.message}`;
    }

    return results;
  }
}
