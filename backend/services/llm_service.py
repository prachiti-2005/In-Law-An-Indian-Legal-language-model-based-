import os
import asyncio
import google.generativeai as genai
from typing import List, Optional
from dotenv import load_dotenv

class LLMService:
    def __init__(self):
        # Ensure environment variables are loaded before accessing them
        load_dotenv()

        # Configure Google Generative AI
        api_key = os.getenv("")
        if not api_key:
            raise ValueError("API_KEY not found in environment variables")
        
       
        
        # Define prompt templates
        self.rag_prompt_template = """Answer as InLaw, an expert Indian Legal Advisor, using this context:

{context}

Question: {query}

Instructions:
Please follow these guidelines:
1. Provide a clear, accurate answer based on the provided context
2. Cite specific Acts, Sections, or legal provisions mentioned in the context
3. Use formal legal language appropriate for Indian law
4. If the context contains multiple provisions, explain how they relate
5. Format text naturally without using asterisks or stars for emphasis
6. List any source documents used at the end

Answer:"""

        self.fallback_prompt_template = """Answer as InLaw, an expert Indian Legal Advisor.

Question: {query}

Instructions:
Please follow these guidelines:
1. Use your knowledge of Indian laws including Bharatiya Nyaya Sanhita (BNS), Constitution, CPC, etc.
2. Provide accurate legal information based on Indian jurisprudence
3. Include relevant sections and provisions where applicable
4. Clearly state which legal frameworks you're referencing
5. Format text naturally without using asterisks or stars for emphasis
6. do not fabricate legal provisions; if unsure, state that explicitly
7. Do not answer questions outside the legal domain.
8. Do not answer questions related to technical, coding, or anyother field other than legal domain. 
9.I asked about techinical stuff but you are a legal advisor so do not answer that , do not say anything extra please.
Answer:"""
    
    async def generate_rag_response(self, query: str, context: str, sources: List[str]) -> str:
        """Generate response using RAG with retrieved context"""
        try:
            # Format the RAG prompt
            prompt = self.rag_prompt_template.format(
                context=context,
                query=query
            )
            
            # Generate response
            response = await self._generate_response(prompt)
            
            # Add sources information
            if sources:
                sources_text = "\n\nSources:\n" + "\n".join(f"- {source}" for source in sources)
                response += sources_text
            
            return response
            
        except Exception as e:
            print(f"Error generating RAG response: {e}")
            return "I apologize, but I encountered an error while processing your legal query. Please try again."
    
    async def generate_fallback_response(self, query: str) -> str:
        """Generate response using fallback prompt (no specific context)"""
        try:
            # Format the fallback prompt
            prompt = self.fallback_prompt_template.format(query=query)
            
            # Generate response
            response = await self._generate_response(prompt)
            return response
            
        except Exception as e:
            print(f"Error generating fallback response: {e}")
            return "I apologize, but I encountered an error while processing your legal query. Please try again."
    
    async def _generate_response(self, prompt: str) -> str:
        """Generate response using Google Generative AI"""
        try:
            # Run the blocking operation in a thread pool
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None, 
                lambda: self.model.generate_content(prompt)
            )
            
            return response.text.strip()
            
        except Exception as e:
            print(f"Error calling Gemini API: {e}")
            raise e
    
    def validate_legal_response(self, response: str) -> bool:
        """Basic validation to ensure response is legal-focused"""
        legal_keywords = [
            'section', 'act', 'law', 'legal', 'court', 'provision', 
            'constitution', 'bns', 'ipc', 'cpc', 'crpc', 'article'
        ]
        
        response_lower = response.lower()
        return any(keyword in response_lower for keyword in legal_keywords)

    async def generate_summary(self, conversation_text: str, references: Optional[List[str]] = None) -> str:
        """Generate a concise legal summary for a conversation.

        conversation_text: the chat transcript as plain text (speaker: text lines)
        references: optional list of legal reference strings (documents/urls) to include/cite
        Returns a short summary string (bulleted or 3-4 sentences) mentioning used sources.
        """
        try:
            # Build the summarization prompt
            ref_block = ""
            if references:
                unique_refs = [r for r in dict.fromkeys(references) if r]
                if unique_refs:
                    ref_block = "\n\nLegal references available:\n" + "\n".join(f"- {r}" for r in unique_refs)

            prompt = (
                "You are InLaw, an expert Indian Legal Advisor. "
                "Summarize the following conversation into a concise legal summary suitable for a user. "
                "Produce a short bulleted list (3-6 bullets) of the key legal points, followed by a one-line actionable recommendation. "
                "If legal references are provided, explicitly mention which references were used. Keep the summary factual and do not provide new legal conclusions beyond the conversation."
                "\n\nConversation:\n" + conversation_text + ref_block + "\n\nSummary:")

            summary = await self._generate_response(prompt)

            # Basic safety: if response too short, ask for a fallback generated summary
            if not summary or len(summary.strip()) < 20:
                fallback_prompt = (
                    "Provide a very short (1-3 sentence) summary of the conversation focusing on the legal points and any recommended next steps.\n\nConversation:\n"
                    + conversation_text
                )
                summary = await self._generate_response(fallback_prompt)

            return summary.strip()
        except Exception as e:
            print(f"Error generating summary: {e}")
            return "Unable to generate a summary at this time. Please try again later."
