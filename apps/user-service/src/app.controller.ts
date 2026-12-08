import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiOkResponse } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({
    summary: 'Health check',
    description: 'Returns a simple hello message',
  })
  @ApiOkResponse({
    description: 'Service is running',
    schema: { type: 'string', example: 'Hello World!' },
  })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health/db')
  @ApiOperation({
    summary: 'Database health check',
    description: 'Tests connectivity to MongoDB, MySQL, and Redis databases',
  })
  @ApiOkResponse({
    description: 'Database connection status',
    schema: {
      type: 'object',
      properties: {
        mongodb: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'connected' },
            message: {
              type: 'string',
              example: 'Connected to database: solidarian_admin_db',
            },
          },
        },
        mysql: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'connected' },
            message: {
              type: 'string',
              example: 'Connected to database: solidarian_admin_sql',
            },
          },
        },
        redis: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'connected' },
            message: {
              type: 'string',
              example: 'Redis connection successful',
            },
          },
        },
      },
    },
  })
  async testDatabases() {
    return this.appService.testDatabaseConnections();
  }
}
