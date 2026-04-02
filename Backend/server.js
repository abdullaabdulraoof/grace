import express from 'express';
import dotenv from 'dotenv';
import http from 'http';
import connectDB from './config/db.js';
import { seedAdmin } from './seedAdmin.js';
import authRoutes from './routes/v1/authRoutes.js';
import cors from 'cors'
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { initSocket } from './socket.js';
import whatsappService from './services/whatsappService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
connectDB();

const app = express();
const server = http.createServer(app);

app.use(express.json());

const allowedOrigins = [
    'https://grace.carvingsoft.com',
    'https://www.grace.carvingsoft.com',
    'http://localhost:4200',
    'http://localhost:5000',
    'http://127.0.0.1:4200',
    'http://192.168.0.36:4200',
    'http://192.168.0.38:4200',
    'http://192.168.1.5:4200', // Common local IP
];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ message: err.message });
    } else if (err) {
        return res.status(400).json({ message: err.message });
    }
    next();
});


// Versioned routes
import adminRoutes from './routes/v1/adminRoutes.js';
import driverRoutes from './routes/v1/driverRoutes.js';
import bookingRoutes from './routes/v1/bookingRoutes.js';
import customerRoutes from './routes/v1/customerRoutes.js';
import passwordRoutes from './routes/v1/passwordRoutes.js';
import dashboardRoutes from './routes/v1/dashboardRoutes.js';
import reviewRoutes from './routes/v1/reviewRoutes.js';
import notificationRoutes from './routes/v1/notificationRoutes.js';
import whatsappRoutes from './routes/v1/whatsappRoutes.js';

app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/driver', driverRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/customer', customerRoutes);
app.use('/api/v1/password', passwordRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/whatsapp', whatsappRoutes);


// Initialize Socket.io
const io = initSocket(server);

// Initialize WhatsApp (Baileys)
whatsappService.initialize(io).catch(err => {
    console.error('Failed to initialize WhatsApp:', err);
});

// Seed admin on server start
seedAdmin();

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

