Solfit Solar Assessment Tool (Prototype)

How to run:
1) Open Terminal
2) cd ~/Desktop/solfit-app
3) Install dependencies (first time only):
   python3 -m pip install flask requests
4) Start server:
   python3 server.py
5) Open in browser:
   http://127.0.0.1:8000

How to use:
1) Click on the map to select location
2) Enter roof area (m²)
3) Click “Get Solar Estimate (PVGIS)”
4) View panels, system size, annual generation, savings, and payback

Notes:
- PVGIS uses gridded meteorological data, so nearby locations may return identical values.
- Savings and cost are indicative and for prototype demonstration.