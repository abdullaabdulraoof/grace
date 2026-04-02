// socket.js - Socket.io singleton
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import whatsappService from './services/whatsappService.js';

let io;

export const initSocket = (server) => {
    const allowedOrigins = [
        'https://grace.carvingsoft.com',
        'https://www.grace.carvingsoft.com',
        'http://localhost:4200',
        'http://localhost:5000',
        'http://127.0.0.1:4200',
        'http://192.168.0.36:4200',
        'http://192.168.0.38:4200',
        'http://192.168.1.5:4200',
    ];

    io = new Server(server, {
        cors: {
            origin: (origin, callback) => {
                if (!origin || allowedOrigins.includes(origin)) {
                    callback(null, true);
                } else {
                    callback(new Error('Not allowed by CORS'));
                }
            },
            methods: ['GET', 'POST'],
            credentials: true
        }
    });

    // ✅ JWT Authentication Middleware (Optional - warns but allows connection)
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            console.warn('[Socket] ⚠️ Connection attempt without token - allowing anyway');
            socket.userId = null;
            socket.userType = 'guest';
            socket.userName = 'Guest';
            return next(); // ✅ Allow connection even without token
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.userId = decoded.id;
            socket.userType = decoded.role;  // ✅ Changed from userType to role
            socket.userName = decoded.name || decoded.role;  // Use role as fallback

            console.log('[Socket] ✅ Token verified:', {
                userId: decoded.id,
                userType: decoded.role,  // ✅ Changed from userType to role
                name: decoded.name
            });

            next();
        } catch (err) {
            console.error('[Socket] ❌ Token verification failed:', err.message);
            console.warn('[Socket] ⚠️ Allowing connection anyway as guest');
            socket.userId = null;
            socket.userType = 'guest';
            socket.userName = 'Guest';
            next(); // ✅ Allow connection even with invalid token
        }
    });

    io.on('connection', (socket) => {
        console.log('[Socket] ✅ Client connected:', {
            socketId: socket.id,
            userId: socket.userId,
            userType: socket.userType,
            userName: socket.userName,
            timestamp: new Date().toISOString()
        });

        // 🟢 WhatsApp Status Requests
        socket.on('whatsapp:get_status', () => {
            const status = whatsappService.getStatus();
            const qr = whatsappService.getQRCode();

            socket.emit('whatsapp:status', status);
            if (qr) {
                socket.emit('whatsapp:qr', qr);
            }

            console.log('[Socket] 📱 WhatsApp status requested:', {
                socketId: socket.id,
                status: status.status
            });
        });

        // Handle room joining for targeted notifications
        socket.on('join:admin', () => {
            socket.join('admin');

            // ✅ Verify room membership
            const room = io.sockets.adapter.rooms.get('admin');
            const roomSize = room ? room.size : 0;

            console.log('[Socket] 👤 Admin joined:', {
                socketId: socket.id,
                userId: socket.userId,
                userName: socket.userName,
                roomSize: roomSize
            });
        });

        socket.on('join:driver', (driverId) => {
            const roomName = `driver_${driverId}`;
            socket.join(roomName);

            // ✅ Verify room membership
            const room = io.sockets.adapter.rooms.get(roomName);
            const roomSize = room ? room.size : 0;

            console.log('[Socket] 🚗 Driver joined:', {
                socketId: socket.id,
                driverId: driverId,
                userId: socket.userId,
                userName: socket.userName,
                roomName: roomName,
                roomSize: roomSize
            });
        });

        socket.on('join:customer', (customerId) => {
            const roomName = `customer_${customerId}`;
            socket.join(roomName);

            // ✅ Verify room membership
            const room = io.sockets.adapter.rooms.get(roomName);
            const roomSize = room ? room.size : 0;

            console.log('[Socket] 👤 Customer joined:', {
                socketId: socket.id,
                customerId: customerId,
                userId: socket.userId,
                userName: socket.userName,
                roomName: roomName,
                roomSize: roomSize
            });
        });

        socket.on('disconnect', (reason) => {
            console.log('[Socket] ❌ Client disconnected:', {
                socketId: socket.id,
                userId: socket.userId,
                userName: socket.userName,
                reason: reason,
                timestamp: new Date().toISOString()
            });
        });

        socket.on('error', (error) => {
            console.error('[Socket] ⚠️ Socket error:', {
                socketId: socket.id,
                userId: socket.userId,
                error: error.message
            });
        });
    });

    console.log('[Socket] ✅ Socket.IO server initialized');
    return io;
};

export const getIO = () => {
    if (!io) {
        throw new Error('Socket.io not initialized!');
    }
    return io;
};

