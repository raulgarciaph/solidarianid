import { Logger } from '@nestjs/common';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { join } from 'node:path';

// Creamos el logger que hará el seguimiento de las operaciones de SQL Database.
// Establecemos la dirección de la base de datos por defecto.
// Si existe una variable de entorno SQL_HOST que definimos en .env, la usamos en su lugar.
// Exportamos una función llamada getSqlConfig que devuelve la configuración de SQL Database.

const logger = new Logger('SQLDatabase');

export const getSqlConfig = (): TypeOrmModuleOptions => {
  try {
    const sqlHost = process.env.SQL_HOST;
    const sqlPort = Number.parseInt(
      process.env.ADMIN_SERVICE_SQL_PORT ?? '3308',
      10,
    );
    const sqlUser = process.env.SQL_USER;
    const sqlPassword = process.env.SQL_PASSWORD;
    const sqlDb = process.env.ADMIN_SERVICE_SQL_DB;

    if (!sqlHost || !sqlUser || !sqlPassword || !sqlDb) {
      throw new Error(
        'Missing required SQL configuration. Check SQL_HOST, SQL_USER, SQL_PASSWORD, ADMIN_SERVICE_SQL_DB',
      );
    }

    const config: TypeOrmModuleOptions = {
      type: 'mysql',
      host: sqlHost,
      port: sqlPort,
      username: sqlUser,
      password: sqlPassword,
      database: sqlDb,
      entities: [join(__dirname, '../**/*.entity{.ts,.js}')],
      autoLoadEntities: true,
      synchronize: true,
      extra: {
        connectionLimit: 50, // Aumenta conexiones simultáneas (default es 10)
        connectTimeout: 60000, // Aumenta tiempo espera inicial (ms)
        acquireTimeout: 60000, // Aumenta tiempo espera por conexión libre (ms)
      },
    };

    logger.log(`SQL Configuration prepared for DB: ${sqlDb} on ${sqlHost}`);

    return config;
  } catch (error) {
    logger.error('Error creating SQL configuration', error);
    throw error;
  }
};
