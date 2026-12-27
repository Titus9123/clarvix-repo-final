from datetime import datetime
from enum import Enum
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field, HttpUrl


class ServiceType(str, Enum):
    DIGITAL_AUDIT = "digital_audit"
    LEAD_GENERATION = "lead_generation"
    AI_REVENUE_OPTIMIZATION = "ai_revenue_optimization"
    ADTECH_CONTROL_TOWER = "adtech_control_tower"


class RequestStatus(str, Enum):
    NEW = "new"
    IN_REVIEW = "in_review"
    READY_TO_RUN = "ready_to_run"
    COMPLETED = "completed"
    FAILED = "failed"


class RunStatus(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    NEEDS_REVIEW = "needs_review"
    APPROVED = "approved"
    FAILED = "failed"


class ServiceRequestCreate(BaseModel):
    service_type: ServiceType
    client_name: str = Field(min_length=2, max_length=120)
    website_url: HttpUrl | None = None
    business_description: str = Field(min_length=10, max_length=3000)
    revenue_model: str = Field(min_length=3, max_length=1000)
    main_concern: str = Field(min_length=3, max_length=1000)
    input_payload: dict[str, Any] = Field(default_factory=dict)


class ServiceRequestOut(BaseModel):
    id: UUID
    service_type: ServiceType
    status: RequestStatus
    client_name: str
    website_url: str | None
    business_description: str
    revenue_model: str
    main_concern: str
    input_payload: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class RequestStatusUpdate(BaseModel):
    status: RequestStatus


class WorkflowRunCreate(BaseModel):
    request_id: UUID
    run_input: dict[str, Any] = Field(default_factory=dict)


class WorkflowRunOut(BaseModel):
    id: UUID
    request_id: UUID
    service_type: ServiceType
    run_status: RunStatus
    run_input: dict[str, Any]
    run_output: dict[str, Any]
    error_message: str | None
    started_at: datetime
    finished_at: datetime | None


class RunTransition(BaseModel):
    target_status: Literal["queued", "running", "needs_review", "approved", "failed"]
    run_output: dict[str, Any] = Field(default_factory=dict)
    error_message: str | None = None


class ReportCreate(BaseModel):
    request_id: UUID
    run_id: UUID
    service_type: ServiceType
    report_json: dict[str, Any]
    report_markdown: str = Field(min_length=10)
    version: int = Field(ge=1, default=1)


class ReportOut(BaseModel):
    id: UUID
    request_id: UUID
    run_id: UUID
    service_type: ServiceType
    report_json: dict[str, Any]
    report_markdown: str
    version: int
    created_at: datetime


class AdTechConnectionCreate(BaseModel):
    provider: Literal["ga4", "search_console", "gtm", "meta_ads"]
    external_account_ref: str = Field(min_length=1, max_length=255)
    secret_ref: str = Field(min_length=1, max_length=255)


class AdTechMonitorCreate(BaseModel):
    cadence: Literal["daily", "weekly", "monthly"] = "weekly"


class AdTechPublicIntake(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=3, max_length=254)
    website: HttpUrl
    plan: Literal["public_scan", "verify_lite", "monitor", "control_tower"] = "public_scan"
    notes: str = Field(default="", max_length=3000)
    lang: str = Field(default="en", min_length=2, max_length=5)


class AdTechPaymentWebhook(BaseModel):
    payment_id: UUID
    provider_payment_id: str = Field(min_length=1, max_length=255)
    status: Literal["paid", "failed", "cancelled"]
    amount_minor: int = Field(ge=0)
    currency: str = Field(min_length=3, max_length=3)
    signature: str = Field(min_length=16, max_length=512)
    plan: Literal["public_scan", "verify_lite", "monitor", "control_tower"] | None = None


class AdTechReviewUpdate(BaseModel):
    status: Literal["pending", "in_progress", "resolved", "rejected"]
    assigned_to: str | None = Field(default=None, max_length=120)
    comment: str | None = Field(default=None, max_length=1000)


class AdTechEntityCreate(BaseModel):
    entity_type: Literal["agency", "client", "site", "connection"]
    name: str = Field(min_length=1, max_length=200)
    parent_id: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)
