 const map = L.map('map').setView([54.9783, -1.6178], 13); // Newcastle

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let marker;
async function searchLocation() {
  const query = document.getElementById("searchBox").value.trim();
  const resultsDiv = document.getElementById("results");

  if (!query) {
    resultsDiv.innerHTML = "Type a location to search (e.g. NE1 1EE).";
    return;
  }

  resultsDiv.innerHTML = "Searching location...";

  try {
    const res = await fetch(`/geocode?q=${encodeURIComponent(query)}`);

    if (!res.ok) {
      resultsDiv.innerHTML = "Location not found. Try a different postcode/address.";
      return;
    }

    const place = await res.json();
    const lat = Number(place.lat);
    const lng = Number(place.lon);

    // move map + drop marker
    map.setView([lat, lng], 18);

    if (marker) map.removeLayer(marker);
    marker = L.marker([lat, lng]).addTo(map);

    // store coordinates for PVGIS
    window.selectedLat = lat;
    window.selectedLng = lng;

    resultsDiv.innerHTML = `
      ✅ <b>You searched:</b> ${query}<br>
      ✅ <b>Best match found:</b> ${place.display_name}<br>
      <small>Lat/Lon: ${lat.toFixed(6)}, ${lng.toFixed(6)}</small><br>
      <small>Note: Exact door numbers depend on OpenStreetMap data availability.</small>
    `;
  } catch (err) {
    console.error(err);
    resultsDiv.innerHTML = "Search failed. Check your connection and try again.";
  }
}

document.getElementById("searchBtn").addEventListener("click", searchLocation);
const suggestionsBox = document.getElementById("suggestions");
let debounceTimer = null;

function hideSuggestions() {
  suggestionsBox.style.display = "none";
  suggestionsBox.innerHTML = "";
}

function showSuggestions(items) {
  suggestionsBox.innerHTML = "";

  if (!items.length) {
    hideSuggestions();
    return;
  }

  items.forEach((p) => {
    const div = document.createElement("div");
    div.style.padding = "8px";
    div.style.cursor = "pointer";
    div.style.borderBottom = "1px solid #eee";
    div.textContent = p.display_name;

    div.addEventListener("click", async () => {
      // put selected item in input
      document.getElementById("searchBox").value = p.display_name;

      const lat = Number(p.lat);
      const lng = Number(p.lon);

      map.setView([lat, lng], 18);
      if (marker) map.removeLayer(marker);
      marker = L.marker([lat, lng]).addTo(map);

      window.selectedLat = lat;
      window.selectedLng = lng;

      document.getElementById("results").innerHTML = `
        ✅ <b>Selected from list:</b> ${p.display_name}<br>
        <small>Lat/Lon: ${lat.toFixed(6)}, ${lng.toFixed(6)}</small>
      `;

      hideSuggestions();
    });

    suggestionsBox.appendChild(div);
  });

  suggestionsBox.style.display = "block";
}

