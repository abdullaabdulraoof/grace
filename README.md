# 🚙 Grace – Premium Ride Management System (MEAN Stack)

![Grace Banner](https://img.shields.io/badge/Status-Live-success)
![Stack](https://img.shields.io/badge/Stack-MEAN-blue)
![Realtime](https://img.shields.io/badge/Realtime-Socket.io-orange)

**Grace** is an end-to-end urban mobility and ride-booking platform, architected for high-performance coordination between **Customers**, **Drivers**, and **Administrators**. It features real-time tracking, automated WhatsApp notifications, and a comprehensive financial dashboard.

---

## 🏗 System Modules & Features

### 👤 Customer Portal
- **Instant Booking:** Responsive landing page for Cab and Bike requests.
- **Live Status:** Real-time visibility into driver assignment and arrival.
- **Trip History:** Access to past logs, billing details, and receipts.
- **Feedback Loop:** Interactive rating and review system post-collection.

### 🚕 Driver Interface
- **Lifecycle Management:** Simple workflow for trip states: `Assigned` → `Start Ride` → `Complete Ride`.
- **Navigation Intelligence:** Integrated map views for pickup and destination coordinates.
- **Digital Collections:** Built-in payment gateway confirmation for **Cash** and **UPI/GPI**.
- **Earnings Profile:** Real-time tracking of individual performance and collections.

### 🛡️ Admin Command Center
- **Dynamic Orchestration:** centralized dashboard to manage all global bookings and driver assignments.
- **Live Financial Oversight:** 
  - **Daily Summary:** Instant view of total collections, broken down by Cash vs. UPI.
  - **Driver Analytics:** Performance grouping by driver for operational awareness.
  - **Historical Audit:** Interactive calendar for retroactive financial reporting.
- **Real-time Notifications:** Event-driven feedback for every critical system event via Socket.io.

---

## 🛠 Technical Architecture
- **Frontend:** Angular (Standalone Architecture), Tailwind CSS, Lucide Icons.
- **Backend:** Node.js (Express), MongoDB (Mongoose), Socket.io.
- **Automated Alerts:** WhatsApp integration using **Baileys (@whiskeysockets/baileys)**.
- **Cloud Assets:** **Cloudinary** for secure, high-speed image and document storage.
- **Maps:** **Leaflet** interaction for location services and geodata.

---

## 🌍 AWS EC2 Production Deployment Guide

This project is optimized for deployment on AWS EC2 (Ubuntu/Linux) using an Nginx reverse proxy and PM2 for process management.

### 1. Project Initialization
Connect to your EC2 instance and clone the repository:
```bash
git clone https://github.com/abdullaabdulraoof/grace.git
cd grace
```

### 2. Dependency Management
Install dependencies for both layers:
```bash
# Backend
cd Backend && npm install

# Frontend
cd ../Frontend && npm install
npm run build # Generates the /dist folder for Nginx
```

### 3. Backend Management with PM2
Use **PM2** to keep the Node.js server running in the background and survive system restarts.
```bash
# Start backend server
pm2 start server.js --name grace-backend

# Ensure PM2 starts on boot
pm2 startup
pm2 save
```

### 4. Nginx Configuration & Symbolic Links
Set up Nginx to handle both the static Angular build and the backend API proxy.

**Create the config file:**
```bash
sudo nano /etc/nginx/sites-available/grace
```

**Configuration template:**
```nginx
server {
    server_name grace.carvingsoft.com;

    location / {
        root /path/to/your/grace/Frontend/dist/browser;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /socket.io {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
    }
}
```

**Enable the site using a symbolic link (`ln -s`):**
```bash
sudo ln -s /etc/nginx/sites-available/grace /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl restart nginx
```

### 5. SSL / HTTPS with Certbot
Secure your domain using Let's Encrypt:
```bash
sudo apt update && sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d grace.carvingsoft.com
```

---

## 📜 License
Internal use only. Developed by **CarvingSoft**.
