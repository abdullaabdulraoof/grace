# 📲 WhatsApp Web Automation Integration (QR-Based)

## 📌 Purpose
Integrate WhatsApp Web automation into the project using QR-code based login via the Admin Panel only. This enables automated WhatsApp notifications for internal system events such as ride booking, driver assignment, payment confirmation, and daily summaries.

---

## 🧠 High-Level Architecture

Admin Panel (QR UI)
        ↓ Socket.IO
Backend (Node.js + whatsapp-web.js)
        ↓ Puppeteer
WhatsApp Web Session
        ↓
Customers / Drivers

---

## 👥 Access Control

- Admin: Can view QR code and WhatsApp connection status
- Driver: No access
- Customer: No access

QR code visibility must be restricted strictly to Admin users.

---

## 🛠 Tech Stack

- Frontend: Angular / React / HTML (Admin Panel)
- Backend: Node.js, Express
- Real-time: Socket.IO
- WhatsApp Automation: whatsapp-web.js
- QR Generator: qrcode
- Session Storage: Local filesystem (/sessions)

---

## 📦 Dependencies

npm install whatsapp-web.js qrcode socket.io express

---

## 📁 Folder Structure

backend/
 ├── whatsapp/
 │    └── client.js
 ├── sessions/
 ├── server.js

---

## 🔐 WhatsApp Client Setup

### whatsapp/client.js

```js
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');

let client;

function initWhatsApp(io) {
  client = new Client({
    authStrategy: new LocalAuth({ dataPath: './sessions' }),
    puppeteer: { headless: true, args: ['--no-sandbox'] }
  });

  client.on('qr', async (qr) => {
    const qrImage = await qrcode.toDataURL(qr);
    io.emit('whatsapp-qr', qrImage);
  });

  client.on('ready', () => {
    io.emit('whatsapp-ready');
  });

  client.initialize();
}

function sendMessage(number, message) {
  return client.sendMessage(`${number}@c.us`, message);
}

module.exports = { initWhatsApp, sendMessage };
```

---

## 🌐 Backend Server Setup

### server.js

```js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { initWhatsApp, sendMessage } = require('./whatsapp/client');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.json());

initWhatsApp(io);

app.post('/api/whatsapp/send', async (req, res) => {
  const { number, message } = req.body;
  await sendMessage(number, message);
  res.json({ success: true });
});

server.listen(3000);
```

---

## 🖥️ Admin Panel Logic

- Display QR when WhatsApp is not connected
- Hide QR once connected
- Show connection status

Socket Events:
- whatsapp-qr
- whatsapp-ready
- whatsapp-disconnected

---

## 📲 QR Login Flow

1. Admin opens WhatsApp Integration page
2. QR code is displayed
3. Admin scans QR using WhatsApp mobile
4. Session is stored in /sessions
5. WhatsApp becomes ready

---

## 🔔 Automation Use Cases

- New ride booking → Admin WhatsApp alert
- Driver assigned → Driver WhatsApp message
- Ride completed → Payment summary
- Daily report → Admin WhatsApp summary

---

## ⚠️ Warnings

- Unofficial WhatsApp integration
- Risk of number ban
- Use only for internal tools, MVPs, and academic projects

---

## ✅ Recommendation

For production systems, migrate to WhatsApp Business Cloud API (official, scalable, paid).
