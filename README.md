# ☀️ Solfit Solar Assessment Tool

A prototype web-based solar PV pre-assessment tool developed for Solfit to help homeowners and installers quickly evaluate solar suitability.

## 🔧 Features
- 📍 Location search with interactive map (Leaflet + OpenStreetMap)
- 🏠 Roof area input and panel system estimation
- ⚡ Solar energy estimation using PVGIS API
- 💷 Estimated system size, generation, savings, and payback
- 🌍 Reverse geocoding to show selected address
- 🧠 Built as a proof-of-concept for client requirements

## 🛠 Tech Stack
- Frontend: HTML, CSS, JavaScript
- Map: Leaflet.js
- Backend: Python Flask
- Solar Data: PVGIS API
- Geocoding: OpenStreetMap Nominatim

## 🚀 How to Run
```bash
cd solfit-app
python3 server.py