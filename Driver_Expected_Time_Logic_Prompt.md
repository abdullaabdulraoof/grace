
# 🚗 Driver Assignment & Expected Time Logic – Implementation Prompt

## 🎯 Objective
Design and implement a **driver management and ride assignment system** that supports:
- Multiple rides per driver per day
- Time-slot based availability
- Expected end time handling
- Real-world overruns and conflict resolution

Inspired by **Uber-style real-time blocking + admin scheduling**.

---

## 🧠 Core Concepts

### Ride Time Model
Each ride MUST include:
- start_time
- expected_end_time OR expected_duration
- actual_end_time (nullable)
- buffer_time (recommended)

```json
{
  "ride_id": "R101",
  "driver_id": "D12",
  "date": "2025-01-02",
  "start_time": "14:00",
  "expected_end_time": "16:00",
  "actual_end_time": null,
  "buffer_minutes": 15,
  "status": "SCHEDULED"
}
```

---

### Effective End Time Rule

```
effective_end_time =
actual_end_time ?? (expected_end_time + buffer_minutes)
```

All conflict checks MUST use effective_end_time.

---

### Conflict Detection Logic

```
IF new_start < existing_end
AND new_end > existing_start
→ CONFLICT
```

---

### Assignment Flow

1. Admin selects ride
2. Fetch ACTIVE drivers
3. Check conflicts per driver
4. Assign first available driver
5. Save assignment

---

### Overrun Handling

If current_time > expected_end_time AND ride still IN_PROGRESS:
- Mark OVERRUN
- Extend block dynamically
- Notify admin if needed

---

### Status Flow

```
SCHEDULED → IN_PROGRESS → COMPLETED
```
Conflict:
```
SCHEDULED → CONFLICT → REASSIGNED / DELAYED
```

---

## Golden Rules

- Expected time is planning only
- Actual time overrides everything
- Never block full day
- Always work with time windows

---

## Expected Output

- DB schema
- Backend APIs
- Conflict logic
- Admin UI flow
- Monitoring job

