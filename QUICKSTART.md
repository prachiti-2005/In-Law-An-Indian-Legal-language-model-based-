# Quick Start Guide - InLaw Legal Advisor

## 🚀 Quick Setup (5 minutes)

### Step 1: Install Dependencies

**Backend:**
```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
```

**Frontend:**
```bash
cd frontend
npm install
```

### Step 2: Environment Setup

The `.env` files are already configured with your MongoDB and Google API credentials.

**Backend**: `backend/.env` ✓ Already configured
**Frontend**: `frontend/.env` ✓ Already configured

### Step 3: Start the Application

**Terminal 1 - Backend:**
```bash
cd backend
venv\Scripts\activate
python main.py
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### Step 4: Access the Application

1. Open your browser: `http://localhost:5173`
2. Sign up for a new account
3. Login and start chatting!

## ✅ What's Already Configured

- ✅ MongoDB Atlas connection
- ✅ Google Gemini AI API key
- ✅ JWT authentication
- ✅ CORS settings
- ✅ Database paths
- ✅ Environment variables

## 📋 Testing Checklist

- [ ] Backend running on http://localhost:8000
- [ ] Frontend running on http://localhost:5173
- [ ] Can register a new account
- [ ] Can login successfully
- [ ] Can create a new conversation
- [ ] Can send messages and get AI responses
- [ ] Can view chat history in sidebar
- [ ] Can delete conversations

## 🔧 Common Issues

### Port Already in Use
```bash
# If port 8000 is taken, change APP_PORT in backend/.env
APP_PORT=8001

# Update frontend/.env accordingly
VITE_API_URL=http://localhost:8001
```

### Module Not Found Error
```bash
# Make sure virtual environment is activated
cd backend
venv\Scripts\activate
pip install -r requirements.txt
```

### MongoDB Connection Error
- Verify your internet connection
- Check if MongoDB URL is correct in `backend/.env`

## 🎯 Next Steps

1. **Add Legal Documents** (Optional):
   - Place PDF/DOCX files in `database/documents/`
   - Run: `python backend/services/document_loader.py`

2. **Explore Features**:
   - Create multiple conversations
   - Test RAG responses with legal queries
   - Check the chat history sidebar

3. **API Documentation**:
   - Visit: `http://localhost:8000/docs`
   - Interactive API documentation with Swagger UI

## 📞 Need Help?

- Check `README.md` for detailed documentation
- Check `database/README.md` for document setup
- Verify all environment variables are set correctly
- Ensure MongoDB Atlas is accessible

## 🎉 You're Ready!

The application is now fully set up with:
- User authentication and registration
- Persistent chat history stored in MongoDB
- AI-powered legal advisory using RAG
- Modern React frontend with chat interface

Start asking legal questions and explore the features!
