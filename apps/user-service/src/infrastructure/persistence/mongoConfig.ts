import { Logger } from '@nestjs/common';

// Creamos el logger que hará el seguimiento de las operaciones de MongoDB.
// Establecemos la dirección de la base de datos por defecto.
// Si existe una variable de entorno MONGO_URI que definimos en .env, la usamos en su lugar.
// Exportamos una función llamada getMongoConfig que devuelve la configuración de MongoDB.

const logger = new Logger('MongoDB');

export const getMongoConfig = (): string => {
  try {
    const mongoUri = process.env.USER_SERVICE_MONGO_URI;

    if (!mongoUri) {
      throw new Error(
        'USER_SERVICE_MONGO_URI environment variable is not defined',
      );
    }

    logger.log(
      `Mongo Configuration loaded for URI: ${mongoUri.replace(/:[^:@]+@/, ':****@')}`,
    );
    return mongoUri;
  } catch (error) {
    logger.error('Error creating Mongo configuration', error);
    throw error;
  }
};
