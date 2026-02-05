from flask import Flask, request, jsonify, send_from_directory
from flask import Flask, request, jsonify, send_from_directory
import requests

app = Flask(__name__, static_folder=".")

@app.route("/")
def home():
    return send_from_directory(".", "index.html")
@app.route("/autocomplete")
def autocomplete():
    q = request.args.get("q", "").strip()
    if not q or len(q) < 3:
        return jsonify([])

    url = "https://nominatim.openstreetmap.org/search"
    params = {
  "q": q,
  "format": "json",
  "addressdetails": 1,
  "limit": 15,
  "dedupe": 0,
  "countrycodes": "gb"
}
    headers = {"User-Agent": "SolfitSolarTool/1.0 (student prototype)"}

    r = requests.get(url, params=params, headers=headers, timeout=20)
    r.raise_for_status()
    return jsonify(r.json())

@app.route("/pvgis")
def pvgis():
    lat = request.args.get("lat")
    lon = request.args.get("lon")

    url = "https://re.jrc.ec.europa.eu/api/v5_2/PVcalc"
    params = {"lat": lat, "lon": lon, "peakpower": 1, "loss": 14, "outputformat": "json"}

    r = requests.get(url, params=params, timeout=20)
    r.raise_for_status()
    return jsonify(r.json())

@app.route("/<path:path>")
def static_files(path):
    return send_from_directory(".", path)
@app.route("/geocode")
def geocode():
    q = request.args.get("q", "").strip()
    if not q:
        return jsonify({"error": "Missing query"}), 400

    url = "https://nominatim.openstreetmap.org/search"
    params = {"q": q, "format": "json", "limit": 1}

    headers = {
        "User-Agent": "SolfitSolarTool/1.0 (student prototype)"
    }

    r = requests.get(url, params=params, headers=headers, timeout=20)
    r.raise_for_status()
    data = r.json()

    if not data:
        return jsonify({"error": "No results found"}), 404

    return jsonify(data[0])
@app.route("/reverse")
def reverse_geocode():
    lat = request.args.get("lat")
    lon = request.args.get("lon")
    if not lat or not lon:
        return jsonify({"error": "Missing lat/lon"}), 400

    url = "https://nominatim.openstreetmap.org/reverse"
    params = {"lat": lat, "lon": lon, "format": "json"}

    headers = {"User-Agent": "SolfitSolarTool/1.0 (student prototype)"}

    r = requests.get(url, params=params, headers=headers, timeout=20)
    r.raise_for_status()
    return jsonify(r.json())

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000, debug=True)