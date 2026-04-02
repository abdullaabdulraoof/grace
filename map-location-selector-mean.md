# 📍 Map Location Selector – MEAN Stack Implementation Prompt

## 🎯 Objective
Implement an embedded interactive map inside my website (no redirection to external map sites) that allows users to:
- Select a location by clicking on the map
- Display a marker at the selected point
- Capture latitude and longitude
- Generate a shareable Google Maps / OpenStreetMap link
- Store the selected location in the backend

This feature is part of a MEAN stack project.

---

## 🧱 Tech Stack Constraints
- Frontend: Angular (Standalone Components preferred)
- Backend: Node.js + Express
- Database: MongoDB (Mongoose)
- Map Library: Leaflet.js
- Map Provider: OpenStreetMap
- No Google Maps API
- No paid services
- No external redirection

---

## 🖥️ Frontend Requirements (Angular)

### 1️⃣ Map UI
- Display an interactive map inside the Angular component
- Default center: India
- Zoom enabled
- Fully responsive

### 2️⃣ Location Selection
- User clicks on map → marker appears
- Only one marker at a time
- Update marker position on new click

### 3️⃣ Data Display
- Show selected latitude & longitude
- Auto-generate:
  - Google Maps link  
    https://www.google.com/maps?q=LAT,LNG
  - OpenStreetMap link  
    https://www.openstreetmap.org/?mlat=LAT&mlon=LNG#map=18/LAT/LNG

### 4️⃣ Component Structure
- Create a standalone Angular component: location-picker.component.ts
- Use AfterViewInit to initialize Leaflet map
- Keep Leaflet logic clean and reusable

---

## 🔌 Backend Requirements (Node + Express)

### API Endpoint
POST /api/location

### Payload
{
  "latitude": number,
  "longitude": number,
  "mapLink": string,
  "createdAt": Date
}

### Database
- Create Mongoose schema
- Store location on submit

---

## 🔄 Integration Flow
1. User opens page
2. Map loads inside website
3. User selects location
4. Coordinates + link displayed
5. User clicks Save Location
6. Frontend sends data to backend
7. Backend stores it in MongoDB
8. Return success response

---

## 🧠 Optional Enhancements
- Auto-detect user location
- Reverse geocoding
- Disable save button until selection
- Tailwind CSS styling
- Error handling

---

## 🚫 Do NOT Use
- Google Maps JavaScript API
- Paid APIs
- External map redirection

---

## ✅ Final Goal
A fully embedded, free, scalable map-based location selector inside a MEAN stack application.
