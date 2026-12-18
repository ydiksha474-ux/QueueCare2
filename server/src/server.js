import http from 'node:http';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { createSocketServer } from './sockets/queueSocket.js';

async function bootstrap() {
  await connectDB(env.mongoUri);
  console.log('Connected to MongoDB');

  const app = createApp();
  const httpServer = http.createServer(app);
  const io = createSocketServer(httpServer);
  app.set('io', io);

  httpServer.listen(env.port, () => {
    console.log(`QueueCare API running on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start QueueCare server:', err);
  process.exit(1);
});
