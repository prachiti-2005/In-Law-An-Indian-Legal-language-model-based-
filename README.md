# InLaw--An-Indian-Legal-Language-Model-Based-On-Decoder-Only-Transformer

An AI-powered legal advisory system using RAG (Retrieval-Augmented Generation) technology to provide accurate legal information and advice based on Indian law documents.

## 🌟 Features

- **User Authentication**: Secure user registration and login with JWT tokens
- **Chat History**: Persistent conversation history stored in MongoDB
- **RAG-Powered Responses**: Retrieves relevant legal documents using FAISS vector database
- **AI-Powered Legal Advice**: Uses fintunded gemma LoRa model for answering deployed on google cloud run
- **Document Processing**: Support for PDF, DOCX, and TXT legal documents
- **Modern UI**: React + TypeScript frontend with Tailwind CSS
- **Fast API Backend**: Python FastAPI for high-performance API

## 📁 Project Structure

```
Final INLAW/
├── backend/                    # FastAPI backend
│   ├── config/                # Database and app configuration
│   │   └── database.py       # MongoDB connection
│   ├── models/                # Pydantic models
│   │   ├── user.py           # User models
│   │   ├── conversation.py   # Chat history models
│   │   └── request_models.py # API request models
│   ├── routes/                # API routes
│   │   ├── auth.py           # Authentication endpoints
│   │   ├── conversation.py   # Chat history endpoints
│   │   └── protected.py      # Protected routes
│   ├── services/              # Business logic
│   │   ├── auth_service.py   # JWT and password handling
│   │   ├── user_service.py   # User management
│   │   ├── conversation_service.py  # Chat history management
│   │   ├── rag_service.py    # RAG implementation
│   │   ├── llm_service.py    # AI model integration
│   │   └── document_loader.py # Document processing
│   ├── main.py               # FastAPI application
│   ├── requirements.txt      # Python dependencies
│   └── .env                  # Environment variables
├── frontend/                  # React frontend
│   ├── src/
│   │   ├── components/       # React components
│   │   │   ├── ChatHistorySidebar.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   ├── contexts/         # React contexts
│   │   │   └── AuthContext.tsx
│   │   ├── pages/            # Page components
│   │   │   ├── HomePage.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   ├── SignupPage.tsx
│   │   │   └── StartPage.tsx
│   │   ├── services/         # API services
│   │   │   └── api.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── .env
├── database/                  # Local database files
│   ├── documents/            # Store legal PDF/DOCX files here
│   ├── faiss_index/          # FAISS vector database (auto-generated)
│   └── README.md
├── .env                       # Root environment variables
└── README.md                  # This file
```

## 🚀 Installation & Setup

### Prerequisites

- Python 3.9+
- Node.js 18+
- MongoDB Atlas account (free tier works)
  
### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create and activate virtual environment:**
   ```bash
   # Windows
   python -m venv venv
   venv\Scripts\activate

   # Linux/Mac
   python3 -m venv venv
   source venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables:**
   
   Edit `backend/.env` file with your credentials:
 

5. **Prepare legal documents (Optional for testing):**
   ```bash
   # Place your legal PDF/DOCX files in database/documents/
   # Then run the document loader:
   python services/document_loader.py
   ```

6. **Start backend server:**
   ```bash
   python main.py
   ```
   
   Backend will run on `http://localhost:8000`

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment:**
   
   Edit `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:8000
   VITE_APP_NAME=InLaw
   ```

4. **Start development server:**
   ```bash
   npm run dev
   ```
   
   Frontend will run on `http://localhost:5173`


### Frontend (.env)

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:8000` |

## 📚 API Documentation

### Authentication Endpoints

- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `GET /auth/me` - Get current user info
- `POST /auth/logout` - Logout user
- `POST /auth/refresh` - Refresh access token

### Conversation Endpoints

- `POST /conversations/` - Create new conversation
- `GET /conversations/` - Get all user conversations
- `GET /conversations/{id}` - Get specific conversation
- `POST /conversations/{id}/messages` - Send message and get AI response
- `PATCH /conversations/{id}` - Update conversation (title, archive)
- `DELETE /conversations/{id}` - Delete conversation

### Legacy Endpoint

- `POST /ask` - Ask question without authentication (for testing)

## 🧪 Testing the Application

1. **Start both backend and frontend servers**

2. **Register a new account:**
   - Go to `http://localhost:5173`
   - Click "Sign Up"
   - Create an account

3. **Login and start chatting:**
   - Login with your credentials
   - Click "New Chat" to start a conversation
   - Ask legal questions
   - View chat history in the sidebar

## 🗄️ Database Schema

### Users Collection
```javascript
{
  _id: ObjectId,
  email: String,
  full_name: String,
  hashed_password: String,
  is_active: Boolean,
  created_at: DateTime,
  updated_at: DateTime,
  last_login: DateTime
}
```

### Conversations Collection
```javascript
{
  _id: ObjectId,
  user_id: String,
  title: String,
  messages: [
    {
      role: String,  // "user" or "assistant"
      content: String,
      timestamp: DateTime,
      sources: [String],
      retrieval_score: Float,
      used_rag: Boolean
    }
  ],
  created_at: DateTime,
  updated_at: DateTime,
  is_archived: Boolean
}
```

## 🛠️ Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **Motor** - Async MongoDB driver
- **PyMongo** - MongoDB driver
- **Passlib** - Password hashing
- **Python-Jose** - JWT tokens
- **Sentence-Transformers** - Text embeddings
- **FAISS** - Vector similarity search
- **LangChain** - AI application framework

### Frontend
- **React 19** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Axios** - HTTP client
- **Lucide React** - Icons

## 📝 Development Notes

### Adding Legal Documents

1. Place PDF/DOCX files in `database/documents/`
2. Run document loader: `python backend/services/document_loader.py`
3. FAISS index will be created/updated in `database/faiss_index/`

### Running in Production

1. **Update environment variables:**
   - Change `SECRET_KEY` to a strong random key
   - Update `MONGODB_URL` to production database
   - Set `DEBUG=False`
   - Update CORS settings

2. **Build frontend:**
   ```bash
   cd frontend
   npm run build
   ```

3. **Deploy backend:**
   - Use a production ASGI server like Uvicorn with Gunicorn
   - Set up reverse proxy with Nginx
   - Enable HTTPS

## 🔒 Security Considerations

- JWT tokens stored in localStorage
- Passwords hashed with bcrypt
- CORS configured for frontend origin
- Token expiration handling
- Protected routes with authentication

## 🐛 Troubleshooting

### Backend won't start
- Check if MongoDB connection string is correct
- Verify Python dependencies are installed
- Check if port 8000 is available

### Frontend can't connect to backend
- Verify backend is running on port 8000
- Check `VITE_API_URL` in frontend/.env
- Check CORS settings in backend

### RAG not working
- Ensure legal documents are in `database/documents/`
- Run document loader to create FAISS index

## 📄 License

This project is for educational purposes.

## 👥 Contributors

- Vedant Salke


Output ( Project Interface ) : 
![output2](https://github.com/user-attachments/assets/4fe1f86f-be77-4b80-8255-4dcb769de456)
![Interface](https://github.com/user-attachments/assets/ac7f5ac9-f522-4fa1-8fe6-62b94d07d1e7)
![Output 3](https://github.com/user-attachments/assets/fa5b3a24-f34c-439e-b0cf-2b5493646984)


