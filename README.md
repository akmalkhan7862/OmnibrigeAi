# OmniBridge AI — Universal Accessibility & Clarity Copilot

OmniBridge AI is an accessibility-first document clarity assistant built with **React + Vite**, **FastAPI**, **SQLite**, and **Microsoft Azure OpenAI** (with a complete local Demo Mode fallback).

## Features
- **Document Upload & Extraction:** Drag-and-drop PDF (PyMuPDF), DOCX (python-docx), and TXT files up to 10 MB, with privacy-first optional content storage.
- **AI Simplifier:** Plain-language explanations at Simple, Medium, and Detailed levels, plus key-term definitions.
- **Smart Summary:** Executive summary, key points, and critical highlights.
- **Language Translator:** Side-by-side translation into Tamil, Hindi, French, Spanish, German, Japanese, and Arabic.
- **Text-to-Speech:** Play, pause, stop, voice selection, speed control, and live sentence highlighting using the Browser Web Speech API.
- **Study Mode:** Revision notes, topic tags, interactive multiple-choice questions, and Q&A pairs.
- **Action Item Generator:** Extracts tasks into an interactive checklist.
- **AI Reading Assistant:** Document-grounded Q&A chat that cites quotes and explicitly states when an answer is not in the document.
- **Accessibility Settings:** Dyslexia-friendly reading font (`Atkinson Hyperlegible`), adjustable font size, line spacing, high-contrast mode, and comfortable reading mode.
- **History:** SQLite-backed processing history with reopen and delete support.

## Setup & Running Locally

### 1. Configure Environment (Optional for Demo Mode)
Copy `.env.example` to `.env` and add your Microsoft Azure OpenAI credentials if available:
```bash
cp .env.example .env
```
If credentials are left blank, OmniBridge AI runs in **Demo Mode (Local Fallback)**.

### 2. Start the Backend (FastAPI)
```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

### 3. Start the Frontend (React + Vite)
```bash
cd frontend
npm run dev
```
Open **http://localhost:5173** in your browser.
