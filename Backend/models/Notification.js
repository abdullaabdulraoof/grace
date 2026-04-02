import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        required: false // Can be null for 'admin' broadcast if we don't have a specific admin ID
    },
    role: {
        type: String,
        enum: ['admin', 'driver', 'customer'],
        required: true
    },
    type: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    data: {
        type: Object,
        default: {}
    },
    isRead: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

// Index for faster queries
notificationSchema.index({ recipient: 1, role: 1, isRead: 1 });
notificationSchema.index({ role: 1, isRead: 1 }); // For admin global notifications
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 259200 }); // Expire after 3 days (3 * 24 * 60 * 60)

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
