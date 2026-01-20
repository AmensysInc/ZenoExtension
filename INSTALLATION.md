# Quick Installation Guide

## Step 1: Load the Extension

1. Open Google Chrome
2. Go to `chrome://extensions/` (paste this in the address bar)
3. Enable **Developer mode** (toggle switch in the top-right corner)
4. Click **"Load unpacked"** button
5. Navigate to and select the `job-extractor-extension` folder
6. The extension should now appear in your extensions list

## Step 2: Configure the Extension

1. Click the extension icon in your Chrome toolbar (or find it in the extensions menu)
2. **Set up OpenAI API Key (Optional but Recommended)**:
   - Get your API key from https://platform.openai.com/api-keys
   - Paste it in the "OpenAI API Key" field
   - Click "Save"
   - This improves extraction accuracy significantly

3. **Set up Your Job Site API URL**:
   - Enter your job posting site's API endpoint
   - Example: `https://your-site.com/api/jobs`
   - Click "Save"

## Step 3: Use the Extension

1. Navigate to any job posting:
   - LinkedIn job page
   - Indeed job page
   - Glassdoor job page
   - Gmail with a job email open
   - Any other job board

2. Click the extension icon

3. Click **"Extract from Current Page"**

4. Review and edit the extracted details:
   - Job Title
   - Role (Full-time, Remote, etc.)
   - Skills
   - Requirements

5. Click **"Post to Job Site"** to submit

## Troubleshooting

- **Extension not working?** Make sure you're on a supported site (LinkedIn, Indeed, Gmail, etc.)
- **Extraction not accurate?** Add your OpenAI API key for better results
- **Can't post jobs?** Check that your Job Site API URL is correct and accessible
- **Icons missing?** The extension works without icons. You can add custom icons later if needed.

## Your Job Site API Format

Your API should accept POST requests with this JSON:

```json
{
  "title": "Job Title",
  "role": "Full-time, Remote",
  "skills": "JavaScript, React, Node.js",
  "requirements": "Job requirements text...",
  "extractedAt": "2024-01-01T00:00:00.000Z"
}
```

