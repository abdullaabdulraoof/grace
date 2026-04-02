import Notification from '../models/Notification.js';

// Get notifications for the logged-in user
export const getNotifications = async (req, res) => {
    try {
        const { id, role } = req.user; // from authMiddleware

        // Query: 
        // If role is 'admin', get all notifications with role='admin'.
        // If 'driver' or 'customer', get notifications with matching role AND recipient=id.
        let query = { role };

        if (role !== 'admin') {
            query.recipient = id;
        }

        const notifications = await Notification.find(query)
            .sort({ createdAt: -1 }) // Newest first
            .limit(50); // Limit to last 50 to avoid overload

        const unreadCount = await Notification.countDocuments({ ...query, isRead: false });

        res.status(200).json({
            notifications,
            unreadCount
        });
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Mark a single notification as read
export const markAsRead = async (req, res) => {
    try {
        const { id } = req.params; // Notification ID
        const userId = req.user.id;
        const userRole = req.user.role;

        const notification = await Notification.findById(id);
        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        // Security check: ensure user owns this notification
        if (userRole !== 'admin') {
            if (notification.recipient && notification.recipient.toString() !== userId) {
                return res.status(403).json({ message: 'Unauthorized' });
            }
        }

        notification.isRead = true;
        await notification.save();

        res.status(200).json({ message: 'Marked as read', notification });
    } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Mark all as read
export const markAllAsRead = async (req, res) => {
    try {
        const { id, role } = req.user;

        let query = { role, isRead: false };
        if (role !== 'admin') {
            query.recipient = id;
        }

        await Notification.updateMany(query, { $set: { isRead: true } });

        res.status(200).json({ message: 'All marked as read' });
    } catch (error) {
        console.error('Error marking all as read:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
