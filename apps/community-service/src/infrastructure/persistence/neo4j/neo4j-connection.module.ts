import { Module, Global, OnModuleInit, Logger, Inject } from '@nestjs/common';
import neo4j, { Driver } from 'neo4j-driver';

export const NEO4J_DRIVER = 'NEO4J_DRIVER';

@Global()
@Module({
  providers: [
    {
      provide: NEO4J_DRIVER,
      useFactory: async (): Promise<Driver> => {
        const logger = new Logger('Neo4jModule');
        const uri = process.env.NEO4J_URI;
        const user = process.env.NEO4J_USER;
        const password = process.env.NEO4J_PASSWORD;

        if (!uri || !user || !password) {
          throw new Error(
            'NEO4J environment variables (URI, USER, PASSWORD) are not defined',
          );
        }

        try {
          const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
          await driver.verifyConnectivity();
          logger.log(`Connected to Neo4j at: ${uri}`);
          return driver;
        } catch (error) {
          logger.error('Error connecting to Neo4j', error);
          throw error;
        }
      },
    },
  ],
  exports: [NEO4J_DRIVER],
})
export class Neo4jModule implements OnModuleInit {
  private readonly logger = new Logger(Neo4jModule.name);

  constructor(@Inject(NEO4J_DRIVER) private readonly driver: Driver) {}

  async onModuleInit() {
    const session = this.driver.session();
    try {
      this.logger.log('Verifying graph schema...');
      await session.run(
        'CREATE CONSTRAINT community_id_unique IF NOT EXISTS FOR (c:Community) REQUIRE c.id IS UNIQUE',
      );
      await session.run(
        'CREATE CONSTRAINT user_id_unique IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE',
      );
      this.logger.log('Schema secured.');
    } catch (error) {
      this.logger.error('Error applying constraints', error);
    } finally {
      await session.close();
    }
  }
}
