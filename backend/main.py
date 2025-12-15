from fastapi import FastAPI, HTTPException
from fastapi import UploadFile, File, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio
from typing import List, Optional
import os
from dotenv import load_dotenv

from config.database import Database
from services.rag_service import RAGService
from services.llm_service import LLMService
from services.document_loader import DocumentLoader
from routes.auth import router as auth_router
from routes.auth import get_current_active_user
from routes.protected import router as protected_router
from routes.conversation import router as conversation_router
from models.user import UserResponse
from pathlib import Path
from typing import List

# Load environment variables
load_dotenv()

app = FastAPI(
    title="InLaw - Indian Legal Advisor API",
    description="RAG-based Indian Legal Advisory System",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:3000")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
rag_service = RAGService()
llm_service = LLMService()

# Include routers
app.include_router(auth_router)
app.include_router(protected_router)
app.include_router(conversation_router)


# Request/response models used by ask endpoints
class QuestionRequest(BaseModel):
    question: str

class AnswerResponse(BaseModel):
    answer: str
    sources: List[str]
    retrieval_score: Optional[float] = None
    used_rag: bool


@app.post("/documents/upload")
async def upload_documents(
    files: List[UploadFile] = File(...),
    current_user: UserResponse = Depends(get_current_active_user)
):
    """Upload one or more documents and rebuild the RAG index.

    Files are saved under the configured DATABASE_PATH (./database by default).
    After saving, the FAISS index is rebuilt so newly uploaded documents can be retrieved.
    """
    try:
        db_path = Path(os.getenv("DATABASE_PATH", "./database"))
        docs_dir = db_path / "documents"
        docs_dir.mkdir(parents=True, exist_ok=True)

        saved_files = []
        for upload in files:
            dest = docs_dir / upload.filename
            contents = await upload.read()
            with open(dest, 'wb') as f:
                f.write(contents)
            saved_files.append(str(dest.name))

        # Rebuild the FAISS index (best-effort; may take time)
        await rag_service._build_new_index()

        return {"status": "ok", "saved": saved_files}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload documents: {e}")



@app.post("/documents/upload_inline")
async def upload_documents_inline(
    files: List[UploadFile] = File(...),
    current_user: UserResponse = Depends(get_current_active_user)
):
    """Upload documents, extract their text and return the extracted content immediately.

    This endpoint saves the files under database/documents, returns extracted text for each file,
    and triggers a background FAISS index rebuild so documents become available for retrieval.
    """
    try:
        db_path = Path(os.getenv("DATABASE_PATH", "./database"))
        docs_dir = db_path / "documents"
        docs_dir.mkdir(parents=True, exist_ok=True)

        loader = DocumentLoader()
        extracted_texts = []
        saved_files = []

        for upload in files:
            dest = docs_dir / upload.filename
            contents = await upload.read()
            with open(dest, 'wb') as f:
                f.write(contents)
            saved_files.append(str(dest.name))

            # Extract text from saved file
            try:
                text = await loader._load_single_document(dest)
            except Exception as e:
                text = ""
            extracted_texts.append({"file": dest.name, "text": text})

        # Trigger background rebuild of index (do not await to keep response snappy)
        try:
            asyncio.create_task(rag_service._build_new_index())
        except Exception:
            # fallback to synchronous rebuild if create_task not available
            try:
                await rag_service._build_new_index()
            except Exception as e:
                print("Index rebuild failed:", e)

        return {"status": "ok", "saved": saved_files, "extracted": extracted_texts}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload documents inline: {e}")


@app.post("/ask-with-context", response_model=AnswerResponse)
async def ask_with_context(request: QuestionRequest):
    """Ask a question with supplied context (no RAG retrieval required).

    Body: { question: str, context: str }
    """
    try:
        data = request.question.strip()
        # The incoming request.question field may be used to pass a JSON-like combined payload.
        # Expect format: question##CONTEXT_SEPARATOR##context_text
        separator = "__CONTEXT__SEP__"
        if separator in data:
            q, ctx = data.split(separator, 1)
            question = q.strip()
            context = ctx.strip()
        else:
            # No context provided
            raise HTTPException(status_code=400, detail="No context provided. Use separator to pass context.")

        # Use LLM service to generate response with provided context as RAG context
        answer = await llm_service.generate_rag_response(question, context, [])

        return AnswerResponse(answer=answer, sources=[], retrieval_score=None, used_rag=False)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing ask-with-context: {e}")

class QuestionRequest(BaseModel):
    question: str

class AnswerResponse(BaseModel):
    answer: str
    sources: List[str]
    retrieval_score: Optional[float] = None
    used_rag: bool

@app.on_event("startup")
async def startup_event():
    """Initialize services on startup"""
    # Connect to MongoDB
    await Database.connect()
    
    # Initialize RAG service
    await rag_service.initialize()
    
    print("Application startup complete")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    await Database.disconnect()
    print("Application shutdown complete")

@app.get("/")
async def root():
    return {"message": "InLaw - Indian Legal Advisor API is running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "InLaw Legal Advisor"}

@app.post("/ask", response_model=AnswerResponse)
async def ask_legal_question(request: QuestionRequest):
    """
    Process a legal question using RAG or fallback to reasoning
    """
    try:
        question = request.question.strip()
        if not question:
            raise HTTPException(status_code=400, detail="Question cannot be empty")
        
        # Try RAG retrieval first
        retrieval_result = await rag_service.retrieve_documents(question)
        
        retrieval_threshold = float(os.getenv("RETRIEVAL_THRESHOLD", 0.7))
        
        if retrieval_result.score >= retrieval_threshold:
            # Use RAG prompt with retrieved context
            answer = await llm_service.generate_rag_response(
                question, 
                retrieval_result.context,
                retrieval_result.sources
            )
            return AnswerResponse(
                answer=answer,
                sources=retrieval_result.sources,
                retrieval_score=retrieval_result.score,
                used_rag=True
            )
        else:
            # Fallback to reasoning without specific context
            answer = await llm_service.generate_fallback_response(question)
            return AnswerResponse(
                answer=answer,
                sources=[],
                retrieval_score=retrieval_result.score,
                used_rag=False
            )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing question: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app, 
        host=os.getenv("APP_HOST", "localhost"),
        port=int(os.getenv("APP_PORT", 8000)),
        reload=False  # Disable reload to allow startup to complete
    )
