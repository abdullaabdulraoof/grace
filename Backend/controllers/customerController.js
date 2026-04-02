import Customer from '../models/Customer.js';
import Booking from '../models/Booking.js';
import Driver from '../models/Driver.js';
import Review from '../models/Review.js';
import { generateToken } from '../utils/tokenUtils.js';
import { getIO } from '../socket.js';
import { sendNotification } from '../utils/notificationService.js';
import { normalizeTo10Digits } from '../utils/formatPhoneNumber.js';

// Create customer (public - for home page booking)
export const createCustomerPublic = async (req, res) => {
    try {
        const { name, age, contact, pickup, pickupLink, destination, vehicle, vehicleType, transmission, date, time } = req.body;

        const normalizedContact = normalizeTo10Digits(contact);
        if (!normalizedContact) return res.status(400).json({ message: 'Invalid contact number' });

        // Check if customer already exists
        let customer = await Customer.findOne({ contact: normalizedContact });
        let isNewCustomer = false;

        if (customer) {
            // Update existing customer details with latest info
            customer.name = name || customer.name;
            customer.age = age || customer.age;
            customer.pickup = pickup || customer.pickup;
            customer.pickupLink = pickupLink || customer.pickupLink;
            customer.destination = destination || customer.destination;
            customer.vehicle = vehicle || customer.vehicle;
            customer.vehicleType = vehicleType || customer.vehicleType;
            customer.transmission = transmission || customer.transmission;

            await customer.save();
        } else {
            // Create new customer
            isNewCustomer = true;
            customer = new Customer({
                name,
                age,
                contact: normalizedContact,
                pickup,
                pickupLink,
                destination,
                vehicle,
                vehicleType,
                transmission
            });

            await customer.save();
        }

        // Create booking request (without driver assignment)
        const booking = new Booking({
            customer: customer._id,
            customerName: customer.name,
            customerContact: customer.contact,
            date: date || new Date().toISOString().split('T')[0], // Default to today if not provided
            time: time || '09:00', // Default time
            pickupLocation: pickup,
            pickupLink: pickupLink || '',
            destinationLocation: destination,
            tripType: 'local',
            vehicleType: vehicleType || 'Sedan',
            vehicle: vehicle || '',
            status: 'Pending', // Pending until admin assigns driver
            driver: null // No driver assigned yet
        });

        await booking.save();

        // Emit socket notification to admin
        try {
            const io = getIO();

            if (isNewCustomer) {
                await sendNotification({
                    role: 'admin',
                    type: 'new_booking_request',
                    message: `New Booking Request: ${customer.name}`,
                    data: {
                        customerId: customer._id,
                        customerName: customer.name,
                        contact: customer.contact,
                        pickup,
                        pickupLink: pickupLink || '',
                        destination,
                        bookingId: booking._id,
                        date: date,
                        time: time
                    }
                });
            } else {
                await sendNotification({
                    role: 'admin',
                    type: 'new_booking_request',
                    message: `New Booking Request: ${customer.name}`,
                    data: {
                        customerId: customer._id,
                        customerName: customer.name,
                        contact: customer.contact,
                        pickup,
                        pickupLink: pickupLink || '',
                        destination,
                        bookingId: booking._id,
                        date: date,
                        time: time
                    }
                });
            }

            // ✅ Also notify customer that request is received via WhatsApp
            await sendNotification({
                recipientId: customer._id,
                role: 'customer',
                type: 'booking_received',
                message: `Booking request received! We are assigning a driver for you.`,
                data: {
                    bookingId: booking._id,
                    customerName: customer.name,
                    customerContact: customer.contact,
                    pickup: pickup,
                    pickupLink: pickupLink || '',
                    destination: destination
                }
            });
        } catch (socketError) {
            console.error('Socket notification error:', socketError);
        }

        res.status(isNewCustomer ? 201 : 200).json({
            customer,
            booking,
            message: 'Booking request submitted successfully. Admin will assign a driver soon.'
        });
    } catch (error) {
        console.error('Error creating customer:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get customer by phone
export const getCustomerByPhone = async (req, res) => {
    try {
        const { phone } = req.params;
        const normalizedPhone = normalizeTo10Digits(phone);
        const customer = await Customer.findOne({ contact: normalizedPhone });

        if (!customer) {
            return res.status(404).json({ message: 'Customer not found' });
        }

        res.status(200).json(customer);
    } catch (error) {
        console.error('Error fetching customer:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Request Login OTP
export const requestLoginOtp = async (req, res) => {
    try {
        const { phone } = req.body;
        const normalizedPhone = normalizeTo10Digits(phone);
        console.log('[OTP] Request for:', normalizedPhone, '(original:', phone, ')');

        if (!normalizedPhone) {
            return res.status(400).json({ message: 'Phone number is required' });
        }

        const customer = await Customer.findOne({ contact: normalizedPhone });

        if (!customer) {
            console.warn('[OTP] No customer found for:', normalizedPhone);
            return res.status(404).json({ message: 'No account found with this number. Please book a ride first.' });
        }

        // Generate 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        console.log('[OTP] Generated:', otp, 'for', phone);

        // Save OTP and expiry (10 minutes)
        customer.loginOtp = otp;
        customer.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
        await customer.save();
        console.log('[OTP] Saved to DB');

        // Send OTP via WhatsApp
        await sendNotification({
            recipientId: customer._id,
            role: 'customer',
            type: 'otp_verification',
            message: `Your login OTP is ${otp}`,
            data: {
                contact: customer.contact,
                otp: otp
            }
        });
        console.log('[OTP] WhatsApp notification triggered');

        res.status(200).json({ message: 'OTP sent successfully', demoOtp: otp }); // demoOtp for testing/dev
    } catch (error) {
        console.error('[OTP] Error requesting OTP:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Customer login with OTP verification
// export const customerLoginWithOtp = async (req, res) => {
//     try {
//         const { phone, otp } = req.body;

//         if (!phone || !otp) {
//             return res.status(400).json({ message: 'Phone number and OTP are required' });
//         }

//         // Find customer by phone
//         const customer = await Customer.findOne({ contact: phone });

//         if (!customer) {
//             return res.status(404).json({ message: 'Customer not found. Please book a ride first.' });
//         }

//         // In a real application, you would verify the OTP here
//         // For now, we'll accept any 6-digit OTP as valid (demo mode)
//         // In production, verify against stored OTP in database/cache
//         if (!otp || otp.length !== 6) {
//             return res.status(400).json({ message: 'Invalid OTP format' });
//         }

//         // Generate JWT token for customer
//         const token = generateToken({ id: customer._id, role: 'customer' });

//         // Return customer data and token
//         res.status(200).json({
//             message: 'Login successful',
//             token,
//             customer: {
//                 _id: customer._id,
//                 name: customer.name,
//                 contact: customer.contact,
//                 age: customer.age
//             }
//         });
//     } catch (error) {
//         console.error('Error in customer login:', error);
//         res.status(500).json({ message: 'Server error', error: error.message });
//     }
// };

// Customer login with OTP verification
export const customerLoginWithOtp = async (req, res) => {
    try {
        const { phone, otp } = req.body;
        const normalizedPhone = normalizeTo10Digits(phone);

        if (!normalizedPhone || !otp) {
            return res.status(400).json({ message: 'Phone number and OTP are required' });
        }

        // Find customer by phone
        const customer = await Customer.findOne({ contact: normalizedPhone });

        if (!customer) {
            return res.status(404).json({ message: 'Customer not found. Please book a ride first.' });
        }

        // Verify OTP logic
        if (!customer.loginOtp || customer.loginOtp !== otp) {
            return res.status(400).json({ message: 'Invalid OTP' });
        }

        if (customer.otpExpires < new Date()) {
            return res.status(400).json({ message: 'OTP expired' });
        }

        // Clear OTP after successful login
        customer.loginOtp = null;
        customer.otpExpires = null;
        await customer.save();

        // Generate JWT token
        const token = generateToken({ id: customer._id, role: 'customer' });

        res.status(200).json({
            token,
            customer: {
                _id: customer._id,
                name: customer.name,
                contact: customer.contact
            },
            userType: "customer"
        });

    } catch (error) {
        console.error('Error in customer login:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};


// Get customer bookings
// Get customer bookings
export const getCustomerBookings = async (req, res) => {
    try {
        const { customerId } = req.params;
        const bookings = await Booking.find({ customer: customerId })
            .populate('driver', 'name contact _id')
            .sort({ createdAt: -1 })
            .lean(); // Use lean() to get plain JS objects

        // Fetch all reviews by this customer to identify which bookings have been rated
        const reviews = await Review.find({ customer: customerId }).select('booking');
        const reviewedBookingIds = new Set(reviews.map(r => r.booking.toString()));

        // Add hasReview flag to each booking
        const bookingsWithReviewStatus = bookings.map(booking => ({
            ...booking,
            hasReview: reviewedBookingIds.has(booking._id.toString())
        }));

        res.status(200).json(bookingsWithReviewStatus);
    } catch (error) {
        console.error('Error fetching bookings:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get customer reviews
export const getCustomerReviews = async (req, res) => {
    try {
        const { customerId } = req.params;
        const reviews = await Review.find({ customer: customerId })
            .populate('driver', 'name')
            .sort({ createdAt: -1 });

        res.status(200).json(reviews);
    } catch (error) {
        console.error('Error fetching customer reviews:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Submit feedback
export const submitFeedback = async (req, res) => {
    try {
        const { bookingId, rating, comment, customerId } = req.body;

        // Verify Booking exists and is completed
        const booking = await Booking.findOne({
            _id: bookingId,
            customer: customerId,
            status: 'Completed'
        });

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found or not completed' });
        }

        // Check if review already exists
        const existingReview = await Review.findOne({ booking: bookingId });
        if (existingReview) {
            return res.status(400).json({ message: 'Review already exists for this booking' });
        }

        // Create Review
        const newReview = new Review({
            booking: bookingId,
            customer: customerId,
            driver: booking.driver, // Use driver from booking
            rating,
            comment
        });

        await newReview.save();

        res.status(201).json({ message: 'Feedback submitted successfully', review: newReview });

    } catch (error) {
        console.error('Error submitting feedback:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get driver profile (public - for customers to view assigned driver)
export const getDriverProfile = async (req, res) => {
    try {
        const { driverId } = req.params;

        if (!driverId) {
            return res.status(400).json({ message: 'Driver ID is required' });
        }

        // Find driver and exclude sensitive information
        const driver = await Driver.findById(driverId).select('-password -createdBy');

        if (!driver) {
            return res.status(404).json({ message: 'Driver not found' });
        }

        // Return driver profile (without password)
        res.status(200).json({
            driver: {
                _id: driver._id,
                name: driver.name,
                contact: driver.contact,
                email: driver.email,
                address: driver.address,
                photo: driver.photo,
                aadharNumber: driver.aadharNumber,
                aadharImage: driver.aadharImage,
                licenseNumber: driver.licenseNumber,
                licenseImage: driver.licenseImage,
                policeClearanceImage: driver.policeClearanceImage,
                status: driver.status
            }
        });
    } catch (error) {
        console.error('Error fetching driver profile:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Update customer profile
export const updateCustomer = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, age, email } = req.body;

        const customer = await Customer.findById(id);

        if (!customer) {
            return res.status(404).json({ message: 'Customer not found' });
        }

        // Update fields
        if (name) customer.name = name;
        if (age) customer.age = age;
        if (email) customer.email = email;

        await customer.save();

        res.status(200).json({
            message: 'Profile updated successfully',
            customer: {
                _id: customer._id,
                name: customer.name,
                contact: customer.contact,
                age: customer.age,
                email: customer.email
            }
        });
    } catch (error) {
        console.error('Error updating customer:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
