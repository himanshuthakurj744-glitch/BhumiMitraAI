from pathlib import Path
from typing import Optional
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model.joblib"

app = FastAPI(title="Crop Recommendation API")

# Allows the React Vite frontend (running on a different local port) to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

if not MODEL_PATH.exists():
    raise RuntimeError("model.joblib not found. Run train_model.py first.")

model = joblib.load(MODEL_PATH)

FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]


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
    api_key: str


@app.get("/")
def health_check():
    return {"status": "ok", "message": "Crop Recommendation backend is running"}


@app.post("/recommend")
def recommend_crop(data: CropInput):
    row = pd.DataFrame([[getattr(data, col) for col in FEATURES]], columns=FEATURES)
    prediction = model.predict(row)[0]
    return {
        "recommended_crop": str(prediction),
        "inputs": data.model_dump(),
    }


@app.post("/weather")
def fetch_weather(query: WeatherQuery):
    url = "https://api.openweathermap.org/data/2.5/weather"
    params = {"q": query.city, "appid": query.api_key, "units": "metric"}
    resp = requests.get(url, params=params, timeout=10)
    if resp.status_code != 200:
        raise HTTPException(status_code=400, detail="Could not fetch weather for that city")
    payload = resp.json()
    return {
        "city": payload.get("name", query.city),
        "temperature": payload["main"]["temp"],
        "humidity": payload["main"]["humidity"],
    }