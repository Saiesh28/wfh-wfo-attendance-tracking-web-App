from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
import os
from dotenv import load_dotenv




load_dotenv()

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/auth/login"
)

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM")


def get_current_user(
        token: str = Depends(
            oauth2_scheme
        )
):

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        return payload

    except JWTError:
        raise HTTPException(
            status_code=401,
            detail="Invalid token"
        )
    
def manager_only(
    current_user: dict = Depends(get_current_user)
):

    if current_user["role"] != "manager":
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )
    
    return current_user
    

def admin_only(
    current_user: dict = Depends(get_current_user)
):

    if current_user["role"] != "admin":

        raise HTTPException(
            status_code=403,
            detail="Admin access only"
        )

    return current_user


def leadership_only(
    current_user: dict = Depends(get_current_user)
):

    if current_user["role"] not in ["leader", "admin"]:

        raise HTTPException(
            status_code=403,
            detail="Leadership access only"
        )

    return current_user