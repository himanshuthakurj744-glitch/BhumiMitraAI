import { useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const FIELD_LABELS = {
  N: "Nitrogen (N)",
  P: "Phosphorus (P)",
  K: "Potassium (K)",
  temperature: "Temperature (°C)",
  humidity: "Humidity (%)",
  ph: "Soil pH",
  rainfall: "Rainfall (mm)",
};

const INITIAL_FORM = {
  N: "90",
  P: "42",
  K: "43",
  temperature: "20.8",
  humidity: "82.0",
  ph: "6.5",
  rainfall: "202.9",
};

export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [city, setCity] = useState("");
  const [weatherApiKey, setWeatherApiKey] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleFetchWeather() {
    if (!city.trim()) {
      setError("Please enter a city name first.");
      return;
    }
    setError("");
    setWeatherLoading(true);
    try {
      const params = new URLSearchParams({ city: city.trim() });
      if (weatherApiKey.trim()) {
        params.append("api_key", weatherApiKey.trim());
      }
      const res = await fetch(`${API_BASE}/weather?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Could not fetch weather data.");
      }
      setForm((prev) => ({
        ...prev,
        ...(data.temperature !== undefined && { temperature: String(data.temperature) }),
        ...(data.humidity !== undefined && { humidity: String(data.humidity) }),
        ...(data.rainfall !== undefined && { rainfall: String(data.rainfall) }),
      }));
    } catch (err) {
      setError(err.message || "Failed to fetch weather.");
    } finally {
      setWeatherLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    const payload = Object.fromEntries(
      Object.entries(form).map(([key, val]) => [key, Number(val)])
    );

    try {
      const res = await fetch(`${API_BASE}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Prediction request failed.");
      }
      setResult(data);
    } catch (err) {
      setError(err.message || "Failed to fetch");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#062315",
        color: "#ecfdf5",
        padding: "1.5rem 1rem",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div style={{ maxWidth: 820, margin: "0 auto" }}>
        <header
          style={{
            background: "linear-gradient(135deg, #0b3b24 0%, #14532d 100%)",
            border: "1px solid #2b5941",
            borderRadius: 16,
            padding: "1.75rem 1.5rem",
            textAlign: "center",
            marginBottom: "1.5rem",
            boxShadow: "0 10px 25px rgba(0, 0, 0, 0.25)",
          }}
        >
          <div
            style={{
              display: "inline-block",
              padding: "4px 12px",
              borderRadius: 999,
              backgroundColor: "rgba(251, 191, 36, 0.14)",
              border: "1px solid rgba(251, 191, 36, 0.4)",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#fbbf24",
              marginBottom: 10,
            }}
          >
            🌱 BhumiMitra AI
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: "1.85rem",
              fontWeight: 800,
              color: "#ffffff",
              lineHeight: 1.25,
            }}
          >
            Smart Crop Recommendation System
          </h1>

          <p
            style={{
              margin: "8px auto 0",
              maxWidth: 540,
              color: "#a7f3d0",
              fontSize: 14,
              lineHeight: 1.5,
            }}
          >
            Soil nutrient and climate-based crop advisory powered by machine learning
          </p>
        </header>

        <main
          style={{
            backgroundColor: "#0c2e1d",
            border: "1px solid #2b5941",
            borderRadius: 16,
            padding: "1.5rem",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "0.75rem",
              marginBottom: "1.25rem",
            }}
          >
            <input
              type="text"
              placeholder="City (e.g., Ranchi)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              style={{
                padding: "0.65rem 0.85rem",
                borderRadius: 8,
                border: "1px solid #2b5941",
                backgroundColor: "#071d12",
                color: "#ffffff",
              }}
            />
            <input
              type="password"
              placeholder="OpenWeatherMap API (optional)"
              value={weatherApiKey}
              onChange={(e) => setWeatherApiKey(e.target.value)}
              style={{
                padding: "0.65rem 0.85rem",
                borderRadius: 8,
                border: "1px solid #2b5941",
                backgroundColor: "#071d12",
                color: "#ffffff",
              }}
            />
            <button
              type="button"
              onClick={handleFetchWeather}
              disabled={weatherLoading}
              style={{
                padding: "0.65rem 1rem",
                borderRadius: 8,
                border: "none",
                backgroundColor: "#15803d",
                color: "#ffffff",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {weatherLoading ? "Fetching..." : "Fetch Weather"}
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "1rem",
                marginBottom: "1.25rem",
              }}
            >
              {Object.keys(FIELD_LABELS).map((key) => (
                <div key={key}>
                  <label
                    htmlFor={key}
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#a7f3d0",
                      marginBottom: 6,
                    }}
                  >
                    {FIELD_LABELS[key]}
                  </label>
                  <input
                    id={key}
                    name={key}
                    type="number"
                    step="any"
                    required
                    value={form[key]}
                    onChange={handleChange}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "0.65rem 0.85rem",
                      borderRadius: 8,
                      border: "1px solid #2b5941",
                      backgroundColor: "#071d12",
                      color: "#ffffff",
                    }}
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "0.8rem 1rem",
                borderRadius: 10,
                border: "none",
                backgroundColor: "#10b981",
                color: "#042f1e",
                fontWeight: 800,
                fontSize: "1rem",
                cursor: "pointer",
              }}
            >
              {loading ? "Analyzing Soil & Climate..." : "Recommend Crop"}
            </button>
          </form>

          {error && (
            <div
              style={{
                marginTop: "1rem",
                padding: "0.85rem 1rem",
                borderRadius: 8,
                backgroundColor: "rgba(220, 38, 38, 0.2)",
                border: "1px solid #ef4444",
                color: "#fecaca",
              }}
            >
              {error}
            </div>
          )}

          {result && (
            <div
              style={{
                marginTop: "1.25rem",
                padding: "1rem 1.25rem",
                borderRadius: 10,
                backgroundColor: "rgba(16, 185, 129, 0.14)",
                border: "1px solid #10b981",
              }}
            >
              <div style={{ fontSize: 13, color: "#a7f3d0" }}>Recommended Crop</div>
              <div
                style={{
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  color: "#ffffff",
                  textTransform: "capitalize",
                  marginTop: 4,
                }}
              >
                {result.recommended_crop || result.crop}
              </div>
            </div>
          )}

          <footer
            style={{
              marginTop: "2rem",
              paddingTop: "1.1rem",
              borderTop: "1px solid #2b5941",
              textAlign: "center",
              fontSize: 12.5,
              color: "#6ee7b7",
              lineHeight: 1.6,
            }}
          >
            <div style={{ fontWeight: 600, color: "#d1fae5" }}>
              BhumiMitra AI • Precision Agriculture & Crop Recommendation
            </div>
            <div style={{ fontSize: 11.5, color: "#6ee7b7", opacity: 0.85 }}>
              Powered by Random Forest ML • Soil (N-P-K, pH) & Weather Insights
            </div>
            <div
              style={{
                marginTop: 6,
                fontSize: 12,
                color: "#a7f3d0",
                fontWeight: 500,
              }}
            >
              Designed & Built by Himanshu Kumar Thakur
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}