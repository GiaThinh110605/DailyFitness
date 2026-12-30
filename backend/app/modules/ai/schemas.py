from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=1000)
    conversation_id: UUID | None = None


class CitationItem(BaseModel):
    source: str
    category: str


class ChatResponse(BaseModel):
    conversation_id: UUID
    user_message_id: UUID
    assistant_message_id: UUID
    reply: str
    citations: list[CitationItem]


class MessageItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    role: str
    content: str
    citations: list[CitationItem] | None = None
    created_at: datetime


class ConversationSummary(BaseModel):
    id: UUID
    title: str
    updated_at: datetime
    message_count: int


class ConversationDetail(BaseModel):
    id: UUID
    title: str
    messages: list[MessageItem]
