// Background Service Worker
// Handles OpenAI API calls (avoids CSP issues from content scripts)

// OpenAI API Key - Get from storage or use placeholder
// Team members: Add your API key via chrome.storage or replace this value
let DEFAULT_OPENAI_KEY = '';

// Handle extension icon click - toggle sidebar
chrome.action.onClicked.addListener(async (tab) => {
  try {
    // Check if content script is ready
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'toggleSidebar' });
    if (!response || !response.success) {
      console.error('Failed to toggle sidebar:', response?.error);
    }
  } catch (error) {
    console.error('Error sending message to content script:', error);
    // Try to inject content script if it's not loaded
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });
      // Wait a bit and try again
      setTimeout(async () => {
        try {
          await chrome.tabs.sendMessage(tab.id, { action: 'toggleSidebar' });
        } catch (e) {
          console.error('Still failed after injection:', e);
        }
      }, 500);
    } catch (injectError) {
      console.error('Failed to inject content script:', injectError);
    }
  }
});

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'cleanDescription') {
    // Handle AI consolidation request from content script
    consolidateDescription(request.text, request.title)
      .then(description => {
        sendResponse({ success: true, description });
      })
      .catch(error => {
        console.error('Background: AI consolidation failed:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep message channel open for async response
  }
  
  if (request.action === 'extractSkills') {
    // Extract skills using AI
    extractSkillsWithAI(request.text, request.title)
      .then(skills => {
        sendResponse({ success: true, skills });
      })
      .catch(error => {
        console.error('Background: Skills extraction failed:', error);
        sendResponse({ success: false, error: error.message, skills: 'N/A' });
      });
    return true;
  }
  
  return false;
});

// Consolidate description using OpenAI API
async function consolidateDescription(rawText, title) {
  // Get API key from storage or use default
  const stored = await chrome.storage.sync.get(['openaiApiKey']);
  const apiKey = stored.openaiApiKey || DEFAULT_OPENAI_KEY;
  if (!apiKey || !rawText) {
    throw new Error('Missing API key or text');
  }

  try {
    const prompt = `Extract and consolidate the ACTUAL job description from the following text. 
IMPORTANT: Return ONLY the job description, requirements, and responsibilities that are ACTUALLY MENTIONED in the text below.
Do NOT generate or create new content. Do NOT make up job descriptions.
Only extract what is explicitly written in the text.
Remove contact information, greetings (like "Hi", "Hello", "Hope you are doing well"), email signatures, and UI elements.
Keep the original structure and details from the text.

Job Title: ${title || 'N/A'}

Text to process:
${rawText.substring(0, 4000)}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are a helpful assistant that extracts job descriptions from text. You MUST ONLY extract what is actually written in the text. Do NOT generate, create, or make up any content. Do NOT add information that is not in the text.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 1500,
        temperature: 0.3
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    if (data.choices && data.choices[0] && data.choices[0].message) {
      return data.choices[0].message.content.trim();
    }

    throw new Error('No response from OpenAI');
  } catch (error) {
    console.error('Background: OpenAI API call failed:', error);
    throw error;
  }
}

// Extract skills using OpenAI API
async function extractSkillsWithAI(text, title) {
  // Get API key from storage or use default
  const stored = await chrome.storage.sync.get(['openaiApiKey']);
  const apiKey = stored.openaiApiKey || DEFAULT_OPENAI_KEY;
  if (!apiKey || !text) {
    throw new Error('Missing API key or text');
  }

  try {
    const prompt = `Extract ONLY the technical skills, programming languages, frameworks, tools, and technologies mentioned in the following job description or responsibilities. 
Return a comma-separated list of skills. If no skills are explicitly mentioned, return "N/A".
Do NOT include skills that are not mentioned in the text.

Job Title: ${title || 'N/A'}

Text to analyze:
${text.substring(0, 2000)}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are a helpful assistant that extracts technical skills from job descriptions. Return only skills that are explicitly mentioned.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 200,
        temperature: 0.2
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    if (data.choices && data.choices[0] && data.choices[0].message) {
      const skills = data.choices[0].message.content.trim();
      return skills === 'N/A' || skills.length === 0 ? 'N/A' : skills;
    }

    throw new Error('No response from OpenAI');
  } catch (error) {
    console.error('Background: Skills extraction failed:', error);
    throw error;
  }
}
