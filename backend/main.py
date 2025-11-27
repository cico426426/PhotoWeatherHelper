from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from backend.models import FullPredictionResponse
from backend.service.weather_helper import PhotoWeatherHelper

app = FastAPI(
    title="Photo Weather Helper API",
    description="提供攝影師所需的火燒雲、雲海、星空和光學現象預測。"
)

# Set up CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

helper = PhotoWeatherHelper()

@app.get("/predictions", 
        response_model=FullPredictionResponse,
        summary="取得完整預測資料")
async def get_predictions(
    lat: float = Query(23.51, ge=-90, le=90, description="緯度，例如 23.51 (阿里山)"),
    lon: float = Query(120.80, ge=-180, le=180, description="經度，例如 120.80 (阿里山)"),
    alt: float = Query(2200, ge=0, description="觀測點海拔高度 (公尺)，例如 2200")
):
    try:
        prediction_data = helper.get_full_prediction(lat=lat, lon=lon, alt=alt)
        return prediction_data  
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"內部服務錯誤: {type(e).__name__}: {str(e)}")

