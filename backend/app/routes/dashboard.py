from fastapi import APIRouter, Depends, HTTPException
from app.dependencies import (
    get_current_user
)

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


@router.get("/manager")
def manager_dashboard(
        current_user: dict =
        Depends(get_current_user)
):

    if current_user["role"] != "manager":
        return {
            "message": "Access denied"
        }

    return {
        "message": "Manager dashboard"
    }