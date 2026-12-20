import dns from 'dns';
import dotenv from 'dotenv';
import app from './app.js';
import connectDB, { disconnectDB } from './config/database.js';
import { closeServer } from './utils/shutdown.js';
import { validateEnvironment } from './config/environment.js';

// 1. Force the DNS resolution to use public DNS servers
dns.setServers(['1.1.1.1', '8.8.8.8']);

// 2. Load the environment variables immediately before anything else runs
dotenv.config();



const startServer = async () => {
  try {
    const { port: PORT } = validateEnvironment();

    // Connect to database
    await connectDB();

    // Start server
    const server = app.listen(PORT, () => {
      console.info(`
╔═══════════════════════════════════════════════════════════╗
║  Auth Backend Server                                      ║
║  ──────────────────────────────────────────────────────   ║
║  Environment: ${(process.env.NODE_ENV || 'development').padEnd(42)}║
║  Port: ${PORT.toString().padEnd(49)}║
║  MongoDB: Connected                                       ║
╚═══════════════════════════════════════════════════════════╝
      `);
    });

    // Graceful shutdown
    let shuttingDown = false;

    const shutdown = async (signal) => {
      if (shuttingDown) {
        return;
      }

      shuttingDown = true;
      console.info(`${signal} received. Shutting down gracefully.`);

      const timeout = setTimeout(() => {
        console.error('Forced shutdown');
        process.exit(1);
      }, 10000);

      try {
        await closeServer(server, disconnectDB);
        clearTimeout(timeout);
        process.exit(0);
      } catch {
        clearTimeout(timeout);
        console.error('Graceful shutdown failed');
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
