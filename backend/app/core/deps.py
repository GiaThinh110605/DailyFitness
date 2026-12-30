from typing import Annotated
from uuid import UUID
from fastapi import Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user_id

DbDep = Annotated[Session, Depends(get_db)]
CurrentUserDep = Annotated[UUID, Depends(get_current_user_id)]
