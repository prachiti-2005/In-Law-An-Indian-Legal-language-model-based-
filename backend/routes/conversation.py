from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List
from models.conversation import (
    ConversationCreate,
    ConversationResponse,
    ConversationListItem,
    ConversationUpdate,
    MessageCreate,
    Message,
    ConversationSummary
)
from models.user import UserResponse
from services.conversation_service import conversation_service
from services.rag_service import RAGService
from services.llm_service import LLMService
from routes.auth import get_current_active_user
import os

router = APIRouter(prefix="/conversations", tags=["conversations"])

# Initialize services
rag_service = RAGService()
llm_service = LLMService()

@router.post("/", response_model=ConversationResponse, status_code=status.HTTP_201_CREATED)
async def create_conversation(
    data: ConversationCreate,
    current_user: UserResponse = Depends(get_current_active_user)
):
    """Create a new conversation"""
    try:
        conversation = await conversation_service.create_conversation(
            user_id=str(current_user.id),
            data=data
        )
        return conversation
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating conversation: {str(e)}"
        )

@router.get("/", response_model=List[ConversationListItem])
async def get_conversations(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    include_archived: bool = False,
    current_user: UserResponse = Depends(get_current_active_user)
):
    """Get all conversations for the current user"""
    try:
        conversations = await conversation_service.get_user_conversations(
            user_id=str(current_user.id),
            skip=skip,
            limit=limit,
            include_archived=include_archived
        )
        return conversations
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching conversations: {str(e)}"
        )

@router.get("/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(
    conversation_id: str,
    current_user: UserResponse = Depends(get_current_active_user)
):
    """Get a specific conversation"""
    conversation = await conversation_service.get_conversation(
        conversation_id=conversation_id,
        user_id=str(current_user.id)
    )
    
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )
    
    return conversation

@router.post("/{conversation_id}/messages", response_model=ConversationResponse)
async def add_message_to_conversation(
    conversation_id: str,
    message_data: MessageCreate,
    current_user: UserResponse = Depends(get_current_active_user)
):
    """Add a message to a conversation and get AI response"""
    try:
        # Verify conversation exists
        conversation = await conversation_service.get_conversation(
            conversation_id=conversation_id,
            user_id=str(current_user.id)
        )
        
        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found"
            )
        
        question = message_data.question.strip()
        if not question:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Question cannot be empty"
            )
        
        # Add user message
        user_message = Message(
            role="user",
            content=question
        )
        
        await conversation_service.add_message(
            conversation_id=conversation_id,
            user_id=str(current_user.id),
            message=user_message
        )
        
        # Generate AI response using RAG
        retrieval_result = await rag_service.retrieve_documents(question)
        retrieval_threshold = float(os.getenv("RETRIEVAL_THRESHOLD", 0.7))
        
        if retrieval_result.score >= retrieval_threshold:
            # Use RAG prompt with retrieved context
            answer = await llm_service.generate_rag_response(
                question,
                retrieval_result.context,
                retrieval_result.sources
            )
            
            assistant_message = Message(
                role="assistant",
                content=answer,
                sources=retrieval_result.sources,
                retrieval_score=retrieval_result.score,
                used_rag=True
            )
        else:
            # Fallback to reasoning without specific context
            answer = await llm_service.generate_fallback_response(question)
            
            assistant_message = Message(
                role="assistant",
                content=answer,
                retrieval_score=retrieval_result.score,
                used_rag=False
            )
        
        # Add assistant message
        updated_conversation = await conversation_service.add_message(
            conversation_id=conversation_id,
            user_id=str(current_user.id),
            message=assistant_message
        )
        
        # Auto-generate title from first message if still "New Conversation"
        if len(conversation.messages) == 0 and conversation.title == "New Conversation":
            title = await conversation_service.generate_conversation_title(question)
            await conversation_service.update_conversation(
                conversation_id=conversation_id,
                user_id=str(current_user.id),
                data=ConversationUpdate(title=title)
            )
            updated_conversation = await conversation_service.get_conversation(
                conversation_id=conversation_id,
                user_id=str(current_user.id)
            )
        
        return updated_conversation
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing message: {str(e)}"
        )

@router.patch("/{conversation_id}", response_model=ConversationResponse)
async def update_conversation(
    conversation_id: str,
    data: ConversationUpdate,
    current_user: UserResponse = Depends(get_current_active_user)
):
    """Update conversation details"""
    conversation = await conversation_service.update_conversation(
        conversation_id=conversation_id,
        user_id=str(current_user.id),
        data=data
    )
    
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )
    
    return conversation

@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation(
    conversation_id: str,
    current_user: UserResponse = Depends(get_current_active_user)
):
    """Delete a conversation"""
    success = await conversation_service.delete_conversation(
        conversation_id=conversation_id,
        user_id=str(current_user.id)
    )
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )
    
    return None


@router.post("/{conversation_id}/summarize", response_model=ConversationSummary)
async def summarize_conversation(
    conversation_id: str,
    current_user: UserResponse = Depends(get_current_active_user)
):
    """Generate a concise legal summary for a conversation using available legal references."""
    try:
        conversation = await conversation_service.get_conversation(
            conversation_id=conversation_id,
            user_id=str(current_user.id)
        )

        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found"
            )

        # Build conversation text
        msgs = conversation.messages or []
        conversation_text = "\n".join(f"{m.role}: {m.content}" for m in msgs)

        # Collect any sources mentioned in assistant messages
        sources = []
        for m in msgs:
            if getattr(m, 'sources', None):
                sources.extend(m.sources or [])

        summary = await llm_service.generate_summary(conversation_text, sources)

        return ConversationSummary(summary=summary)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error generating summary: {str(e)}"
        )
