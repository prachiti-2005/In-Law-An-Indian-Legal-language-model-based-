from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from typing import Dict, Any
from datetime import timedelta

from models.user import UserCreate, UserLogin, UserResponse, Token
from services.user_service import user_service
from services.auth_service import auth_service
from config.database import Database

router = APIRouter(prefix="/auth", tags=["authentication"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserCreate):
    """Register a new user"""
    try:
        # Create user
        user = await user_service.create_user(user_data)
        return user
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating user: {str(e)}"
        )

@router.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    """Login user and return access token"""
    # Authenticate user
    user = await user_service.authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )
    
    # Update last login
    await user_service.update_user_last_login(str(user.id))
    
    # Generate tokens
    user_data = {
        "sub": user.email,
        "user_id": str(user.id),
        "email": user.email,
        "full_name": user.full_name
    }
    
    tokens = auth_service.generate_tokens(user_data)
    return Token(**tokens)

@router.post("/refresh", response_model=Token)
async def refresh_token(refresh_token: str):
    """Refresh access token using refresh token"""
    # Verify refresh token
    payload = auth_service.verify_token(refresh_token, token_type="refresh")
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )
    
    # Get user from database
    user = await user_service.get_user_by_email(payload.get("sub"))
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive"
        )
    
    # Generate new tokens
    user_data = {
        "sub": user.email,
        "user_id": str(user.id),
        "email": user.email,
        "full_name": user.full_name
    }
    
    tokens = auth_service.generate_tokens(user_data)
    return Token(**tokens)

@router.get("/me", response_model=UserResponse)
async def get_current_user(token: str = Depends(oauth2_scheme)):
    """Get current authenticated user"""
    # Verify access token
    payload = auth_service.verify_token(token, token_type="access")
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Get user from database
    user = await user_service.get_user_by_email(payload.get("sub"))
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Convert internal UserInDB to public UserResponse with string _id
    try:
        user_dict = user.model_dump(by_alias=True)
    except Exception:
        # Fallback if user is a raw dict
        user_dict = dict(user)

    if "_id" in user_dict:
        user_dict["_id"] = str(user_dict["_id"])

    return UserResponse(**user_dict)

@router.post("/logout")
async def logout(token: str = Depends(oauth2_scheme)):
    """Logout user (invalidate token)"""
    # In a production environment, you might want to:
    # 1. Store the token in a blacklist
    # 2. Remove it from Redis cache
    # 3. Add it to a revoked tokens collection
    
    # For now, we'll just return a success message
    # The client should remove the token from storage
    return {"message": "Successfully logged out"}

async def get_current_active_user(token: str = Depends(oauth2_scheme)) -> UserResponse:
    """Dependency to get current active user"""
    user = await get_current_user(token)
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )
    return user