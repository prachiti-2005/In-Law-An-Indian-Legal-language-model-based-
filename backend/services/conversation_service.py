from typing import List, Optional
from datetime import datetime
from bson import ObjectId
from config.database import Database, CONVERSATIONS_COLLECTION
from models.conversation import (
    ConversationInDB, 
    ConversationResponse, 
    ConversationListItem,
    ConversationCreate,
    ConversationUpdate,
    Message
)

class ConversationService:
    def __init__(self):
        self._collection = None
    
    @property
    def collection(self):
        if self._collection is None:
            self._collection = Database.get_collection(CONVERSATIONS_COLLECTION)
        return self._collection
    
    async def create_conversation(self, user_id: str, data: ConversationCreate) -> ConversationResponse:
        """Create a new conversation for a user"""
        conversation_dict = {
            "user_id": user_id,
            "title": data.title or "New Conversation",
            "messages": [],
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
            "is_archived": False
        }
        
        result = await self.collection.insert_one(conversation_dict)
        conversation_dict["_id"] = str(result.inserted_id)

        return ConversationResponse(**conversation_dict)
    
    async def get_conversation(self, conversation_id: str, user_id: str) -> Optional[ConversationResponse]:
        """Get a specific conversation by ID"""
        try:
            conversation = await self.collection.find_one({
                "_id": ObjectId(conversation_id),
                "user_id": user_id
            })
            
            if conversation:
                conversation["_id"] = str(conversation["_id"])
                return ConversationResponse(**conversation)
            return None
        except Exception:
            return None
    
    async def get_user_conversations(
        self, 
        user_id: str, 
        skip: int = 0, 
        limit: int = 50,
        include_archived: bool = False
    ) -> List[ConversationListItem]:
        """Get all conversations for a user"""
        query = {"user_id": user_id}
        if not include_archived:
            query["is_archived"] = False
        
        cursor = self.collection.find(query).sort("updated_at", -1).skip(skip).limit(limit)
        conversations = await cursor.to_list(length=limit)
        
        result = []
        for conv in conversations:
            messages = conv.get("messages", [])
            last_message = messages[-1]["content"] if messages else None
            
            result.append(ConversationListItem(
                _id=str(conv["_id"]),
                title=conv["title"],
                created_at=conv["created_at"],
                updated_at=conv["updated_at"],
                message_count=len(messages),
                last_message_preview=last_message[:100] if last_message else None
            ))
        
        return result
    
    async def add_message(
        self, 
        conversation_id: str, 
        user_id: str, 
        message: Message
    ) -> Optional[ConversationResponse]:
        """Add a message to a conversation"""
        try:
            message_dict = message.model_dump()
            
            result = await self.collection.update_one(
                {
                    "_id": ObjectId(conversation_id),
                    "user_id": user_id
                },
                {
                    "$push": {"messages": message_dict},
                    "$set": {"updated_at": datetime.utcnow()}
                }
            )
            
            if result.modified_count > 0:
                return await self.get_conversation(conversation_id, user_id)
            return None
        except Exception as e:
            print(f"Error adding message: {e}")
            return None
    
    async def update_conversation(
        self, 
        conversation_id: str, 
        user_id: str, 
        data: ConversationUpdate
    ) -> Optional[ConversationResponse]:
        """Update conversation details"""
        update_data = {}
        
        if data.title is not None:
            update_data["title"] = data.title
        if data.is_archived is not None:
            update_data["is_archived"] = data.is_archived
        
        if not update_data:
            return await self.get_conversation(conversation_id, user_id)
        
        update_data["updated_at"] = datetime.utcnow()
        
        try:
            result = await self.collection.update_one(
                {
                    "_id": ObjectId(conversation_id),
                    "user_id": user_id
                },
                {"$set": update_data}
            )
            
            if result.modified_count > 0:
                return await self.get_conversation(conversation_id, user_id)
            return None
        except Exception:
            return None
    
    async def delete_conversation(self, conversation_id: str, user_id: str) -> bool:
        """Delete a conversation"""
        try:
            result = await self.collection.delete_one({
                "_id": ObjectId(conversation_id),
                "user_id": user_id
            })
            return result.deleted_count > 0
        except Exception:
            return False
    
    async def generate_conversation_title(self, first_message: str) -> str:
        """Generate a title from the first message"""
        # Simple title generation - take first 50 chars or until punctuation
        title = first_message.strip()[:50]
        if len(first_message) > 50:
            title += "..."
        return title

# Create singleton instance
conversation_service = ConversationService()
