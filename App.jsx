import React, { useState } from "react";

const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(
  /\/+$/,
  ""
);

const INITIAL_FORM = {
  N: "90",
  P: "42",
  K: "43",
  temperature: "20.8",
  humidity: "82.0",
  ph: "6.5",
  rainfall: "202.9",
};

const FIELD_META = [
  { key: "N", label: "Nitrogen (N)", unit: "kg/ha", step: "any", min: "0" },
  { key: "P", label: "Phosphorus (P)", unit: "kg/ha", step: "any", min: "0" },
  { key: "K", label: "Potassium (K)", unit: "kg/ha", step: "any", min: "0" },
  { key: "temperature", label: "Temperature", unit: "°C", step: "any" },
  { key: "humidity", label: "Humidity", unit: "%", step: "any", min: "0", max: "100" },
  { key: "ph", label: "Soil pH", unit: "pH", step: "any", min: "0", max: "14" },
  { key: "rainfall", label: "Rainfall", unit: "mm", step: "any", min: "0" },
];

export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [city, setCity] = useState("");
  const [weatherApiKey, setWeatherApiKey] = useState("");
  const [weatherStatus, setWeatherStatus] = useState("");
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [cropResult, setCropResult] = useState(null);
  const [predictLoading, setPredictLoading] = useState(false);
  const [error, setError] = useState("");

  function handleFieldChange(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleFetchWeather(e) {
    if (e) e.preventDefault();
    if (!city.trim()) {
      setError("Please enter a city name to fetch weather.");
      return;
    }

    setError("");
    setWeatherStatus("");
    setWeatherLoading(true);

    try {
      const res = await fetch(`${API_BASE}/weather`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: city.trim(),
          api_key: weatherApiKey.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Could not fetch weather data.");
      }

      setForm((prev) => ({
        ...prev,
        ...(data.temperature !== undefined && {
          temperature: String(data.temperature),
        }),
        ...(data.humidity !== undefined && {
          humidity: String(data.humidity),
        }),
        ...(data.rainfall !== undefined && {
          rainfall: String(data.rainfall),
        }),
      }));

      setWeatherStatus(
        `Fetched weather for ${data.city}: ${data.temperature}°C, ${data.humidity}% humidity, ${data.rainfall} mm rain.`
      );
    } catch (err) {
      setError(err.message || "Failed to fetch weather.");
    } finally {
      setWeatherLoading(false);
    }
  }

  async function handlePredict(e) {
    e.preventDefault();
    setError("");
    setCropResult(null);

    const payload = {};
    for (const field of FIELD_META) {
      const parsed = Number(form[field.key]);
      if (Number.isNaN(parsed) || form[field.key].trim() === "") {
        setError(`Please enter a valid number for ${field.label}.`);
        return;
      }
      payload[field.key] = parsed;
    }

    setPredictLoading(true);
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Failed to get crop recommendation.");
      }
      setCropResult(data.recommended_crop);
    } catch (err) {
      setError(
        err.message ||
          "Could not reach the backend API. If Render was sleeping, try again in 30–50 seconds."
      );
    } finally {
      setPredictLoading(false);
    }
  }

  function handleReset() {
    setForm(INITIAL_FORM);
    setCity("");
    setWeatherStatus("");
    setCropResult(null);
    setError("");
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col">
      <header className="bg-emerald-900 text-white py-6 px-4 shadow-sm">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            BhumiMitra AI
          </h1>
          <p className="text-emerald-100 text-sm sm:text-base mt-1">
            Smart Crop Recommendation powered by Soil Nutrients, Weather &amp; Machine Learning
          </p>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        {/* Auto-fill Weather Section */}
        <section className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-stone-800 mb-3">
            Auto-Fill Weather by City (Optional)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="City name (e.g., Darbhanga, Patna)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <input
              type="password"
              placeholder="OpenWeatherMap API Key (optional)"
              value={weatherApiKey}
              onChange={(e) => setWeatherApiKey(e.target.value)}
              className="border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="button"
              onClick={handleFetchWeather}
              disabled={weatherLoading}
              className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-medium rounded-lg px-4 py-2 text-sm transition cursor-pointer"
            >
              {weatherLoading ? "Fetching..." : "Fetch Weather"}
            </button>
          </div>
          {weatherStatus && (
            <p className="text-xs text-emerald-700 mt-2">{weatherStatus}</p>
          )}
        </section>

        {/* Soil & Weather Input Form */}
        <form
          onSubmit={handlePredict}
          className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-800">
              Soil &amp; Climate Parameters
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-stone-600 hover:text-stone-900 underline cursor-pointer"
            >
              Reset Sample Values
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {FIELD_META.map((field) => (
              <div key={field.key} className="flex flex-col">
                <label className="text-sm font-medium text-stone-700 mb-1">
                  {field.label}{" "}
                  <span className="text-stone-400 font-normal">({field.unit})</span>
                </label>
                <input
                  type="number"
                  step={field.step}
                  min={field.min}
                  max={field.max}
                  value={form[field.key]}
                  onChange={(e) => handleFieldChange(field.key, e.target.value)}
                  className="border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  required
                />
              </div>
            ))}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={predictLoading}
            className="w-full sm:w-auto bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-semibold rounded-lg px-6 py-2.5 text-sm transition cursor-pointer"
          >
            {predictLoading ? "Predicting Crop..." : "Recommend Crop"}
          </button>
        </form>

        {/* Prediction Result */}
        {cropResult && (
          <section className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 shadow-sm">
            <p className="text-xs uppercase tracking-wider font-semibold text-emerald-700">
              Recommended Crop
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-emerald-950 capitalize mt-1">
              {cropResult}
            </p>
          </section>
        )}
      </main>

      <footer className="bg-stone-100 border-t border-stone-200 py-4 px-4 text-center text-xs text-stone-600">
        BhumiMitra AI &bull; Designed &amp; Built by Himanshu Kumar Thakur
      </footer>
    </div>
  );
}