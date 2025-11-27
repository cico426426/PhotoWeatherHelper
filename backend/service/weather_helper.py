from datetime import timezone, timedelta
import pandas as pd
from typing import List
from ..helper.open_meteo_helper import fetch_weather_sdk
from ..models import (
    FireCloudOutput, RawData, SeaOfCloudsItem, StarNightItem, HaloOutput, IridescentCloudOutput, FullPredictionResponse
)

def apply_safety_checks(row, score, reasons):
    """
    通用安全檢查：降雨風險和強風檢查。
    """
    # 檢查降水機率 (Precipitation Probability, Open-Meteo 以 % 顯示)
    # 使用 .get 確保在數據缺失時不會報錯
    if row.get('precipitation_probability', 0) > 30:
        score -= 50
        reasons.append("⚠️ 降雨風險高")
    elif row.get('precipitation_probability', 0) > 10:
        score -= 10
        reasons.append("微量降雨可能")
        
    # 檢查風速 (Wind Check, 單位 km/h)
    if row.get('wind_speed', 0) > 40: # 風速超過 40 km/h 難以穩定拍攝
        score -= 20
        reasons.append("強風警報 (難以穩定拍攝)")
    elif row.get('wind_speed', 0) > 20:
        score -= 5
        reasons.append("風速偏高")
        
    return score, reasons

