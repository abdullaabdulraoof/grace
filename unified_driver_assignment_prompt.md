# Driver Assignment Logic – Unified Date & Time Based System

## CONTEXT
This document describes a complete, production-ready logic for implementing a Driver Management System
that works for both local and long-distance rides using date and time as the only rule.

There is NO separation between local and long-distance rides.

---

## CORE PRINCIPLE
Date + Time is the single source of truth.

A driver can be assigned to a ride only if there is no time overlap with their existing rides.

Booking order does NOT matter.

---

## DATA MODELS

### Driver
```json
{
  "driverId": "D1",
  "status": "available | busy",
  "assignedRides": []
}
```

### Ride
```json
{
  "rideId": "R1",
  "customerId": "C1",
  "driverId": null,
  "startDateTime": "2026-01-05T10:00",
  "expectedEndDateTime": "2026-01-05T14:00",
  "actualEndDateTime": null,
  "status": "pending | active | completed"
}
```

---

## END TIME RULES

End Time is OPTIONAL.
If provided, it is used for scheduling.
If not provided, the driver is blocked until ride completion.

If expectedEndDateTime is NULL:
Driver is BUSY until driver clicks Ride Completed.

---

## OVERLAP CHECK LOGIC

Two rides overlap if:
(new.start < existing.end) AND (new.end > existing.start)

Special case:
If existing.expectedEndDateTime is NULL → ALWAYS overlap.

---

## DRIVER ASSIGNMENT ALGORITHM

Step 1: Sort Drivers by least assigned rides and earliest last ride end time.

Step 2: Check availability against all assigned rides.

Step 3: Assign first available driver and lock the time window.

Step 4: If no driver is available, waitlist the ride.

---

## OUT-OF-ORDER BOOKINGS

Booking order is ignored.
Calendar-based overlap checks are used.

Example:
Ride booked for Jan 5 first.
Later ride booked for Jan 3.
No conflict → allowed.

---

## SAME DAY MULTI-CUSTOMER EXAMPLE

C1: 11:30 – 12:30
C2: 12:00 – 16:00
C3: 13:00 – 15:00
C4: 16:30 – 17:30

Drivers: A, B

Assignments:
C1 → A
C2 → B
C3 → A
C4 → A

---

## LONG DISTANCE RIDES

Handled using the same logic.
Optional buffer time may be added after ride completion.

driverAvailableAt = actualEndTime + bufferHours

---

## RIDE COMPLETION FLOW

On completion:
Save actualEndDateTime.
Unlock driver.
Recalculate availability.
Assign waiting rides.

---

## AUTOMATION VS ADMIN

System suggests drivers.
Admin confirms assignment.

---

## SYSTEM STATES

pending – not assigned
active – driver busy
completed – driver free

---

## GOLDEN RULE

A driver can be assigned if and only if no existing ride overlaps the new ride time window.
