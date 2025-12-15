# Database Directory

This directory contains local database files and indices for the InLaw Legal Advisor system.

## Structure

- `documents/` - Store legal documents (PDFs, DOCX files) here for RAG processing
- `faiss_index/` - Contains FAISS vector database indices (auto-generated)

## Setup

1. Place your legal documents in the `documents/` folder
2. Run the document loader script to index the documents:
   ```bash
   python backend/services/document_loader.py
   ```

## Supported Document Formats

- PDF (.pdf)
- Word Documents (.docx)
- Text files (.txt)

## Notes

- The FAISS index will be automatically created when you run the document loader
- You can re-run the loader anytime to update the index with new documents
- Large document collections may take time to process
