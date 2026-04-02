# WhatsApp Integration Documentation - Grace Admin

This document outlines the complete technical architecture of the WhatsApp integration, spanning the Backend (Node.js), Frontend (Angular), and the real-time communication layer (Socket.IO).

---

## 🏗️ 1. Backend Architecture (Node.js)

The backend uses `whatsapp-web.js` to automate a headless browser version of WhatsApp Web.

### **Core Components:**
- **Location:** `Backend/whatsapp/client.js`
- **Dependency:** `whatsapp-web.js`, `qrcode`, `puppeteer`

### **Key Logic:**
1.  **Initialization (`initWhatsApp`):** 
    - Launches a Chromium instance using `puppeteer`.
    - Handles `LocalAuth` to store sessions in the `sessions/` directory.
2.  **Event Listeners:**
    - `qr`: Generates a DataURL from the raw QR string using `qrcode.toDataURL()` and emits it via Socket.IO.
    - `ready`: Clears QR state and notifies the frontend that the client is live.
    - `authenticated`: Confirms credentials are saved.
    - `disconnected`: Automatically attempts to re-initialize after 5 seconds.
3.  **Status Handshake:**
    - Listens for `whatsapp:get_status` from sockets to re-send current QR/Ready states to newly logged-in admins without needing a client restart.

---

## 🔔 2. Notification Service 

A centralized hub used by controllers to dispatch messages.

- **Location:** `Backend/utils/notificationService.js`
- **Function:** `sendNotification({ recipientId, role, type, message, data })`

### **Workflow:**
1.  Saves the notification to the database (`Notification` model).
2.  Emits a Socket.io event to the specific user room (`notification:admin`, `notification:driver`, etc.).
3.  **WhatsApp Routing:** Based on the `type`, it selects a template, populates it with `data` (e.g., Customer Name, Pickup Point), and calls `sendWhatsAppMessage()`.

---

## 📡 3. Real-Time Layer (Socket.IO)

Socket.IO acts as the bridge between the WhatsApp browser and the Admin Panel.

### **Events Emitted (Server -> Client):**
- `whatsapp:status`: Reports current internal state (`initializing`, `qr_ready`, `loading`).
- `whatsapp:qr`: Sends the base64 image of the QR code.
- `whatsapp:ready`: Signals the session is successfully connected.
- `whatsapp:auth_failure`: Reports errors or timeouts.
- `whatsapp:loading`: Sends percentage progress during heavy data syncs.

### **Events Received (Client -> Server):**
- `whatsapp:get_status`: Triggered when the component loads to sync UI state.

---

## 💻 4. Frontend Implementation (Angular)

The UI provides a dashboard for administrators to monitor and connect the WhatsApp session.

- **Component:** `WhatsAppIntegrationComponent`
- **Files:** `whatsapp-integration.ts`, `whatsapp-integration.html`

### **Features:**
1.  **State Machine:** The UI switches layouts dynamically between `connecting`, `qr`, `ready`, and `error`.
2.  **The 10s Countdown:** 
    - On component mount, a timer starts at 10 and counts down to 0.
    - This provides a visual "waiting" period while the backend launches the Chromium browser.
3.  **Automatic Detection:** As soon as the `whatsapp:qr` event is received, the timer stops and the QR image is rendered.
4.  **Instant Sync:** Uses `socketService.emit('whatsapp:get_status')` in `ngOnInit` to ensure that if a session is already active, the "Connected" screen shows up immediately without waiting 10 seconds.

---

## 🛠️ 5. Key Files Summary

| Component | Path | Purpose |
| :--- | :--- | :--- |
| **WA Client** | `Backend/whatsapp/client.js` | WhatsApp protocol and session management. |
| **Service** | `Backend/utils/notificationService.js` | Message templating and dispatching. |
| **Logic** | `Frontend/.../whatsapp-integration.ts` | Countdown logic and socket subscriptions. |
| **UI** | `Frontend/.../whatsapp-integration.html` | Visual states for QR and status reporting. |
| **Routes** | `Backend/routes/v1/adminRoutes.js` | API endpoints to trigger `restartWhatsApp`. |

---

## 📝 6. Message Templates

The system currently handles automated messages for:
- **Admin:** New booking requests.
- **Drivers:** Assignments, Cancellations, Payment Success, Ratings.
- **Customers:** OTP Login, Booking Confirmation, Ride Started, Ride Completed, Bill Finalized, Payment Success.
