from fastapi import APIRouter, Depends
from models.user import UserResponse
from routes.auth import get_current_active_user

router = APIRouter(prefix="/api", tags=["protected"])

@router.get("/profile")
async def get_user_profile(current_user: UserResponse = Depends(get_current_active_user)):
    """Get current user's profile information"""
    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "is_active": current_user.is_active,
        "created_at": current_user.created_at,
        "last_login": getattr(current_user, 'last_login', None)
    }