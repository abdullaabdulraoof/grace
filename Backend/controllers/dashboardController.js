// controllers/dashboardController.js
import Driver from '../models/Driver.js';
import Customer from '../models/Customer.js';
import Booking from '../models/Booking.js';

// Get dashboard statistics
export const getDashboardStats = async (req, res) => {
  try {
    // Get counts
    const totalDrivers = await Driver.countDocuments();
    const totalCustomers = await Customer.countDocuments();
    const totalBookings = await Booking.countDocuments();
    
    // Get booking stats by status
    const pendingBookings = await Booking.countDocuments({ status: 'Pending' });
    const startedBookings = await Booking.countDocuments({ status: 'Started' });
    const completedBookings = await Booking.countDocuments({ status: 'Completed' });
    const canceledBookings = await Booking.countDocuments({ status: 'Canceled' });

    // Active bookings = Pending + Started
    const activeBookings = pendingBookings + startedBookings;

    // Get today's bookings
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayBookings = await Booking.countDocuments({
      createdAt: { $gte: today }
    });

    // Get recent bookings (last 5)
    const recentBookings = await Booking.find()
      .populate('driver', 'name')
      .populate('customer', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    // Format recent bookings for frontend
    const formattedBookings = recentBookings.map(booking => ({
      _id: booking._id,
      customerName: booking.customerName,
      driverName: booking.driver?.name || 'Not Assigned',
      pickupLocation: booking.pickupLocation,
      destinationLocation: booking.destinationLocation,
      date: booking.date,
      time: booking.time,
      status: booking.status,
      createdAt: booking.createdAt
    }));

    res.status(200).json({
      stats: {
        totalDrivers,
        totalCustomers,
        totalBookings,
        activeBookings,
        completedBookings,
        canceledBookings,
        pendingBookings,
        todayBookings
      },
      recentBookings: formattedBookings
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard stats', error: error.message });
  }
};

