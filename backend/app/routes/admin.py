from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.dependencies import admin_only

router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)

@router.get("/users")

def get_users(

    current_user: dict =
    Depends(admin_only),

    db: Session =
    Depends(get_db)
):

    return db.query(
        User
    ).all()

@router.delete("/user/{user_id}")

def delete_user(

    user_id: int,

    current_user: dict =
    Depends(admin_only),

    db: Session =
    Depends(get_db)
):

    user = db.query(
        User
    ).filter(
        User.id == user_id
    ).first()

    if not user:

        return {
            "message":
            "User not found"
        }

    db.delete(user)
    db.commit()

    return {
        "message":
        "User deleted"
    }