from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.utils.security import hash_password
from app.utils.security import verify_password
from app.utils.jwt import create_access_token
from app.database import get_db
from app.models.user import User
from app.schemas.user import UserCreate
from app.dependencies import admin_only

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


@router.post("/register")
def register(
    user: UserCreate,
    db: Session = Depends(get_db)
):
    try:
        # Check if email already exists
        existing_user = db.query(User).filter(
            User.email == user.email
        ).first()

        if existing_user:
            raise HTTPException(
                status_code=422,
                detail="Email already exists"
            )

        # Create new user
        new_user = User(
            name=user.name,
            email=user.email,
            password=hash_password(user.password),
            role=user.role
        )

        # If role requires a team, ensure it's provided
        if user.role in ("employee", "manager"):
            if not user.team:
                raise HTTPException(
                    status_code=422,
                    detail="Team is required for employees and managers"
                )
            new_user.team = user.team

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        return {
            "message": "User registered successfully",
            "user_id": new_user.id,
            "email": new_user.email,
            "name": new_user.name,
            "role": new_user.role,
            "team": new_user.team
        }
    
    except HTTPException:
        raise
    
    except IntegrityError as e:
        db.rollback()
        raise HTTPException(
            status_code=422,
            detail="Email already exists or invalid data"
        )
    
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Registration failed: {str(e)}"
        )


@router.post("/login")
def login(
    email: str,
    password: str,
    db: Session = Depends(get_db)
):
    try:
        user = db.query(User).filter(
            User.email == email
        ).first()

        if not user:
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        if not verify_password(
            password,
            user.password
        ):
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        token = create_access_token(
            {
                "sub": user.email,
                "role": user.role,
                "user_id": user.id
            }
        )

        return {
            "access_token": token,
            "token_type": "bearer",
            "role": user.role,
            "user_id": user.id
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Login failed: {str(e)}"
        )


@router.post("/admin/register")
def admin_register(
    user: UserCreate,
    current_user: dict = Depends(admin_only),
    db: Session = Depends(get_db)
):
    """
    Admin-only endpoint to register new users of any role.
    This allows admins to create leader, manager, and employee accounts.
    """
    try:
        # Check if email already exists
        existing_user = db.query(User).filter(
            User.email == user.email
        ).first()

        if existing_user:
            raise HTTPException(
                status_code=422,
                detail="Email already exists"
            )

        # Create new user
        new_user = User(
            name=user.name,
            email=user.email,
            password=hash_password(user.password),
            role=user.role
        )

        # Set team based on role
        if user.role in ("employee", "manager"):
            if not user.team:
                raise HTTPException(
                    status_code=422,
                    detail="Team is required for employees and managers"
                )
            new_user.team = user.team
        elif user.role == "leader":
            # Leader users get "leader" team
            new_user.team = "leader"
        elif user.role == "admin":
            # Admin users get "admin" team
            new_user.team = "admin"

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        return {
            "message": "User registered successfully by admin",
            "user_id": new_user.id,
            "email": new_user.email,
            "name": new_user.name,
            "role": new_user.role,
            "team": new_user.team
        }
    
    except HTTPException:
        raise
    
    except IntegrityError as e:
        db.rollback()
        raise HTTPException(
            status_code=422,
            detail="Email already exists or invalid data"
        )
    
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Registration failed: {str(e)}"
        )