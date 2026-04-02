# 🚗 Driver Local Ride Scheduling – Technical Logic

## 🎯 Goal
Implement a **conflict-free driver assignment system** for local rides that allows:
- **Multiple rides per day** for a single driver.
- **Non-blocking assignments**: A driver doing a morning ride should be available for an evening ride.
- **Time-independent booking**: Rides can be booked in any order (e.g., Evening ride booked before Morning ride).

---

## 🧠 Core Rule
> **Availability Check**: A driver is available if the new ride request does **not overlap** with ANY existing active ride on the same day.

---

## 🗂 Data Model (MongoDB)

Uses the existing `Booking` model with the added `expectedTime`.

```javascript
/* Booking Schema Subset */
{
  driver: ObjectId("..."),
  date: ISODate("2025-01-02T00:00:00Z"), // stored as Date
  time: "14:00",          // Start Time (String HH:mm)
  expectedTime: "16:00",  // Expected End Time (String HH:mm)
  status: "Pending" | "Started" | "Completed" | "Cancelled"
}
```

---

## ⏱ Time Calculation Logic

Since we store time as "HH:mm" strings, we must parse them for calculations (especially adding buffers).

### 1. **Effective End Time**
The time when the driver is *actually* free.

```javascript
function getEffectiveEndTime(booking) {
    // 15 minute standard buffer for traffic/cleanup
    const BUFFER_MINUTES = 15; 
    
    // If ride is already completed, use actual completion time (if you track it)
    // Otherwise, use Expected End Time
    const baseTime = booking.expectedTime; 
    
    return addMinutes(baseTime, BUFFER_MINUTES);
}
```

### 2. **Overlap Formula (The "Golden Rule")**
Two time slots `[Start A, End A]` and `[Start B, End B]` overlap if:

```javascript
// Returns TRUE if there is a conflict
function checkOverlap(newStart, newEnd, existingStart, existingEnd) {
    return (newStart < existingEnd) && (newEnd > existingStart);
}
```
*Note: This handles partial overlaps, full enclosures, and identical times.*

---

## � Backend Implementation (Controller Logic)

When Admin attempts to assign a Driver:

```javascript
/* 1. Fetch all existing ACTIVE bookings for this Driver on this Date */
const existingBookings = await Booking.find({
    driver: driverId,
    date: bookingDate,
    status: { $in: ['Pending', 'Started'] },
    _id: { $ne: currentBookingId } // Exclude self if updating
});

/* 2. Calculate New Ride's Window */
const newStart = parseTime(requestedTime); // e.g., 14:00 converted to minutes or comparable
const newEnd = parseTime(requestedExpectedTime); // e.g., 16:00

/* 3. Validate against ALL existing bookings */
for (let booking of existingBookings) {
    const existStart = parseTime(booking.time);
    const existEnd = parseTime(booking.expectedTime) + 15; // +15 min buffer
    
    if (newStart < existEnd && newEnd > existStart) {
        throw new Error(`Conflict! Driver is busy from ${booking.time} to ${booking.expectedTime}`);
    }
}

// ✅ If loop completes without error, ASSIGN driver.
```

---

## � Edge Case Handling

1.  **Overruns (Ride takes longer than expected)**
    *   **Logic**: If a ride status is "Started" and `CurrentTime > ExpectedTime`, the system should flag this.
    *   **Fix**: Admin updates the `expectedTime` of the ongoing active ride to a new future time. The Conflict Check algorithm will immediately block this new extended window for any *new* assignments.

2.  **Outstation Rides**
    *   If `tripType === 'outstation'`, it typically blocks the **entire day** (or multiple days).
    *   **Logic**: If an existing booking is "outstation", `isAvailable = false` for that whole date.

---

## ✅ Summary Checks
1.  **Morning vs Evening**: "09:00-11:00" vs "18:00-19:00" → **No Conflict** (Allowed).
2.  **Back-to-Back**: "10:00-11:00" vs "11:00-12:00" → **Conflict** (due to 15min buffer). Next ride must start at 11:15.
3.  **Encapsulated**: "14:00-15:00" attempting to book inside "13:00-16:00" → **Conflict**.
