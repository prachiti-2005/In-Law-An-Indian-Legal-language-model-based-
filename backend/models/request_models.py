from pydantic import BaseModel, Field
from typing import List, Optional

class QuestionRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1000)

class AnswerResponse(BaseModel):
    answer: str
    sources: List[str]
    retrieval_score: Optional[float] = None
    used_rag: bool