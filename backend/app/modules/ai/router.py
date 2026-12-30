from uuid import UUID
from fastapi import APIRouter, status
from app.core.deps import CurrentUserDep, DbDep
from app.modules.ai.schemas import (
    ChatRequest,
    ChatResponse,
    ConversationDetail,
    ConversationSummary,
)
from app.modules.ai.service import (
    delete_conversation,
    delete_message,
    generate_coach_reply,
    get_conversation,
    list_conversations,
)

router = APIRouter(prefix="/ai", tags=["AI Coach"])


@router.get("/conversations", response_model=list[ConversationSummary])
def get_conversations(db: DbDep, user_id: CurrentUserDep):
    return list_conversations(db=db, user_id=user_id)


@router.get("/conversations/{conversation_id}", response_model=ConversationDetail)
def get_conversation_detail(
    conversation_id: UUID,
    db: DbDep,
    user_id: CurrentUserDep,
):
    return get_conversation(db=db, user_id=user_id, conversation_id=conversation_id)


@router.post("/conversations", response_model=ChatResponse)
def chat_with_coach(
    payload: ChatRequest,
    db: DbDep,
    user_id: CurrentUserDep,
):
    return generate_coach_reply(
        db=db,
        user_id=user_id,
        message=payload.message,
        conversation_id=payload.conversation_id,
    )


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_conversation(
    conversation_id: UUID,
    db: DbDep,
    user_id: CurrentUserDep,
):
    delete_conversation(db=db, user_id=user_id, conversation_id=conversation_id)


@router.delete("/messages/{message_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_message(
    message_id: UUID,
    db: DbDep,
    user_id: CurrentUserDep,
):
    delete_message(db=db, user_id=user_id, message_id=message_id)
