import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { seedInitialData } from '../utils/seedData.ts';

let memoryServer: MongoMemoryServer | null = null;
let isConnected = false;

function isValidMongoUri(uri: string): boolean {
  if (!uri) return false;
  if (!/^mongodb(\+srv)?:\/\//i.test(uri)) return false;
  if (uri.includes('<user>') || uri.includes('<password>') || uri.includes('MY_MONGODB_URI')) {
    return false;
  }
  return true;
}

async function startEmbeddedMongo(): Promise<string> {
  if (!memoryServer) {
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'careerconnect',
      },
    });
  }
  const uri = memoryServer.getUri();
  console.log('[Database] Started embedded MongoDB instance for local/preview execution.');
  return uri;
}

export async function connectDatabase(): Promise<void> {
  if (isConnected && mongoose.connection.readyState === 1) {
    return;
  }

  const rawUri = process.env.MONGODB_URI?.trim() || '';
  let connected = false;

  if (isValidMongoUri(rawUri)) {
    try {
      await mongoose.connect(rawUri, { serverSelectionTimeoutMS: 5000 });
      connected = true;
      console.log('[Database] Connected to external MongoDB via Mongoose.');
    } catch (err) {
      console.warn(
        '[Database] External MONGODB_URI connection failed, falling back to embedded MongoDB:',
        err instanceof Error ? err.message : err
      );
    }
  } else if (rawUri) {
    console.warn(
      '[Database] Ignoring invalid MONGODB_URI scheme; falling back to embedded MongoDB.'
    );
  }

  if (!connected) {
    const embeddedUri = await startEmbeddedMongo();
    await mongoose.connect(embeddedUri);
    console.log('[Database] Connected to embedded MongoDB via Mongoose.');
  }

  isConnected = true;
  await seedInitialData();
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  isConnected = false;
}