class PhotoWeatherHelper:
    """
    照片天氣預測代理，包含火燒雲、雲海、星空和日/月暈的預測方法。
    """

    def _calculate_fire_cloud_prob(self, lat: float, lon: float) -> FireCloudOutput:
        weather_data = fetch_weather_sdk(lat, lon)
        df = weather_data['hourly']
        sunset_dt = weather_data['daily']['sunset']

        # 修正時區問題
        if sunset_dt.tzinfo is None:
            sunset_dt = sunset_dt.replace(tzinfo=timezone.utc)
        else:
            sunset_dt = sunset_dt.astimezone(timezone.utc)

        # 鎖定最接近日落的數據
        df['time_diff'] = (df['time'] - sunset_dt).abs()
        target_row = df.loc[df['time_diff'].idxmin()]
        
        high_cloud = target_row['high_cloud']
        mid_cloud = target_row['mid_cloud']
        low_cloud = target_row['low_cloud']
        visibility = target_row['visibility']

        score = 0
        reasons = []

        # 條件 A: 高空/中空雲量 (畫布)
        total_upper = high_cloud + mid_cloud
        if 30 <= total_upper <= 80:
            score += 50
            reasons.append("高空雲量適中")
        # ... (其他雲量邏輯保持不變) ...
        elif total_upper > 80:
            score += 20
            reasons.append("高空雲稍厚")
        elif total_upper < 10:
            reasons.append("高空無雲")
        else:
            score += 25
            reasons.append("微量高空雲")

        # 條件 B: 低空雲量 (光路)
        if low_cloud < 15:
            score += 30
            reasons.append("光路通暢")
        elif low_cloud < 50:
            score += 10
            reasons.append("低空有雲")
        else:
            score -= 20
            reasons.append("低空擋光")

        # 條件 C: 能見度
        if visibility > 20000:
            score += 20
            reasons.append("極通透")
        elif visibility > 10000:
            score += 10

        # ⭐ 新增：應用安全檢查
        score, reasons = apply_safety_checks(target_row, score, reasons)

        score = int(max(0, min(100, score)))
        
        level = "☁️ 普通"
        if score >= 80: level = "🔥 大景 (必衝)"
        elif score >= 60: level = "⛅ 小景 (可試)"

        # 輸出使用當地時區
        local_dt = sunset_dt.astimezone(timezone(timedelta(hours=8)))

        return FireCloudOutput(
            datetime=local_dt.strftime("%Y-%m-%d %H:%M"),
            level=level,
            score=score,
            reasons="; ".join(reasons),
            raw_data=RawData(
                high=high_cloud,
                low=low_cloud,
                vis=visibility
            )
        )
    
    def _calculate_sea_of_clouds_prob(self, lat: float, lon: float, alt: int) -> List[SeaOfCloudsItem]:
        weather_data = fetch_weather_sdk(lat, lon)
        df = weather_data['hourly']
        results = []

        for _, row in df.iterrows():
            time = row['time']
            temp = row['temp']
            dew_point = row['dew_point']
            humidity = row['humidity']
            wind = row['wind_speed']
            low_cloud = row['low_cloud']

            cloud_base_height = 125 * (temp - dew_point)
            
            score = 0
            reasons = []

            # 條件 D (關鍵): 觀測點必須高於雲底 (滿分 40)
            if alt > cloud_base_height + 200:
                score += 40
                reasons.append(f"✅ 雲底低於觀測點 ({int(cloud_base_height)}m)")
            elif alt > cloud_base_height:
                score += 10
                reasons.append(f"⚠️ 雲底接近觀測點 ({int(cloud_base_height)}m)")
            else:
                reasons.append(f"❌ 觀測點在雲中 ({int(cloud_base_height)}m)")
                continue

            # 條件 A, B, C (與先前相同，略)
            if humidity >= 95:
                score += 30
                reasons.append("濕度極高")
            elif humidity >= 90:
                score += 15
                reasons.append("濕度充足")
            
            if wind < 10: 
                score += 20
                reasons.append("風速平穩")
            
            if low_cloud > 80:
                score += 10
                reasons.append("低空雲層厚實")

            # ⭐ 新增：應用安全檢查
            score, reasons = apply_safety_checks(row, score, reasons)

            score = int(max(0, min(100, score)))
            
            if score < 60:
                continue

            level = "☁️ 雲海 (可衝)"

            results.append(SeaOfCloudsItem(
                datetime=time.astimezone(timezone(timedelta(hours=8))).strftime("%Y-%m-%d %H:%M"),
                level=level,
                score=score,
                reasons=" | ".join(reasons),
                cloud_base_height=int(cloud_base_height),
                observer_alt=int(alt)
            ))

        return results 
    
    def _calculate_star_night_prob(self, lat: float, lon: float) -> List[StarNightItem]:
        weather_data = fetch_weather_sdk(lat, lon)
        df = weather_data['hourly']
        
        df_local = df.copy()
        df_local['time_local'] = df_local['time'].dt.tz_convert('Asia/Taipei') 
        
        night_df = df_local[
            (df_local['time_local'].dt.hour >= 18) | 
            (df_local['time_local'].dt.hour <= 5)
        ].reset_index(drop=True)
        
        results = []
        
        for _, row in night_df.iterrows():
            time = row['time']
            high_cloud = row['high_cloud']
            mid_cloud = row['mid_cloud']
            low_cloud = row['low_cloud']
            visibility = row['visibility']

            score = 0
            reasons = [] # 注意：這裡不再加入 Bortle Reason

            # 條件 A: 總雲量 (滿分 70)
            total_cloud = high_cloud + mid_cloud + low_cloud
            
            if total_cloud <= 10:
                score += 70
                reasons.append("總雲量極少")
            # ... (其他雲量邏輯與先前相同) ...
            elif total_cloud <= 20:
                score += 40
                reasons.append("雲量稀疏")
            elif total_cloud <= 50:
                score += 10
                reasons.append("雲層稍厚")
            else:
                reasons.append("❌ 雲層太厚")
                continue 

            # 條件 B: 能見度 (滿分 30)
            if visibility >= 24000: 
                score += 30
                reasons.append("空氣極度通透")
            elif visibility >= 15000:
                score += 15
                reasons.append("空氣通透良好")
            
            # 額外扣分：低空霧霾
            if low_cloud > 5:
                score -= 10
                reasons.append("低空有霧/霾")

            # ⭐ 新增：應用安全檢查
            # 此時分數只反映氣象條件 (純粹度)
            score, reasons = apply_safety_checks(row, score, reasons)

            # 此處不再有 max_score_cap 限制
            score = int(max(0, min(100, score)))
            
            if score < 60:
                continue 
            
            level = "⭐️ 普通觀星"
            if score >= 90: level = "🔭 頂級星空 (必衝)"
            elif score >= 75: level = "✨ 良好夜景 (推薦)"
            
            results.append(StarNightItem(
                datetime=row['time_local'].strftime("%Y-%m-%d %H:%M"),
                level=level,
                score=score,
                reasons=" | ".join(reasons),
                raw_cloud=f"高{int(high_cloud)}/中{int(mid_cloud)}/低{int(low_cloud)}"
            ))
        
        return results

    def _calculate_halo_prob(self, lat: float, lon: float) -> List[HaloOutput]:
        weather_data = fetch_weather_sdk(lat, lon)
        df = weather_data['hourly']
        results = []

        for _, row in df.iterrows():
            time = row['time']
            high_cloud = row['high_cloud']
            mid_cloud = row['mid_cloud']
            low_cloud = row['low_cloud']
            
            score = 0
            reasons = []

            # 條件 A: 冰晶雲 (高空雲 - 滿分 70)
            if 60 <= high_cloud <= 100 and mid_cloud < 40:
                score += 70
                reasons.append("高空雲量充足 (冰晶雲潛力)")
            elif 30 <= high_cloud <= 60 and mid_cloud < 20:
                score += 40
                reasons.append("高空雲層稀疏")
            else:
                reasons.append("❌ 高空雲量不符")
                continue 

            # 條件 B: 光路通暢 (中低空無雲 - 滿分 30)
            if low_cloud < 10 and mid_cloud < 10:
                score += 30
                reasons.append("中低空光路極通暢")
            elif low_cloud < 20 and mid_cloud < 30:
                score += 15
                reasons.append("中低空光路良好")
            else:
                score -= 10
                reasons.append("中低空雲量偏高")

            score, reasons = apply_safety_checks(row, score, reasons)

            score = int(max(0, min(100, score)))
            
            if score < 60:
                continue
                
            level = "☁️ 普通光學"
            if score >= 90: level = "⭕️ 頂級日/月暈 (必衝)"
            elif score >= 75: level = "✨ 良好光學 (推薦)"

            results.append(HaloOutput(
                datetime=time.astimezone(timezone(timedelta(hours=8))).strftime("%Y-%m-%d %H:%M"),
                level=level,
                score=score,
                reasons=" | ".join(reasons),
                raw_cloud=f"高{int(high_cloud)}/中{int(mid_cloud)}/低{int(low_cloud)}"
            ))

        return results
    
    def _calculate_iridescent_cloud_prob(self, lat: float, lon: float) -> List[IridescentCloudOutput]:
        weather_data = fetch_weather_sdk(lat, lon)
        df = weather_data['hourly']
        results = []

        # 過濾白天時段 (通常日出後到日落前才可見)
        df_local = df.copy()
        df_local['time_local'] = df_local['time'].dt.tz_convert('Asia/Taipei') 
        day_df = df_local[
            (df_local['time_local'].dt.hour >= 8) & 
            (df_local['time_local'].dt.hour <= 18)
        ].reset_index(drop=True)
        
        for _, row in day_df.iterrows():
            time = row['time']
            high_cloud = row['high_cloud']
            mid_cloud = row['mid_cloud']
            low_cloud = row['low_cloud']
            
            score = 0
            reasons = []

            # 條件 A (核心): 中空雲量 (滿分 60)
            if 30 <= mid_cloud <= 70:
                score += 60
                reasons.append("✅ 中空雲量適中 (繞射潛力高)")
            elif 70 < mid_cloud <= 90:
                score += 30
                reasons.append("中空雲稍厚")
            elif mid_cloud < 20:
                reasons.append("❌ 中空雲太少")
                continue

            # 條件 B: 遮蔽物檢查 (低空和高空雲) (滿分 40)
            total_blockage = low_cloud + high_cloud
            if total_blockage < 20:
                score += 40
                reasons.append("光路極通暢")
            elif total_blockage < 50:
                score += 20
                reasons.append("高/低空雲量稀疏")
            else:
                score -= 10
                reasons.append("❌ 雲層遮蔽嚴重")
            
            # 應用通用安全檢查
            score, reasons = apply_safety_checks(row, score, reasons)

            score = int(max(0, min(100, score)))
            
            if score < 60:
                continue
                
            level = "☁️ 普通機會"
            if score >= 85: level = "🌈 大景 (必衝)"
            elif score >= 70: level = "✨ 良好機會 (推薦)"

            results.append(IridescentCloudOutput(
                datetime=row['time_local'].strftime("%Y-%m-%d %H:%M"),
                level=level,
                score=score,
                reasons=" | ".join(reasons),
                raw_mid_cloud=int(mid_cloud)
            ))

        return results

    def get_full_prediction(self, lat: float, lon: float, alt: float) -> FullPredictionResponse:
        """
        統一呼叫所有五種預測方法並整合結果。
        """
        
        fire_result = self._calculate_fire_cloud_prob(lat, lon)
        sea_result = self._calculate_sea_of_clouds_prob(lat, lon, alt)
        star_result = self._calculate_star_night_prob(lat, lon)
        halo_result = self._calculate_halo_prob(lat, lon)
        iridescent_result = self._calculate_iridescent_cloud_prob(lat, lon) # <-- ���增呼叫

        return FullPredictionResponse(
            location=f"Lat: {lat}, Lon: {lon}, Alt: {alt}m",
            fire_cloud_sunset=fire_result,
            sea_of_clouds_hourly=sea_result,
            starry_night_hourly=star_result,
            atmospheric_optics_hourly=halo_result,
            iridescent_cloud_hourly=iridescent_result # <-- 新增結果
        )