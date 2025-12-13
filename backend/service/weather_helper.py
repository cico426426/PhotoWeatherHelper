from datetime import timezone, timedelta, datetime
import pandas as pd
from typing import Dict, Any, List
from ..helper.open_meteo_helper import fetch_weather_sdk
from ..models import (
    FireCloudOutput, RawData, SeaOfCloudsItem, StarNightItem, HaloOutput, IridescentCloudOutput, FullPredictionResponse, DailyInfo
)

TAIWAN_TZ = timezone(timedelta(hours=8))

def apply_safety_checks(row, score, reasons):
    if row.get('precipitation_probability', 0) > 30:
        score -= 50
        reasons.append("⚠️ 降雨風險高")
    elif row.get('precipitation_probability', 0) > 10:
        score -= 10
        reasons.append("微量降雨可能")
        
    if row.get('wind_speed', 0) > 40:
        score -= 20
        reasons.append("強風警報 (難以穩定拍攝)")
    elif row.get('wind_speed', 0) > 20:
        score -= 5
        reasons.append("風速偏高")
        
    return score, reasons

class PhotoWeatherHelper:
    def _calculate_glow_prob(self, hourly_df: pd.DataFrame, target_dt_utc: datetime, event_type: str) -> FireCloudOutput:
        if hourly_df.empty or not target_dt_utc:
            return FireCloudOutput(
                type=f"{event_type} Glow",
                datetime="N/A",
                level="--", score=0, reasons="No data available for prediction",
                raw_data=RawData(high=-1, low=-1, vis=-1)
            )

        df = hourly_df.copy()
        target_dt_utc = target_dt_utc.astimezone(timezone.utc) if target_dt_utc.tzinfo else target_dt_utc.replace(tzinfo=timezone.utc)
        
        df['time_diff'] = (df['time'] - target_dt_utc).abs()
        target_row = df.loc[df['time_diff'].idxmin()]
        
        score, reasons = 0, []

        total_upper = target_row['high_cloud'] + target_row['mid_cloud']
        if 30 <= total_upper <= 80:
            score += 50; reasons.append("高空雲量適中")
        elif total_upper > 80:
            score += 20; reasons.append("高空雲稍厚")
        else:
            score += 25; reasons.append("微量高空雲")

        if target_row['low_cloud'] < 15:
            score += 30; reasons.append("光路通暢")
        elif target_row['low_cloud'] < 50:
            score += 10; reasons.append("低空有雲")
        else:
            score -= 20; reasons.append("低空擋光")

        if target_row['visibility'] > 20000:
            score += 20; reasons.append("極通透")
        elif target_row['visibility'] > 10000:
            score += 10

        score, reasons = apply_safety_checks(target_row, score, reasons)
        score = int(max(0, min(100, score)))
        
        level = "☁️ 普通"
        if score >= 80: level = "🔥 大景 (必衝)"
        elif score >= 60: level = "⛅ 小景 (可試)"

        return FireCloudOutput(
            type=f"{event_type} Glow",
            datetime=target_dt_utc.astimezone(TAIWAN_TZ).strftime("%Y-%m-%d %H:%M"),
            level=level, score=score, reasons=" | ".join(reasons),
            raw_data=RawData(high=int(target_row['high_cloud']), low=int(target_row['low_cloud']), vis=int(target_row['visibility']))
        )

    def _calculate_sea_of_clouds_prob(self, weather_data: Dict[str, Any], alt: int) -> List[SeaOfCloudsItem]:
        df = weather_data['hourly']
        if df.empty: return []
        results = []
        for _, row in df.iterrows():
            cloud_base_height = 125 * (row['temp'] - row['dew_point'])
            if alt <= cloud_base_height: continue

            score, reasons = 0, []
            if alt > cloud_base_height + 200:
                score += 40; reasons.append(f"✅ 雲底低於觀測點 ({int(cloud_base_height)}m)")
            else:
                score += 10; reasons.append(f"⚠️ 雲底接近觀測點 ({int(cloud_base_height)}m)")

            if row['humidity'] >= 95: score += 30; reasons.append("濕度極高")
            elif row['humidity'] >= 90: score += 15; reasons.append("濕度充足")
            if row['wind_speed'] < 10: score += 20; reasons.append("風速平穩")
            if row['low_cloud'] > 80: score += 10; reasons.append("低空雲層厚實")

            score, reasons = apply_safety_checks(row, score, reasons)
            score = int(max(0, min(100, score)))
            if score < 60: continue

            results.append(SeaOfCloudsItem(
                datetime=row['time'].astimezone(TAIWAN_TZ).strftime("%Y-%m-%d %H:%M"),
                level="☁️ 雲海 (可衝)", score=score, reasons=" | ".join(reasons),
                cloud_base_height=int(cloud_base_height), observer_alt=int(alt)
            ))
        return results

    def _calculate_star_night_prob(self, weather_data: Dict[str, Any]) -> List[StarNightItem]:
        df = weather_data['hourly']
        if df.empty: return []
        df['time_local'] = df['time'].dt.tz_convert(TAIWAN_TZ)
        night_df = df[(df['time_local'].dt.hour >= 18) | (df['time_local'].dt.hour <= 5)]
        results = []
        for _, row in night_df.iterrows():
            score, reasons = 0, []
            total_cloud = row['high_cloud'] + row['mid_cloud'] + row['low_cloud']
            if total_cloud <= 10: score += 70; reasons.append("總雲量極少")
            elif total_cloud <= 20: score += 40; reasons.append("雲量稀疏")
            elif total_cloud > 50: continue
            
            if row['visibility'] >= 24000: score += 30; reasons.append("空氣極度通透")
            elif row['visibility'] >= 15000: score += 15; reasons.append("空氣通透良好")
            
            score, reasons = apply_safety_checks(row, score, reasons)
            score = int(max(0, min(100, score)))
            if score < 60: continue

            level = "⭐️ 普通觀星"
            if score >= 90: level = "🔭 頂級星空 (必衝)"
            elif score >= 75: level = "✨ 良好夜景 (推薦)"
            
            results.append(StarNightItem(
                datetime=row['time_local'].strftime("%Y-%m-%d %H:%M"),
                level=level, score=score, reasons=" | ".join(reasons),
                raw_cloud=f"高{int(row['high_cloud'])}/中{int(row['mid_cloud'])}/低{int(row['low_cloud'])}"
            ))
        return results

    def _calculate_halo_prob(self, weather_data: Dict[str, Any]) -> List[HaloOutput]:
        df = weather_data['hourly']
        if df.empty: return []
        results = []
        for _, row in df.iterrows():
            score, reasons = 0, []
            if 60 <= row['high_cloud'] <= 100 and row['mid_cloud'] < 40:
                score += 70; reasons.append("高空雲量充足 (冰晶雲潛力)")
            elif 30 <= row['high_cloud'] <= 60 and row['mid_cloud'] < 20:
                score += 40; reasons.append("高空雲層稀疏")
            else: continue

            if row['low_cloud'] < 10 and row['mid_cloud'] < 10:
                score += 30; reasons.append("中低空光路極通暢")
            elif row['low_cloud'] < 20 and row['mid_cloud'] < 30:
                score += 15; reasons.append("中低空光路良好")
            else:
                score -= 10; reasons.append("中低空雲量偏高")

            score, reasons = apply_safety_checks(row, score, reasons)
            score = int(max(0, min(100, score)))
            if score < 60: continue
            
            level = "☁️ 普通光學"
            if score >= 90: level = "⭕️ 頂級日/月暈 (必衝)"
            elif score >= 75: level = "✨ 良好光學 (推薦)"
            
            results.append(HaloOutput(
                datetime=row['time'].astimezone(TAIWAN_TZ).strftime("%Y-%m-%d %H:%M"),
                level=level, score=score, reasons=" | ".join(reasons),
                raw_cloud=f"高{int(row['high_cloud'])}/中{int(row['mid_cloud'])}/低{int(row['low_cloud'])}"
            ))
        return results

    def _calculate_iridescent_cloud_prob(self, weather_data: Dict[str, Any]) -> List[IridescentCloudOutput]:
        df = weather_data['hourly']
        if df.empty: return []
        df['time_local'] = df['time'].dt.tz_convert(TAIWAN_TZ)
        night_df = df[(df['time_local'].dt.hour >= 19) | (df['time_local'].dt.hour <= 4)]
        
        results = []
        for _, row in night_df.iterrows():
            score, reasons = 0, []
            if row['temp'] <= 15: score += 30; reasons.append(f"✅ 低溫條件 ({row['temp']:.1f}°C)")
            else: continue

            if 85 <= row['humidity'] <= 98: score += 30; reasons.append(f"✅ 濕度合適 ({row['humidity']:.0f}%)")
            else: continue
            
            if 0 <= row['wind_direction'] <= 90: score += 20; reasons.append("✅ 東北季風")
            
            if 30 <= row['low_cloud'] <= 80: score += 20; reasons.append("低空雲量適中")
            elif row['low_cloud'] > 80: score += 10; reasons.append("低空雲量偏多")
            else: continue
            
            score, reasons = apply_safety_checks(row, score, reasons)
            score = int(max(0, min(100, score)))
            if score < 65: continue
            
            level = "☁️ 普通機會"
            if score >= 85: level = "🌈 大景 (必衝)"
            elif score >= 70: level = "✨ 良好機會 (推薦)"
            
            results.append(IridescentCloudOutput(
                datetime=row['time_local'].strftime("%Y-%m-%d %H:%M"),
                level=level, score=score, reasons=" | ".join(reasons),
                raw_mid_cloud=int(row['low_cloud'])
            ))
        return results

    def get_full_prediction(self, lat: float, lon: float, alt: float) -> FullPredictionResponse:
        weather_data = fetch_weather_sdk(lat, lon)
        daily_info_raw = weather_data.get('daily', [])
        hourly_df = weather_data.get('hourly')

        if not daily_info_raw:
            raise ValueError("Daily weather data could not be fetched.")

        daily_info_models = []
        for day_data in daily_info_raw:
            sunrise_glow = self._calculate_glow_prob(hourly_df, day_data.get('sunrise'), "Sunrise")
            sunset_glow = self._calculate_glow_prob(hourly_df, day_data.get('sunset'), "Sunset")
            
            daily_info_models.append(
                DailyInfo(
                    date=day_data['date'],
                    sunrise=day_data['sunrise'].strftime("%Y-%m-%d %H:%M"),
                    sunset=day_data['sunset'].strftime("%Y-%m-%d %H:%M"),
                    fire_cloud_sunrise=sunrise_glow,
                    fire_cloud_sunset=sunset_glow
                )
            )

        # Hourly predictions are calculated once as they span across days
        sea_of_clouds = self._calculate_sea_of_clouds_prob(weather_data, alt)
        starry_night = self._calculate_star_night_prob(weather_data)
        atmospheric_optics = self._calculate_halo_prob(weather_data)
        iridescent_cloud = self._calculate_iridescent_cloud_prob(weather_data)

        return FullPredictionResponse(
            location=f"Lat: {lat}, Lon: {lon}, Alt: {alt}m",
            daily_info=daily_info_models,
            sea_of_clouds_hourly=sea_of_clouds,
            starry_night_hourly=starry_night,
            atmospheric_optics_hourly=atmospheric_optics,
            iridescent_cloud_hourly=iridescent_cloud
        )