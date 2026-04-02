# Grace API Documentation

This documentation covers the REST API endpoints for the Grace backend.

**Base URL**: `http://localhost:5000/api/v1`
**Media Storage**: Cloudinary (Images uploaded via Driver app are stored here and returned as absolute URLs)

## Authentication

### Admin/General Login
*   **Endpoint**: `POST /auth/login`
*   **Description**: Login for Admin users.
*   **Body**:
    ```json
    {
      "username": "admin",
      "password": "password"
    }
    ```
*   **Response**: Returns JWT token and user info.

---

## Admin Management
**Base Path**: `/admin`
**Headers**: `Authorization: Bearer <token>`

### Drivers
*   **Create Driver**: `POST /drivers`
    *   **Body**: Form data including `name`, `contact`, `licenseNumber`, and file uploads (`profilePhoto`, `licenseImage`).
*   **Get All Drivers**: `GET /drivers`
*   **Get Driver by ID**: `GET /drivers/:id`
*   **Update Driver**: `PUT /drivers/:id`
    *   **Body**: Updates to driver fields or files.
*   **Delete Driver**: `DELETE /drivers/:id`

### Customers
*   **Create Customer**: `POST /customers`
    *   **Body**: `name`, `contact`, `email`, etc.
*   **Get All Customers**: `GET /customers`
*   **Get Customer by Phone**: `GET /customers/phone/:phone`
*   **Update Customer**: `PUT /customers/:id`
*   **Delete Customer**: `DELETE /customers/:id`

---

## Dashboard Stats
**Base Path**: `/dashboard`
**Headers**: `Authorization: Bearer <token>`

*   **Get Stats**: `GET /stats`
    *   **Description**: Returns aggregate statistics for the dashboard (e.g., total trips, revenue, active drivers).

---

## Bookings
**Base Path**: `/bookings`

### Calendar
*   **Get Calendar Bookings**: `GET /calendar`
    *   **Params**: `start` (date), `end` (date)
    *   **Headers**: `Authorization: Bearer <token>` (Admin only)

### General Operations
**Headers**: `Authorization: Bearer <token>`
*   **Get All Bookings**: `GET /` (Admin Only)
*   **Get Booking by ID**: `GET /:id` (Admin Only)
*   **Update Booking**: `PUT /:id` (Admin or Customer Owner)
    *   **Description**: Modify booking status/details or Cancel. Accessible by Admin or the Booking Owner (Customer).
    *   **Body**: `status` (e.g., 'Cancelled'), `destinationLocation`, `date`, `time`, etc.
*   **Delete Booking**: `DELETE /:id` (Admin Only)

### Booking Creation (Public/Customer)
*   **Create Booking**: `POST /`
    *   **Headers**: `Authorization: Bearer <token>` (Optional)
    *   **Body**:
        ```json
        {
          "customerId": "...",
          "pickupLocation": "...",
          "destinationLocation": "...",
          "date": "YYYY-MM-DD",
          "time": "HH:mm"
        }
        ```

### Customer specific
*   **Get Customer Bookings**: `GET /customer/:customerId`

---

## Driver Portal
**Base Path**: `/driver`

### Authentication
*   **Driver Login**: `POST /login`
    *   **Body**: `contact`, `password`

### Profile & Operations
**Headers**: `Authorization: Bearer <token>` (Driver token)
*   **Get Profile**: `GET /profile`
*   **Update Profile**: `PUT /profile`
*   **Verify Password**: `POST /verify-password`
*   **Get Assigned Bookings**: `GET /bookings`
*   **Update Booking Status**: `PUT /bookings/:id`
    *   **Description**: Used to Start/End rides and upload Odometer images.
    *   **Body (Multipart Form)**: `status` ('Started', 'Completed'), `startOdometerImage`, `endOdometerImage`.
    *   **Note**: Images are uploaded to Cloudinary. The response `booking` object contains the absolute Cloudinary URLs.

---

## Customer Portal
**Base Path**: `/customer`

### Public / Auth
*   **Register/Create Booking**: `POST /register`
    *   **Description**: Registers a new Customer (or returns existing). If booking details (`pickup`, `date`, etc.) are provided in the body, it also acts as "Book a Ride".
*   **Login (OTP)**: `POST /login`
    *   **Body**: `contact`, `otp`
*   **Check Exist**: `GET /phone/:phone`

### Customer Operations
*   **Get My Bookings**: `GET /bookings/:customerId`
*   **Get My Reviews**: `GET /reviews/:customerId`
*   **Submit Feedback**: `POST /feedback`
    *   **Body**: `bookingId`, `rating`, `comment`
*   **View Driver Profile**: `GET /driver/:driverId`

---

## Password Management
**Base Path**: `/password`

*   **Forgot Password**: `POST /forgot-password`
*   **Verify OTP**: `POST /verify-otp`
*   **Reset Password**: `POST /reset-password`

---

## Reviews
**Base Path**: `/reviews`
**Headers**: `Authorization: Bearer <token>`

*   **Add Review**: `POST /add`
*   **Get Driver Reviews**: `GET /driver/:driverId`
*   **Get Booking Review**: `GET /booking/:bookingId`

---

## Notifications
**Base Path**: `/notifications`
**Headers**: `Authorization: Bearer <token>`

*   **Get Notifications**: `GET /`
*   **Mark as Read**: `PUT /:id/read`
*   **Mark All as Read**: `PUT /read-all`

---

## Data Models (Brief)

### Notification
*   `recipient`: User ID
*   `role`: 'admin' | 'driver' | 'customer'
*   `type`: Event type string (e.g., 'booking_assigned')
*   `message`: String
*   `data`: Mixed (Payload)
*   `isRead`: Boolean
*   `createdAt`: Date

### Booking
*   `customer`: Ref -> Customer
*   `driver`: Ref -> Driver
*   `pickupLocation`: String
*   `destinationLocation`: String
*   `date`: Date
*   `time`: String
*   `status`: 'Pending' | 'Confirmed' | 'Started' | 'Completed' | 'Cancelled'
