import os
from pathlib import Path
from typing import Optional

import joblib
import pandas as pd
import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model.joblib"

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Trained model not found at {MODEL_PATH}. Run train_model.py first."
    )

model = joblib.load(MODEL_PATH)

app = FastAPI(title="BhumiMitra AI - Crop Recommendation API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CropInput(BaseModel):
    N: float
    P: float
    K: float
    temperature: float
    humidity: float
    ph: float
    rainfall: float


class WeatherQuery(BaseModel):
    city: str
    api_key: Optional[str] = None


@app.get("/")
def health_check():
    return {"status": "ok", "message": "BhumiMitra AI backend is running."}


@app.post("/predict")
def recommend_crop(data: CropInput):
    row = pd.DataFrame([data.model_dump()])
    prediction = model.predict(row)[0]
    return {
        "recommended_crop": str(prediction),
        "inputs": data.model_dump(),
    }


@app.post("/weather")
def fetch_weather(query: WeatherQuery):
    city = query.city.strip()
    if not city:
        raise HTTPException(status_code=400, detail="City name is required.")

    api_key = (
        query.api_key or ""
    ).strip() or os.getenv("OPENWEATHER_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="Weather API key is missing. Enter a key or set OPENWEATHER_API_KEY on Render.",
        )

    url = "https://api.openweathermap.org/data/2.5/weather"
    params = {"q": city, "appid": api_key, "units": "metric"}

    try:
        resp = requests.get(url, params=params, timeout=10)
    except requests.RequestException as exc:
        raise HTTPException(
            status_code=502, detail=f"Weather service error: {exc}"
        )

    if resp.status_code != 200:
        raise HTTPException(
            status_code=400,
            detail=f"Could not fetch weather for '{city}'. Check the city name or API key.",
        )

    payload = resp.json()
    rain_1h = payload.get("rain", {}).get("1h", 0.0)
    rain_3h = payload.get("rain", {}).get("3h", 0.0)
    rainfall_val = rain_1h if rain_1h else rain_3h

    return {
        "city": payload.get("name", city),
        "temperature": payload["main"]["temp"],
        "humidity": payload["main"]["humidity"],
        "rainfall": rainfall_val,
    }