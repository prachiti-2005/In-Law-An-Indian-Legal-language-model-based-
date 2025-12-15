import motor.motor_asyncio
from pymongo import MongoClient
import os
from typing import Optional

class Database:
    client: Optional[motor.motor_asyncio.AsyncIOMotorClient] = None
    database = None
    
    @classmethod
    async def connect(cls):
        """Connect to MongoDB"""
        try:
            mongo_url = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
            database_name = os.getenv("DATABASE_NAME", "inlaw_db")
            
            cls.client = motor.motor_asyncio.AsyncIOMotorClient(mongo_url)
            cls.database = cls.client[database_name]
            
            # Test connection
            await cls.client.admin.command('ping')
            print(f"Connected to MongoDB database: {database_name}")
            
        except Exception as e:
            print(f"Error connecting to MongoDB: {e}")
            raise e
    
    @classmethod
    async def disconnect(cls):
        """Disconnect from MongoDB"""
        if cls.client:
            cls.client.close()
            print("Disconnected from MongoDB")
    
    @classmethod
    def get_database(cls):
        """Get database instance"""
        if cls.database is None:
            raise RuntimeError("Database not connected. Call connect() first.")
        return cls.database
    
    @classmethod
    def get_collection(cls, collection_name: str):
        """Get a specific collection"""
        return cls.get_database()[collection_name]

# Database collections
USERS_COLLECTION = "users"
SESSIONS_COLLECTION = "sessions"
LEGAL_DOCUMENTS_COLLECTION = "legal_documents"
CONVERSATIONS_COLLECTION = "conversations"