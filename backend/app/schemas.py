from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    description: str
    image_url: str


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    brand: str
    gender: Literal["men", "women", "unisex"] | str
    description: str
    price: float
    sizes: str
    color: str
    stock: int
    image_url: str
    rating: float
    category_id: int
    category: CategoryOut


class OrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    size: str = Field(min_length=1, max_length=16)
    quantity: int = Field(gt=0, le=20)


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    customer_email: EmailStr
    customer_phone: str = Field(min_length=8, max_length=40)
    shipping_address: str = Field(min_length=5, max_length=255)
    items: list[OrderItemCreate] = Field(min_length=1)


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    size: str
    quantity: int
    unit_price: float


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_name: str
    customer_email: str
    customer_phone: str
    shipping_address: str
    total_amount: float
    status: str
    message: str = "Vous serez appelé pour confirmer votre commande."
    created_at: datetime
    items: list[OrderItemOut]
