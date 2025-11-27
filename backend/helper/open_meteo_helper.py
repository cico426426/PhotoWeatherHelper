import openmeteo_requests
import requests_cache
import pandas as pd
from datetime import datetime, timedelta

# 初始化 Open-Meteo 客戶端（有 cache + retry）
cache_session = requests_cache.CachedSession(".cache", expire_after=3600)
retry_session = requests_cache.CachedSession(cache_session, backoff_after=0.2)
openmeteo = openmeteo_requests.Client(session=retry_session)

def fetch_weather_sdk(lat, lon):
    # Make sure all required weather variables are listed here
    # The order of variables in hourly or daily is important to assign them correctly below
    url = "https://api.open-meteo.com/v1/forecast"

    hourly_params = [
        "temperature_2m",           # 0
        "relative_humidity_2m",     # 1 (雲海需要)
        "cloud_cover_high",         # 2
        "cloud_cover_mid",          # 3
        "cloud_cover_low",          # 4
        "visibility",               # 5
        "wind_speed_10m",           # 6 (雲海需要)
        "dew_point_2m"              # 7 (進階雲海計算用)
    ]

    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": hourly_params,
        "daily": ["sunrise", "sunset"],
        "timezone": "Asia/Taipei",
        "forecast_days": 1
    }

    responses = openmeteo.weather_api(url, params=params)
    response = responses[0]

    # --- 1. 處理 Daily 資料 (日出日落) ---
    daily = response.Daily()
    sunrise_times = daily.Variables(0).ValuesInt64AsNumpy()
    sunset_times = daily.Variables(1).ValuesInt64AsNumpy()  

    daily_data = {
        "sunrise": datetime.fromtimestamp(sunrise_times[0]),
        "sunset": datetime.fromtimestamp(sunset_times[0])
    }

    # --- 2. 處理 Hourly 資料 (雲量、能見度等) ---
    hourly = response.Hourly()

    times = pd.date_range(
        start = pd.to_datetime(hourly.Time(), unit = "s", utc = True),
        end =  pd.to_datetime(hourly.TimeEnd(), unit = "s", utc = True),
        freq = pd.Timedelta(seconds = hourly.Interval()),
        inclusive = "left"
    )

    data_dict = {
        "time": times,
        "temp": hourly.Variables(0).ValuesAsNumpy(),
        "humidity": hourly.Variables(1).ValuesAsNumpy(),
        "high_cloud": hourly.Variables(2).ValuesAsNumpy(),
        "mid_cloud": hourly.Variables(3).ValuesAsNumpy(),
        "low_cloud": hourly.Variables(4).ValuesAsNumpy(),
        "visibility": hourly.Variables(5).ValuesAsNumpy(),
        "wind_speed": hourly.Variables(6).ValuesAsNumpy(),
        "dew_point": hourly.Variables(7).ValuesAsNumpy(),
    }
    
    df = pd.DataFrame(data_dict)

    return {
        "daily": daily_data,   # 包含日出日落時間
        "hourly": df           # 包含 24 小時的所有氣象數據
    }