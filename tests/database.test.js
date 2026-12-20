import {
  describe, it, expect, jest, afterEach,
} from '@jest/globals';

import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/database.js';
import { closeServer } from '../src/utils/shutdown.js';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Database lifecycle', () => {
  it('returns an established database connection', async () => {
    const connection = {
      connection: { host: 'test-host' },
    };

    const connect = jest.spyOn(mongoose, 'connect')
      .mockResolvedValue(connection);

    const result = await connectDB('mongodb://test-host/test');

    expect(result).toBe(connection);
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it('propagates connection failures', async () => {
    jest.spyOn(mongoose, 'connect')
      .mockRejectedValue(new Error('Unavailable'));

    await expect(connectDB('mongodb://test-host/test'))
      .rejects.toThrow('Database connection failed');
  });

  it('disconnects the database', async () => {
    const disconnect = jest.spyOn(mongoose, 'disconnect')
      .mockResolvedValue(undefined);

    await disconnectDB();

    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('closes HTTP before disconnecting the database', async () => {
    const calls = [];

    const server = {
      close: callback => {
        calls.push('http');
        callback();
      },
    };

    const disconnect = jest.fn(async () => {
      calls.push('database');
    });

    await closeServer(server, disconnect);

    expect(calls).toEqual(['http', 'database']);
  });

  it('attempts database cleanup if HTTP shutdown fails', async () => {
    const server = {
      close: callback => callback(new Error('Shutdown failed')),
    };

    const disconnect = jest.fn().mockResolvedValue(undefined);

    await expect(closeServer(server, disconnect))
      .rejects.toThrow('Shutdown failed');

    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
