# Chrome Extension Installation Instructions

## Step-by-Step Installation

### 1. Extract the ZIP File
   - **IMPORTANT**: Right-click `job-extractor-extension.zip` and select "Extract All..."
   - Choose a location (e.g., Desktop or Documents folder)
   - Click "Extract"
   - You should now see a folder with files like: `manifest.json`, `background.js`, `content.js`, etc.

### 2. Open Chrome Extensions Page
   - Open Google Chrome
   - Go to: `chrome://extensions/`
   - OR: Click the three dots (⋮) > More Tools > Extensions

### 3. Enable Developer Mode
   - Toggle "Developer mode" ON (top-right corner)
   - You should see new buttons appear: "Load unpacked", "Pack extension", etc.

### 4. Load the Extension
   - Click "Load unpacked" button
   - **Select the FOLDER** that contains the extracted files (NOT the zip file!)
   - Select the folder that has `manifest.json` inside it
   - Click "Select Folder"

### 5. Verify Installation
   - You should see "Job Details Extractor & Poster" extension appear in the list
   - Make sure it's enabled (toggle should be ON)

### 6. How to Use
   - The extension works by clicking the extension icon in Chrome toolbar
   - It will inject a sidebar on the page
   - **Works on**: LinkedIn, Gmail, Outlook, and other job boards

## Troubleshooting

### Extension not showing up?
   - Make sure you extracted the ZIP file first
   - Make sure you selected the FOLDER (not the zip file) when clicking "Load unpacked"
   - Check that the folder contains `manifest.json`

### Extension loads but nothing happens when clicking icon?
   1. Open Chrome DevTools (F12)
   2. Go to Console tab
   3. Click the extension icon
   4. Check for any error messages in the console
   5. Also check: chrome://extensions/ > Click "Errors" button (if any errors show)

### Extension icon not visible?
   - Click the puzzle piece icon (🧩) in Chrome toolbar
   - Find "Job Details Extractor & Poster"
   - Click the pin icon (📌) to pin it to toolbar

### Still having issues?
   - Make sure you're on a valid page (LinkedIn, Gmail, etc.) when clicking the extension
   - Try refreshing the page after loading the extension
   - Reload the extension: chrome://extensions/ > Click the refresh icon on the extension card

