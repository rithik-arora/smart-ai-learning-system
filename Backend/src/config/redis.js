import dotenv from "dotenv";
dotenv.config();

import { createClient } from 'redis';

const host = process.env.REDIS_HOST || 'redis-17964.c92.us-east-1-3.ec2.cloud.redislabs.com';
const port = parseInt(process.env.REDIS_PORT, 10) || 17964;
const password = process.env.REDIS_PASSWORD;

const redisClient = createClient({
    username: 'default',
    password: password,
    socket: {
        host: host,
        port: port,
        connectTimeout: 5000,
        reconnectStrategy: (retries) => {
            // Stop after 3 attempts so connect() rejects cleanly and doesn't hang server startup
            if (retries >= 3) {
                return false;
            }
            return Math.min(retries * 200, 1000);
        }
    }
});

// IMPORTANT: Always attach error handler immediately to prevent unhandled EventEmitter exceptions
redisClient.on('error', (err) => {
    // Log warning without crashing the Node.js process
    console.warn('⚠️ Redis error:', err.message);
});

redisClient.on('connect', () => {
    console.log('✅ Redis Connected');
});

export { redisClient };
