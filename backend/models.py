# models.py

from pydantic import BaseModel, Field
from typing import List, Optional

# --- 輔助模型 ---
class RawData(BaseModel):
    """火燒雲預測使用的原始氣象數據 (高雲, 低雲, 能見度)"""
    high: int
    low: int
    vis: int

# --- 輸出模型 ---
class FireCloudOutput(BaseModel):
    """火燒雲預測結果模型"""
    type: str = "Sunset Fire Cloud"
    datetime: str = Field(description="當地日落時間 (YYYY-MM-DD HH:MM)")
    level: str
    score: int
    reasons: str
    raw_data: RawData

class DailyInfo(BaseModel):
    """單日的日出日落等資訊，現在也包含火燒雲預測"""
    date: str = Field(description="日期 (YYYY-MM-DD)")
    sunrise: str = Field(description="當地日出時間 (YYYY-MM-DD HH:MM)")
    sunset: str = Field(description="當地日落時間 (YYYY-MM-DD HH:MM)")
    fire_cloud_sunrise: Optional[FireCloudOutput] = Field(description="當日日出的火燒雲預測")
    fire_cloud_sunset: Optional[FireCloudOutput] = Field(description="當日日落的火燒雲預測")

class SeaOfCloudsItem(BaseModel):
    """雲海預測的單個時段模型"""
    type: str = "Sea of Clouds"
    datetime: str
    level: str
    score: int
    reasons: str
    cloud_base_height: int
    observer_alt: int

class StarNightItem(BaseModel):
    """星空預測的單個時段模型 (純氣象分數)"""
    type: str = "Starry Night"
    datetime: str
    level: str
    score: int
    reasons: str
    raw_cloud: str
    
class HaloOutput(BaseModel):
    """日/月暈預測結果模型"""
    type: str = "Atmospheric Optics (Halo/Corona)"
    datetime: str
    level: str
    score: int
    reasons: str
    raw_cloud: str
    
# --- 總輸出模型 ---
class IridescentCloudOutput(BaseModel):
    """琉璃雲/彩虹雲預測模型"""
    type: str = "Iridescent Cloud (琉璃雲)"
    datetime: str
    level: str
    score: int
    reasons: str
    raw_mid_cloud: int

class FullPredictionResponse(BaseModel):
    """主 API 回應模型：包含所有五種預測結果"""
    location: str = Field(description="查詢的經緯度和海拔高度")
    daily_info: List[DailyInfo] = Field(description="包含今明兩天的日出日落及火燒雲資訊")
    sea_of_clouds_hourly: List[SeaOfCloudsItem]
    starry_night_hourly: List[StarNightItem]
    atmospheric_optics_hourly: List[HaloOutput]
    iridescent_cloud_hourly: List[IridescentCloudOutput]