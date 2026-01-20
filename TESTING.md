# Testing Guide

## Step 1: Load the Extension in Chrome

1. Open Google Chrome
2. Go to `chrome://extensions/` (paste in address bar and press Enter)
3. **Enable "Developer mode"** (toggle in top-right corner)
4. Click **"Load unpacked"** button
5. Navigate to: `C:\Users\vijay\job-extractor-extension`
6. Click "Select Folder"
7. The extension should now appear in your extensions list ✅

## Step 2: Test the Extension

### Option A: Test with Test Page (Easiest)
1. The test page should have opened automatically (`test-page.html`)
2. If not, open: `C:\Users\vijay\job-extractor-extension\test-page.html` in Chrome
3. Click the **extension icon** in Chrome toolbar (puzzle piece icon)
4. Click **"Extract from Current Page"**
5. You should see extracted job details populate!

### Option B: Test with Real Job Sites
1. Go to any of these sites:
   - LinkedIn job posting: `https://www.linkedin.com/jobs/`
   - Indeed: `https://www.indeed.com/`
   - Glassdoor: `https://www.glassdoor.com/`
2. Open any job posting
3. Click the extension icon
4. Click "Extract from Current Page"
5. Review the extracted data

### Option C: Test with Gmail (LinkedIn Email)
1. Open Gmail
2. Open an email with a job posting
3. Click the extension icon
4. Click "Extract from Current Page"

## Step 3: Configure Job Site API (Optional for Testing)

1. Click the extension icon
2. Enter your Job Site API URL (if you have one)
3. Click "Save"
4. Extract a job
5. Click "Post to Job Site" to test posting

## What to Check

✅ Extension loads without errors
✅ Extension icon appears in toolbar
✅ Popup opens when clicking icon
✅ "Extract from Current Page" button works
✅ Job details are extracted (title, role, skills, requirements)
✅ OpenAI enhancement works (should improve extraction quality)
✅ Form fields are populated correctly
✅ Can edit extracted data
✅ Can save jobs locally

## Troubleshooting

- **Extension not loading?** Check Chrome console for errors (F12 → Console tab)
- **Extraction not working?** Make sure you're on a supported page
- **OpenAI errors?** Check browser console for API errors
- **Can't see extension icon?** Click the puzzle piece icon → pin the extension

## Expected Results

When you extract from the test page, you should see:
- **Title**: "Senior Software Engineer - Full Stack"
- **Role**: "Full-time, Remote"
- **Skills**: "JavaScript, React, Node.js, SQL, PostgreSQL, AWS, Docker, Kubernetes, Git, Agile, Scrum"
- **Requirements**: List of requirements from the page

The OpenAI enhancement should make the extraction more accurate and structured.

