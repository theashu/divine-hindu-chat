# OpenAI API Key Setup Guide

## Where to Store Your OpenAI API Key

Your OpenAI API key should be stored in a `.env` file in the `backend/ChatBackend/` directory.

## Step-by-Step Setup

### 1. Create the .env file

Navigate to the backend directory and create a `.env` file:

```bash
cd backend/ChatBackend
touch .env
```

### 2. Add Your API Key

Open the `.env` file and add your OpenAI API key:

```bash
OPENAI_API_KEY=sk-your-actual-api-key-here
```

**Important:** Replace `sk-your-actual-api-key-here` with your actual OpenAI API key.

### 3. Get Your OpenAI API Key

If you don't have an API key yet:

1. Go to https://platform.openai.com/api-keys
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key (you'll only see it once!)
5. Paste it into your `.env` file

### 4. Example .env File

Your `.env` file should look like this:

```
OPENAI_API_KEY=sk-proj-abc123xyz789...
```

**⚠️ SECURITY WARNING:**
- Never commit the `.env` file to git
- Never share your API key publicly
- The `.env` file is already in `.gitignore` (if configured)

## Alternative: Set Environment Variable Directly

If you prefer not to use a `.env` file, you can set the environment variable directly:

### On macOS/Linux:
```bash
export OPENAI_API_KEY=sk-your-actual-api-key-here
```

### On Windows (Command Prompt):
```cmd
set OPENAI_API_KEY=sk-your-actual-api-key-here
```

### On Windows (PowerShell):
```powershell
$env:OPENAI_API_KEY="sk-your-actual-api-key-here"
```

## Verify It's Working

After setting up your API key, restart your Django server:

```bash
python manage.py runserver
```

Then test the chat functionality. If the API key is correctly configured, you should receive AI responses.

## Troubleshooting

### "OpenAI API key is not configured"
- Make sure the `.env` file exists in `backend/ChatBackend/`
- Check that the file contains `OPENAI_API_KEY=sk-...`
- Make sure there are no spaces around the `=` sign
- Restart the Django server after creating/modifying the `.env` file

### "Invalid API key"
- Verify your API key is correct
- Check that you haven't accidentally included quotes around the key
- Make sure your OpenAI account has credits/billing set up

