"""Pydantic request/response schemas for every route."""
from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field


# ---- auth ----
class RegisterRequest(BaseModel):
    phone: str = Field(pattern=r"^\d{10}$")
    pin: str = Field(pattern=r"^\d{4}$")
    shop_name: str


class LoginRequest(BaseModel):
    phone: str = Field(pattern=r"^\d{10}$")
    pin: str = Field(pattern=r"^\d{4}$")


class ShopOut(BaseModel):
    id: str
    name: str
    language: str


class AuthResponse(BaseModel):
    token: str
    shop: ShopOut


# ---- products ----
class ProductIn(BaseModel):
    name: str
    unit: str = "pcs"
    stock_qty: float = 0
    cost_price: Optional[float] = None
    sell_price: Optional[float] = None
    low_stock_at: float = 5


class ProductPatch(BaseModel):
    name: Optional[str] = None
    unit: Optional[str] = None
    cost_price: Optional[float] = None
    sell_price: Optional[float] = None
    low_stock_at: Optional[float] = None


class StockChangeIn(BaseModel):
    qty_change: float
    note: Optional[str] = None


class ProductOut(BaseModel):
    id: str
    name: str
    unit: str
    stock_qty: float
    cost_price: Optional[float]
    sell_price: Optional[float]
    low_stock_at: float
    is_low_stock: bool
    created_at: datetime


# ---- customers ----
class CustomerIn(BaseModel):
    name: str
    phone: Optional[str] = None


class CustomerOut(BaseModel):
    id: str
    name: str
    phone: Optional[str]
    balance: float
    created_at: datetime
    last_payment_at: Optional[datetime] = None


class LedgerEntryOut(BaseModel):
    id: str
    kind: str
    amount: float
    note: Optional[str]
    created_at: datetime
    running_balance: float


# ---- sales ----
class SaleIn(BaseModel):
    item_name: str
    qty: float = 1
    unit: Optional[str] = None
    unit_price: Optional[float] = None
    total: float
    payment_mode: Literal["cash", "upi", "udhaar"] = "cash"
    customer_name: Optional[str] = None
    customer_id: Optional[str] = None
    product_id: Optional[str] = None


class SaleOut(BaseModel):
    id: str
    product_id: Optional[str]
    item_name: str
    qty: float
    unit: Optional[str]
    unit_price: Optional[float]
    total: float
    payment_mode: str
    customer_id: Optional[str]
    source: str
    created_at: datetime


# ---- expenses ----
class ExpenseIn(BaseModel):
    category: str
    amount: float = Field(gt=0)
    note: Optional[str] = None


class ExpenseOut(BaseModel):
    id: str
    category: str
    amount: float
    note: Optional[str]
    source: str
    created_at: datetime


# ---- udhaar ----
class UdhaarIn(BaseModel):
    customer_name: Optional[str] = None
    customer_id: Optional[str] = None
    kind: Literal["given", "received"]
    amount: float = Field(gt=0)
    note: Optional[str] = None


class UdhaarOut(BaseModel):
    id: str
    customer_id: str
    kind: str
    amount: float
    note: Optional[str]
    created_at: datetime


# ---- voice ----
class ParsedCommand(BaseModel):
    intent: str
    confidence: float
    item: Optional[str] = None
    qty: Optional[float] = None
    unit: Optional[str] = None
    amount: Optional[float] = None
    unit_price: Optional[float] = None
    customer: Optional[str] = None
    payment_mode: Optional[str] = None
    category: Optional[str] = None
    missing: list[str] = Field(default_factory=list)
    # Populated when a field's extracted raw text was close to a known name
    # but not confidently - field name -> {"raw": extracted text, "candidates":
    # near-matches}. Never silently guessed; "raw" lets /voice/confirm learn
    # an alias once a human says which candidate (if any) it actually meant.
    ambiguous: Optional[dict[str, dict]] = None
    language: str = "hinglish"


class VoiceCommandIn(BaseModel):
    text: str
    dry_run: bool = False
    language: Optional[str] = None


class VoiceConfirmIn(BaseModel):
    log_id: str
    overrides: Optional[dict[str, Any]] = None


class VoiceCommandOut(BaseModel):
    status: str
    log_id: str
    parsed: ParsedCommand
    result: Optional[dict[str, Any]] = None
    reply_text: str
    speak: bool = True
    warning: Optional[str] = None


class VoiceLogOut(BaseModel):
    id: str
    raw_text: str
    intent: Optional[str]
    confidence: Optional[float]
    status: Optional[str]
    created_at: datetime


# ---- dashboard / reports ----
class DayPoint(BaseModel):
    date: str
    sales: float
    expenses: float


class DashboardSummary(BaseModel):
    date: str
    sales_total: float
    expenses_total: float
    cogs: float
    profit: float
    profit_is_estimate: bool
    udhaar_outstanding: float
    top_debtors: list[dict[str, Any]]
    low_stock: list[dict[str, Any]]
    top_items: list[dict[str, Any]]
    sales_by_payment_mode: dict[str, float]
    last_7_days: list[DayPoint]


class DailyReportRow(BaseModel):
    date: str
    sales: float
    expenses: float
    profit: float
    credit_given: float
    credit_received: float


# ---- generic error ----
class ErrorResponse(BaseModel):
    error: str
    message: str
