import Notification from '../models/Notification.js';
import { getIO } from '../socket.js';
import whatsappService from '../services/whatsappService.js';

/**
 * Create a persistent notification and emit it via Socket.IO
 * @param {Object} params
 * @param {string} params.recipientId - ID of recipient (optional for admin)
 * @param {string} params.role - 'admin', 'driver', 'customer'
 * @param {string} params.type - Notification type
 * @param {string} params.message - Notification message
 * @param {Object} params.data - Additional data
 */
export const sendNotification = async ({ recipientId, role, type, message, data }) => {
    try {
        // 1. Save to MongoDB
        const notification = new Notification({
            recipient: recipientId || null,
            role,
            type,
            message,
            data
        });
        await notification.save();

        // 2. Emit via Socket.IO
        const io = getIO();

        // Determine room based on role
        let room;
        if (role === 'admin') {
            room = 'admin';
        } else if (role === 'driver') {
            room = `driver_${recipientId}`;
        } else if (role === 'customer') {
            room = `customer_${recipientId}`;
        }

        if (room) {
            // Emitting the full notification object including _id
            // The event name logic: 'notification:admin', 'notification:driver', 'notification:customer'
            // To match existing frontend listeners, we might need to adapt the event name 
            // OR update frontend to listen to a generic 'notification' event.
            // Based on previous code:
            // io.to('admin').emit('notification:admin', ...)
            // io.to(`driver_${driverId}`).emit('notification:driver', ...)

            const eventName = `notification:${role}`;

            // Construct payload compatible with existing frontend listeners but adding notificationId
            const payload = {
                _id: notification._id,
                type,
                message,
                data,
                timestamp: notification.createdAt,
                isRead: false
            };

            io.to(room).emit(eventName, payload);

            // ✅ Always notify Admin room for real-time dashboard updates (if not already sent to admin)
            if (role !== 'admin') {
                io.to('admin').emit('notification:admin', payload);
            }

            console.log(`[Notification] Sent to ${room} ${role !== 'admin' ? 'and admin' : ''}: ${message}`);

            // 3. Optional WhatsApp Integration
            // Determine the target number for WhatsApp
            let waNumber = null;
            let waMessage = null;

            // Define Admin number (Primary monitor)
            const adminNumber = '919830500732'; // From instructions/context

            // Format specific messages based on type
            switch (type) {
                case 'new_booking_request':
                    // Admin gets new booking alerts
                    waNumber = adminNumber;
                    waMessage = `🔔 *New Ride Request Received*\n\n👤 *Customer:* ${data.customerName}\n📞 *Contact:* ${data.contact || data.customerContact}\n📍 *Pickup:* ${data.pickup}\n🏁 *Destination:* ${data.destination}\n📅 *Date:* ${new Date(data.date).toLocaleDateString()}\n⏰ *Time:* ${data.time}`;

                    if (data.pickupLink) {
                        waMessage += `\n🗺️ *Map Link:* ${data.pickupLink}`;
                    }

                    waMessage += `\n\n_Please assign a driver via Admin Panel._`;
                    break;

                case 'booking_confirmed':
                    // Customer gets confirmation with driver details
                    waNumber = data.customerContact || data.contact;
                    waMessage = `✅ *Booking Confirmed!*\n\nHello *${data.customerName || 'Customer'}*, your ride with *Grace* has been confirmed.\n\n🚗 *Driver:* ${data.driverName}\n📞 *Contact Driver:* ${data.driverContact}\n📍 *Vehicle:* ${data.vehicle || 'Assigned'}\n\n_Our driver will reach your pickup point at the scheduled time (${data.time})._`;
                    break;

                case 'booking_assigned':
                    // Driver gets assignment details
                    waNumber = data.driverContact || data.contact;
                    waMessage = `🚗 *New Trip Assigned*\n\nHello *${data.driverName || 'Driver'}*, a new trip has been assigned to you.\n\n👤 *Customer:* ${data.customerName}\n📍 *Pickup:* ${data.pickupLocation}\n🏁 *Destination:* ${data.destinationLocation}\n📅 *Date:* ${new Date(data.date).toLocaleDateString()}\n⏰ *Time:* ${data.time}`;

                    if (data.pickupLink) {
                        waMessage += `\n\n🗺️ *Pickup Map Link:* ${data.pickupLink}`;
                    }

                    waMessage += `\n\n_Please open your Grace Driver Panel to view full details and contact the customer._`;
                    break;

                case 'ride_started':
                    // Customer gets "Ride Started" alert
                    waNumber = data.customerContact || data.contact;
                    if (waNumber) {
                        waMessage = `🚀 *Ride Started*\n\nYour trip with *Grace* has officially started. Have a safe journey!\n\n📍 *Pickup:* ${data.pickupLocation || 'In progress'}`;
                    }
                    break;

                case 'ride_completed':
                    // Customer gets completion summary
                    waNumber = data.customerContact || data.contact;
                    if (waNumber) {
                        waMessage = `🏁 *Ride Completed*\n\nThank you for riding with *Grace*!\n\n💰 *Total Amount:* _Total amount will be added soon by the admin_\n🛣️ *Total Dist:* ${data.totalDistance || '-'} km\n⏱️ *Duration:* ${data.totalTimeTaken || '-'}\n\n_We will notify you once the final bill is generated._`;
                    }
                    break;

                case 'ride_cancelled':
                case 'booking_cancelled':
                    if (role === 'driver') {
                        waNumber = data.driverContact || data.contact;
                        waMessage = `❌ *Trip Cancelled*\n\nAttention *${data.driverName || 'Driver'}*, the trip for *${data.customerName || 'Customer'}* scheduled for *${data.time || 'scheduled time'}* has been **CANCELLED**.\n\n_Reason: ${data.reason || 'As per request.'}_\n\n_You are now available for new assignments._`;
                    } else {
                        waNumber = data.customerContact || data.contact;
                        waMessage = `❌ *Ride Cancelled*\n\nThe booking for *${data.customerName || 'the trip'}* has been cancelled.\n\n_Reason: ${data.reason || 'As per request.'}_`;
                    }
                    break;

                case 'bill_updated':
                    if (role === 'driver') {
                        waNumber = data.driverContact || data.contact;
                        waMessage = `💳 *Trip Bill Finalized*\n\nThe final bill for your trip with *${data.customerName || 'Customer'}* has been updated by the Admin.\n\n💰 *Total Bill:* ₹${data.amount}\n\n_Please ensure you collect this amount from the customer if you haven't already._`;
                    } else {
                        // Customer gets "Amount Pending"
                        waNumber = data.customerContact || data.contact;
                        waMessage = `💳 *Payment Pending*\n\nYour trip bill with *Grace* has been generated.\n\n💰 *Pending Amount:* ₹${data.amount}\n\n_Please pay the amount to the driver via Cash or UPI._`;
                    }
                    break;

                case 'payment_success':
                    if (role === 'driver') {
                        waNumber = data.driverContact || data.contact;
                        waMessage = `✅ *Payment Confirmed*\n\nExcellent! Your trip with *${data.customerName || 'Customer'}* has been successfully paid.\n\n💰 *Amount:* ₹${data.amount}\n💳 *Method:* ${data.paymentMode || 'Paid'}\n\n_Great job on completing another ride!_`;
                    } else {
                        // Customer gets "Payment Received"
                        waNumber = data.customerContact || data.contact;
                        waMessage = `✅ *Payment Received*\n\nThank you! We have received your payment of *₹${data.amount}*.\n\n_We hope to see you again soon!_`;
                    }
                    break;

                case 'review_submitted':
                    // Driver gets rating alert
                    waNumber = data.driverContact || data.contact;
                    if (waNumber) {
                        waMessage = `🌟 *New Customer Rating*\n\nWell done! You just received a *${data.rating}-star* rating for your recent trip.\n\n💬 *Feedback:* "${data.comment || 'No comment'}"\n\n_Maintenance of high ratings ensures you get more premium booking requests!_`;
                    }
                    break;

                case 'ride_reminder':
                    // Template 6: Schedule Reminder
                    waNumber = data.driverContact || data.contact;
                    waMessage = `⏰ *Upcoming Trip Reminder*\n\nFriendly reminder: You have a pickup for *${data.customerName || 'Customer'}* in ${data.minutes || '30'} minutes.\n\n📍 *Location:* ${data.pickupLocation}\n\n_Please ensure you are on your way and your vehicle is ready._`;
                    break;

                case 'daily_summary':
                    // Template 7: Daily Summary
                    waNumber = data.driverContact || data.contact;
                    waMessage = `📊 *Your Daily Summary*\n\nSummary for *${data.date || 'Today'}*:\n🛣️ *Total Trips:* ${data.count}\n🏁 *Total KMs:* ${data.totalKms} km\n💰 *Total Earnings:* ₹${data.totalEarnings}\n\n_Thank you for being a part of Grace. Rest well and drive safe tomorrow!_`;
                    break;

                case 'booking_received':
                    // Initial confirmation that we took the request
                    waNumber = data.customerContact || data.contact;
                    waMessage = `🙏 *Request Received*\n\nHello *${data.customerName || 'Customer'}*, we have received your ride request from *${data.pickup}* to *${data.destination}*.\n\n_We are currently assigning the best driver for you. Please stay tuned!_`;
                    break;

                case 'otp_verification':
                    // Scenario: Login or Booking OTP
                    waNumber = data.contact;
                    waMessage = `🔐 *Grace Verification Code*\n\nYour OTP is: *${data.otp}*\n\n_Do not share this code with anyone._`;
                    break;
            }

            // Execute sending if we have a number and messsage
            if (waNumber && waMessage) {
                await whatsappService.sendMessage(waNumber, waMessage);
            }
        }

        return notification;

    } catch (error) {
        console.error('[Notification] Error sending notification:', error);
        // We don't throw here to avoid failing the main transaction (e.g. booking creation)
        // just because notification failed.
    }
};
