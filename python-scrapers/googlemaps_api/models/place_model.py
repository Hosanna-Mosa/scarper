from pydantic import BaseModel
from typing import Optional, List

class Place(BaseModel):
    title: str
    categoryName: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    postalCode: Optional[str] = None
    phoneUnformatted: Optional[str] = None
    website: Optional[str] = None
    totalScore: Optional[float] = None
    reviewsCount: Optional[int] = None
    url: Optional[str] = None
    permanentlyClosed: Optional[bool] = None
    temporarilyClosed: Optional[bool] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    openingHours: Optional[List] = None
