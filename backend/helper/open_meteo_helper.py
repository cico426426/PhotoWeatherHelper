import openmeteo_requests
import requests_cache
import pandas as pd
from datetime import datetime, timezone, timedelta

# 初始化 Open-Meteo 客戶端（有 cache + retry）
cache_session = requests_cache.CachedSession(".cache", expire_after=3600)
retry_session = requests_cache.CachedSession(cache_session, backoff_after=0.2)
openmeteo = openmeteo_requests.Client(session=retry_session)

def fetch_weather_sdk(lat, lon):
    url = "https://api.open-meteo.com/v1/forecast"

    hourly_params = [
        "temperature_2m",           # 0
        "relative_humidity_2m",     # 1
        "dew_point_2m",             # 2
        "cloud_cover_high",         # 3
        "cloud_cover_mid",          # 4
        "cloud_cover_low",          # 5
        "visibility",               # 6
        "wind_speed_10m",           # 7
        "wind_direction_10m",       # 8
        "precipitation_probability" # 9
    ]

    today = datetime.now(timezone.utc).date()
    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": hourly_params,
        "daily": ["sunrise", "sunset"],
        "timezone": "Asia/Singapore",
        "start_date": today.strftime("%Y-%m-%d"),
        "end_date": (today + timedelta(days=1)).strftime("%Y-%m-%d"),
    }

    try:
        responses = openmeteo.weather_api(url, params=params)
        response = responses[0]
    except Exception as e:
        print(f"API Error: {e}")
        # 返回空的結構以避免後續程式崩潰
        return {"daily": {"sunrise": None, "sunset": None}, "hourly": pd.DataFrame()}

    # --- 1. 處理 Daily 資料 (日出日落) ---
    taiwan_tz = timezone(timedelta(hours=8))

    daily = response.Daily()
    sunrise_times = daily.Variables(0).ValuesInt64AsNumpy()
    sunset_times = daily.Variables(1).ValuesInt64AsNumpy()

    daily_data_list = []
    for i in range(len(sunrise_times)):
        try:
            sunrise_utc = datetime.fromtimestamp(sunrise_times[i], timezone.utc)
            sunset_utc = datetime.fromtimestamp(sunset_times[i], timezone.utc)
            
            sunrise_local = sunrise_utc.astimezone(taiwan_tz)
            sunset_local = sunset_utc.astimezone(taiwan_tz)

            daily_data_list.append({
                "date": sunrise_local.strftime("%Y-%m-%d"),
                "sunrise": sunrise_local,
                "sunset": sunset_local
            })
        except (ValueError, TypeError) as e:
            print(f"Error processing daily data for index {i}: {e}")
            continue

    if not daily_data_list:
        return {"daily": [], "hourly": pd.DataFrame()}

    # print(daily_data_list)

    # --- 2. 處理 Hourly 資料 (修正重點) ---
    hourly = response.Hourly()
    
    hourly_range = range(
        hourly.Time(),
        hourly.TimeEnd(),
        hourly.Interval()
    )
    hourly_time = pd.to_datetime(list(hourly_range), unit="s", utc=True)

    data_dict = {
        "time": hourly_time,
        "temp": hourly.Variables(0).ValuesAsNumpy(),
        "humidity": hourly.Variables(1).ValuesAsNumpy(),
        "dew_point": hourly.Variables(2).ValuesAsNumpy(),
        "high_cloud": hourly.Variables(3).ValuesAsNumpy(),
        "mid_cloud": hourly.Variables(4).ValuesAsNumpy(),
        "low_cloud": hourly.Variables(5).ValuesAsNumpy(),
        "visibility": hourly.Variables(6).ValuesAsNumpy(),
        "wind_speed": hourly.Variables(7).ValuesAsNumpy(),
        "wind_direction": hourly.Variables(8).ValuesAsNumpy(),
        "precipitation_probability": hourly.Variables(9).ValuesAsNumpy(),
    }
    
    min_length = len(hourly_time)
    for key, val in data_dict.items():
        if hasattr(val, '__len__'):
             min_length = min(min_length, len(val))
    
    final_data = {k: v[:min_length] for k, v in data_dict.items()}

    df = pd.DataFrame(final_data).dropna().reset_index(drop=True)

    return {
        "daily": daily_data_list,
        "hourly": df
    }