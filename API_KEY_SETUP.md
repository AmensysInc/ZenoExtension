# OpenAI API Key Setup

## For Team Members

This extension requires an OpenAI API key to function. Follow these steps to configure it:

### Option 1: Set via Chrome Storage (Recommended)

1. Open the extension popup
2. Look for API Key configuration field
3. Enter your OpenAI API key
4. Click Save

### Option 2: Manual Configuration

1. Open Chrome DevTools (F12)
2. Go to Console tab
3. Run this command:
```javascript
chrome.storage.sync.set({ openaiApiKey: 'your-api-key-here' });
```

### Option 3: Direct Code Edit (Not Recommended)

If you need to hardcode the key temporarily:
1. Open `background.js`
2. Find the line: `let DEFAULT_OPENAI_KEY = '';`
3. Replace with: `let DEFAULT_OPENAI_KEY = 'your-api-key-here';`
4. Do the same in `content.js`

## Getting an OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key (you won't see it again!)
5. Use it in one of the methods above

## Security Note

**Never commit API keys to the repository!** Always use Chrome storage or environment variables.