// When user types
document.getElementById("searchBox").addEventListener("input", () => {
  const q = document.getElementById("searchBox").value.trim();

  // don’t spam API
  if (q.length < 3) {
    hideSuggestions();
    return;
  }

  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(async () => {
    try {
      const res = await fetch(`/autocomplete?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      showSuggestions(data);
    } catch (e) {
      console.error(e);
      hideSuggestions();
    }
  }, 400); // debounce 400ms
});

// Hide dropdown when clicking outside
document.addEventListener("click", (e) => {
  const sb = document.getElementById("searchBox");
  const btn = document.getElementById("searchBtn");
  if (e.target !== sb && e.target !== btn && !suggestionsBox.contains(e.target)) {
    hideSuggestions();
  }
});

// optional: press Enter to search
document.getElementById("searchBox").addEventListener("keydown", (e) => {
  if (e.key === "Enter") searchLocation();
});

map.on('click', function (e) {
  const lat = e.latlng.lat;
  const lng = e.latlng.lng;

  if (marker) {
    map.removeLayer(marker);
  }

  marker = L.marker([lat, lng]).addTo(map);

  window.selectedLat = lat;
  window.selectedLng = lng;

  console.log("Selected location:", lat, lng);
});
document.getElementById("getSolarBtn").addEventListener("click", async () => {
  const lat = window.selectedLat;
  const lng = window.selectedLng;
// get address for clicked point
(async () => {
  try {
    const res = await fetch(`/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`);
    const data = await res.json();

    const addressText = data.display_name || "Address not found";
    window.selectedAddress = addressText;

    document.getElementById("results").innerHTML =
      `<b>Selected address:</b> ${addressText}<br><small>Lat/Lon: ${lat.toFixed(6)}, ${lng.toFixed(6)}</small>`;
  } catch (e) {
    console.error(e);
    document.getElementById("results").innerHTML =
      "Could not fetch address for this point. Try again.";
  }
})();

  const resultsDiv = document.getElementById("results");

  if (!lat || !lng) {
    resultsDiv.innerHTML = "Please click on the map to select a location first.";
    return;
  }

  resultsDiv.innerHTML = "Fetching PVGIS solar data...";

  const url = `/pvgis?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;

  try {
    const res = await fetch(url);

    // If PVGIS returns an error page or blocks, this will show it
    if (!res.ok) {
      const text = await res.text();
      resultsDiv.innerHTML = `<b>PVGIS request failed</b><br>Status: ${res.status}<br><pre>${text}</pre>`;
      return;
    }

    const text = await res.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      resultsDiv.innerHTML = `<b>PVGIS did not return JSON</b><br><pre>${text}</pre>`;
      return;
    }

    const annualKwhPerKwp = data?.outputs?.totals?.fixed?.E_y;
// ---- STEP 2: system size calculation ----

// get roof area from input
const roofArea = Number(document.getElementById("roofArea").value);

// calculate number of panels (1 panel ≈ 1.9 m²)
const panels = Math.floor(roofArea / 1.9);

// calculate system size (kWp) using 430 W panels
const systemSize = panels * 0.43;

// calculate full annual output
// ---- orientation effect (roof direction) ----
const direction = document.getElementById("direction").value;

let orientationFactor = 1; // default = South

if (direction === "East" || direction === "West") orientationFactor = 0.85;
if (direction === "North") orientationFactor = 0.5;

// calculate full annual output including direction
const annualOutput = annualKwhPerKwp * systemSize * orientationFactor;
// ---- savings & payback (indicative) ----
const tariff = 0.28; // £/kWh (UK typical)
const savings = annualOutput * tariff;

// simple cost model (indicative)
const baseCost = 6000;
const costPerKwp = 900;
const totalCost = baseCost + (costPerKwp * systemSize);

const paybackYears = savings > 0 ? (totalCost / savings) : 0;

    if (annualKwhPerKwp == null) {
      resultsDiv.innerHTML = `<b>PVGIS JSON received but value missing</b><br><pre>${JSON.stringify(data, null, 2)}</pre>`;
      return;
    }

    resultsDiv.innerHTML = `
  <h3>Solar PV Assessment Result</h3>
  <p><b>Roof area:</b> ${roofArea} m²</p>
  <p><b>Panels:</b> ${panels}</p>
  <p><b>System size:</b> ${systemSize.toFixed(2)} kWp</p>
  <p><b>Annual generation:</b> ${annualOutput.toFixed(0)} kWh/year</p>
  <p><b>Estimated savings:</b> £${savings.toFixed(0)} per year</p>
  <p><b>Estimated system cost:</b> £${totalCost.toFixed(0)}</p>
  <p><b>Estimated payback:</b> ${paybackYears.toFixed(1)} years</p>

  <p style="font-size:0.9em;color:#555;margin-top:10px;">
    ℹ️ PVGIS uses gridded meteorological data, so nearby locations may return identical values.
  </p>
  <p style="font-size:0.9em;color:#555;">
    ℹ️ Pricing and savings are indicative. Final quotation depends on site survey and installer rates.
  </p>
`;
  } catch (err) {
    resultsDiv.innerHTML =
      "Fetch failed (likely blocked by CORS or network). Open Console (Cmd+Option+J) and check the error.";
    console.error("PVGIS fetch error:", err);
  }
});