# Job Details Extractor & Poster Extension

A Chrome browser extension that extracts job details from LinkedIn emails and job boards, then posts them to your job posting site.

## Features

- **Extract Job Details**: Automatically extracts job title, role, skills, and requirements from:
  - LinkedIn emails (Gmail)
  - LinkedIn job postings
  - Indeed job postings
  - Glassdoor job postings
  - Other generic job boards

- **AI-Powered Extraction**: Built-in OpenAI integration for intelligent data extraction (pre-configured)

- **Job Posting**: Post extracted jobs directly to your job site via API

- **Job Management**: Save and manage extracted jobs

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `job-extractor-extension` folder

## Configuration

1. Click the extension icon to open the popup
2. **OpenAI API Key**: 
   - ✅ **Pre-configured** - The extension comes with a built-in API key
   - No setup needed! Your team can use it directly.

3. **Job Site API URL**:
   - Enter your job posting site's API endpoint
   - Example: `https://your-site.com/api/jobs`
   - Click "Save"
   - This is the only configuration needed

## Usage

1. Navigate to a job posting (LinkedIn, Indeed, Gmail with job email, etc.)
2. Click the extension icon
3. Click "Extract from Current Page"
4. Review and edit the extracted details
5. Click "Post to Job Site" to submit

## API Integration

Your job site API should accept POST requests with this JSON format:

```json
{
  "title": "Senior Software Engineer",
  "role": "Full-time, Remote",
  "skills": "JavaScript, React, Node.js",
  "requirements": "5+ years of experience...",
  "extractedAt": "2024-01-01T00:00:00.000Z"
}
```

## File Structure

- `manifest.json` - Extension configuration
- `popup.html/css/js` - Extension popup UI
- `content.js` - Content script for extracting job details
- `background.js` - Background service worker
- `content.css` - Styles for content script

## Privacy

- All data is stored locally in your browser
- OpenAI API key is built into the extension code
- No data is sent to third parties except:
  - Your configured job site API
  - OpenAI API (for job extraction)

## License

MIT License - feel free to modify and use as needed.

