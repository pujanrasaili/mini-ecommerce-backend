import dns from 'dns';
import dotenv from 'dotenv';
import app from './app.js';
import connectDB from './config/database.js';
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
      console.log(`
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
    const shutdown = async (signal) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);

      server.close(async () => {
        console.log('HTTP server closed');
        process.exit(0);
      });

      // Force close after 10 seconds
      setTimeout(() => {
        console.error('Forced shutdown');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
