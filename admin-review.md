# Admin Review Management

This document outlines the review management features available in the Admin Portal of the Grace application.

## Overview

The Admin Portal allows administrators to view and manage customer reviews for completed rides. This helps in maintaining service quality and addressing any issues flagged by customers.

## Viewing Reviews

Reviews are associated with specific bookings. To view a review:

1.  Navigate to the **Bookings** section in the admin dashboard.
2.  Locate a booking with a status of **Completed**.
3.  Click on the **View Details** (eye icon) button for that booking.
4.  In the **Booking Details** modal, scroll down to the **Customer Review** section.
    *   This section will only appear if the customer has submitted a review for the ride.
    *   It displays the star rating (1-5) and the customer's comment.

## Deleting Reviews

Administrators have the authority to delete reviews if they are deemed inappropriate, irrelevant, or violate content policies.

1.  Open the **Booking Details** modal for the booking containing the review.
2.  In the **Customer Review** section, look for the **Trash** icon (🗑️) in the top-right corner of the review header.
3.  Click the **Trash** icon.
4.  A confirmation dialog will appear asking: *"Are you sure you want to delete this review?"*
5.  Click **OK** to confirm deletion.
6.  The review will be permanently removed, and a success message will appear ("Review deleted successfully").

## Technical Details

### Backend Endpoints

*   **GET** `/api/v1/reviews/booking/:bookingId`: Fetches the review for a specific booking.
*   **DELETE** `/api/v1/reviews/:id`: Deletes a specific review by its ID. Requires Admin authentication.

### Frontend Components

*   `ViewBookingDetailsComponent`: Handles the display of booking details and the review section.
*   `ReviewService`: Manages API communication for fetching and deleting reviews.

## Security

*   Review deletion is protected by authentication tokens.
*   Only authorized users (Admins) should have access to the delete functionality.
