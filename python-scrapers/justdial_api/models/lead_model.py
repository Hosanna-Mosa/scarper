from pydantic import BaseModel, Field
from typing import Optional

class Lead(BaseModel):
    name: str = Field(alias="Salon Name")
    phone: Optional[str] = Field(None, alias="Phone")
    email: Optional[str] = Field(None, alias="Email")
    website: Optional[str] = Field(None, alias="Website")
    address: Optional[str] = Field(None, alias="Address")
    rating: Optional[str] = Field(None, alias="Rating")
    category: Optional[str] = Field(None, alias="Category")
    source_query: Optional[str] = Field(None, alias="Source Query")
    source_url: Optional[str] = Field(None, alias="Source URL")

    class Config:
        populate_by_name = True
