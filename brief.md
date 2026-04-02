# Grace - Ride Management System (Project Brief)

Grace is a comprehensive ride-booking and management platform designed for seamless coordination between Customers, Drivers, and Administrators.

## 👥 User Roles & Access

### 1. Customer
*   **Booking:** Create ride requests (Cab/Bike) via a mobile-responsive landing page.
*   **Tracking:** View current ride status and driver details.
*   **History:** Access past ride logs and billing information.
*   **Feedback:** Rate and review the experience after trip completion.

### 2. Driver
*   **Ride Management:** Accept assigned rides and manage trip states (Start Ride -> Complete Ride).
*   **Navigation:** View customer pickup and destination locations clearly.
*   **Payment Collection:** 
    *   Initiate payment collection at the end of a ride.
    *   Select **Mode of Payment** (Cash or UPI / GPI).
    *   Confirm payment received to finalize the booking.
*   **Profile:** Manage personal details and vehicle information.

### 3. Administrator
*   **Operations:** Manage all bookings, assign drivers to pending requests, and edit/delete ride data.
*   **Real-time Monitoring:** Receive live socket notifications for new bookings, ride starts, and payments.
*   **Financial Oversight (Daily Bookings):**
    *   **Live Dashboard:** View total collections, total UPI, and total Cash for the current day.
    *   **Driver Summary:** Group bookings by driver to see individual performance and collections.
    *   **Historical Analysis:** Use the built-in **Calendar** to select any past date and view that day's full financial report and trip logs.

---

## 🔄 The Full Flow (End-to-End)

### Step 1: Booking Request (Customer)
The customer enters pickup/drop locations and vehicle type on the Grace home page. A socket notification is instantly sent to the Admin Panel.

### Step 2: Driver Assignment (Admin)
The Admin views the "Pending Requests" tab, selects an available driver, and assigns the ride. The driver receives a notification on their portal.

### Step 3: Ride Execution (Driver)
1.  Driver sees the assigned ride in their "Current Ride" section.
2.  Driver clicks "Start Ride" when picking up the customer.
3.  Driver clicks "Complete Ride" upon reaching the destination.

### Step 4: Billing & Payment (Driver/Admin)
1.  Admin sets the final bill amount (if not automated).
2.  Driver sees the amount and confirms it with the customer.
3.  Driver selects the payment method (**Cash** or **UPI**) and clicks "Payment Received."
4.  **Real-time Update:** The Admin Panel's "Daily Bookings" summary updates instantly to include this amount.

### Step 5: Completion & Feedback
The ride moves to the customer's history. The customer can then submit a rating and review, which is visible to the Admin in the "Booking Details."

---

## 🛠 Tech Stack Details
*   **Frontend:** Angular (Standalone Components), Tailwind CSS, Lucide Icons.
*   **Backend:** Node.js, Express, MongoDB (Mongoose).
*   **Communication:** Socket.IO for real-time live updates across all panels.
*   **State Management:** Reactive services with RxJS.
