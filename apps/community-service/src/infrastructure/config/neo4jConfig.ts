import { Logger } from '@nestjs/common';
import neo4j, { Driver } from 'neo4j-driver';

const logger = new Logger('Neo4j');

const neo4jUri = process.env.NEO4J_URI ?? 'neo4j://localhost:7687';
const neo4jUser = process.env.NEO4J_USER ?? 'neo4j';
const neo4jPassword = process.env.NEO4J_PASSWORD ?? 'xxxxxx';

async function connectDatabase(
  uri: string,
  username: string,
  password: string,
): Promise<Driver> {
  const driver = neo4j.driver(uri, neo4j.auth.basic(username, password));
  try {
    const serverInfo = await driver.getServerInfo();
    logger.log(`Connected to: ${serverInfo.address}`);
    return driver;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error(`Error connecting to Neo4j: ${message}`);
    await driver.close();
    throw error;
  }
}

const neo4jDriver: Promise<Driver> = connectDatabase(
  neo4jUri,
  neo4jUser,
  neo4jPassword,
);

function openSession(driver: Driver) {
  const session = driver.session({ database: 'neo4j' });
  logger.log('Session started');
  return session;
}

async function closeSession(session: { close: () => Promise<void> }) {
  try {
    await session.close();
    logger.log('Session closed');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error(`Error closing session: ${message}`);
  }
}

export { neo4jDriver, openSession, closeSession };
