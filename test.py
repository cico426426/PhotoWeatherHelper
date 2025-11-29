from backend.service.weather_helper import PhotoWeatherHelper
from backend.helper.open_meteo_helper import fetch_weather_sdk

def main():
    helper = PhotoWeatherHelper()

    # 測試點 1: 台北象山 (低海拔)
    lat_taipei = 25.03
    lon_taipei = 121.56
    alt_taipei = 180 

    print("--- 台北象山 (180m) ---")
    print(helper._calculate_sea_of_clouds_prob(fetch_weather_sdk(lat_taipei, lon_taipei), alt_taipei))
    
    # 測試點 2: 阿里山 (高海拔)
    lat_ali = 23.51
    lon_ali = 120.80
    alt_ali = 2200 # 阿里山觀測點海拔約 2200m

    print("\n--- 阿里山 (2200m) ---")
    print(helper._calculate_sea_of_clouds_prob(fetch_weather_sdk(lat_ali, lon_ali), alt_ali))

if __name__ == "__main__":
    main()