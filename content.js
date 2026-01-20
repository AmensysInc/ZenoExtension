// Debug flag - set to false to reduce logging
const DEBUG = true; // Temporarily enabled to debug LinkedIn extraction

// Listen for messages from sidebar (page context)
window.addEventListener('message', async (event) => {
  // Only accept messages from same window
  if (event.source !== window) return;
  
  if (event.data && event.data.type === 'JOB_EXTRACTOR_SIDEBAR') {
    const message = event.data.data;
    
    if (message.action === 'extractJob') {
      // Handle extraction
      try {
        const result = await handleExtractJob();
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: result
        }, '*');
      } catch (error) {
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: false, error: error.message }
        }, '*');
      }
    } else if (message.action === 'saveUrl') {
      // Save URL
      try {
        await chrome.storage.sync.set({ jobSiteUrl: message.url });
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: true, message: 'URL saved successfully' }
        }, '*');
      } catch (error) {
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: false, error: error.message }
        }, '*');
      }
    } else if (message.action === 'reloadUrl') {
      // Reload URL
      try {
        const url = extractJobSiteUrl();
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: true, url: url }
        }, '*');
      } catch (error) {
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: false, error: error.message }
        }, '*');
      }
    } else if (message.action === 'saveUrl') {
      // Save URL (already handled above, but adding response)
      // This is handled in the saveUrl section above
    } else if (message.action === 'postAllJobs') {
      // Start posting jobs - fill the first job and wait for user to click "Post Job"
      try {
        const stored = await chrome.storage.local.get(['extractedJobs']);
        const jobs = stored.extractedJobs || [];
        
        if (jobs.length === 0) {
          window.postMessage({
            type: 'JOB_EXTRACTOR_RESPONSE',
            id: message.id,
            data: { success: false, error: 'No jobs to post' }
          }, '*');
          return;
        }
        
        // Check if we're on the job posting page
        if (!window.location.href.includes('zenoautoapply.com/manage-jobs')) {
          window.postMessage({
            type: 'JOB_EXTRACTOR_RESPONSE',
            id: message.id,
            data: { success: false, error: 'Please navigate to zenoautoapply.com/manage-jobs first' }
          }, '*');
          return;
        }
        
        // Store current job index (start with 0)
        await chrome.storage.local.set({ currentJobIndex: 0 });
        
        // Fill the first job
        await fillJobFormOnPage(jobs[0]);
        
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { 
            success: true, 
            currentIndex: 0,
            totalJobs: jobs.length,
            message: `Job 1 of ${jobs.length} filled. Click "Post Job" on the site, then click "Fill Next Job" in the sidebar.` 
          }
        }, '*');
      } catch (error) {
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: false, error: error.message }
        }, '*');
      }
    } else if (message.action === 'fillNextJob') {
      // Fill the next job in sequence
      try {
        const stored = await chrome.storage.local.get(['extractedJobs', 'currentJobIndex']);
        const jobs = stored.extractedJobs || [];
        const currentIndex = (stored.currentJobIndex || 0) + 1;
        
        if (currentIndex >= jobs.length) {
          window.postMessage({
            type: 'JOB_EXTRACTOR_RESPONSE',
            id: message.id,
            data: { 
              success: false, 
              error: 'All jobs have been filled!',
              allDone: true
            }
          }, '*');
          // Clear the current job index
          await chrome.storage.local.remove(['currentJobIndex']);
          return;
        }
        
        // Check if we're on the job posting page
        if (!window.location.href.includes('zenoautoapply.com/manage-jobs')) {
          window.postMessage({
            type: 'JOB_EXTRACTOR_RESPONSE',
            id: message.id,
            data: { success: false, error: 'Please navigate to zenoautoapply.com/manage-jobs first' }
          }, '*');
          return;
        }
        
        // Fill the next job
        await fillJobFormOnPage(jobs[currentIndex]);
        
        // Update current job index
        await chrome.storage.local.set({ currentJobIndex: currentIndex });
        
        const isLast = currentIndex === jobs.length - 1;
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { 
            success: true, 
            currentIndex: currentIndex,
            totalJobs: jobs.length,
            isLast: isLast,
            message: isLast 
              ? `Job ${currentIndex + 1} of ${jobs.length} filled (last job). Click "Post Job" on the site when done.`
              : `Job ${currentIndex + 1} of ${jobs.length} filled. Click "Post Job" on the site, then click "Fill Next Job" again.`
          }
        }, '*');
      } catch (error) {
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: false, error: error.message }
        }, '*');
      }
    } else if (message.action === 'clearAllJobs') {
      // Clear all jobs from storage
      try {
        await chrome.storage.local.set({ extractedJobs: [] });
        updateSidebarJobs([]);
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: true }
        }, '*');
      } catch (error) {
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: false, error: error.message }
        }, '*');
      }
    } else if (message.action === 'getJobs') {
      // Get jobs from storage and send to sidebar
      try {
        const stored = await chrome.storage.local.get(['extractedJobs']);
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: true, allJobs: stored.extractedJobs || [] }
        }, '*');
      } catch (error) {
        window.postMessage({
          type: 'JOB_EXTRACTOR_RESPONSE',
          id: message.id,
          data: { success: false, error: error.message, allJobs: [] }
        }, '*');
      }
    }
  }
  
  if (event.data && event.data.type === 'JOB_EXTRACTOR_UPDATE') {
    // Job was extracted, sidebar already updated in handleExtractJob
    // Just reload to show updated list
    loadJobsIntoSidebar();
  }
  
  if (event.data && event.data.type === 'JOB_EXTRACTOR_SIDEBAR_CLOSED') {
    // Sidebar was closed, ensure it's hidden
    const sidebar = document.getElementById('job-extractor-sidebar');
    if (sidebar) {
      sidebar.style.cssText += `
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      `;
      document.body.style.marginRight = '0';
    }
  }
});

// Inject sidebar when extension icon is clicked
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[Content] Received message:', request);
  if (request.action === 'toggleSidebar') {
    console.log('[Content] Toggle sidebar requested');
    // Check if sidebar already exists
    const existingSidebar = document.getElementById('job-extractor-sidebar');
    if (existingSidebar) {
      console.log('[Content] Sidebar exists, toggling visibility');
      // Toggle sidebar visibility
      const isVisible = existingSidebar.style.display !== 'none' && 
                       existingSidebar.style.visibility !== 'hidden' &&
                       window.getComputedStyle(existingSidebar).display !== 'none';
      
      if (isVisible) {
        // Hide sidebar - use strong CSS to ensure it's hidden
        existingSidebar.style.cssText += `
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
        `;
        document.body.style.marginRight = '0';
      } else {
        // Show sidebar
        existingSidebar.style.cssText += `
          display: flex !important;
          visibility: visible !important;
          opacity: 1 !important;
          pointer-events: auto !important;
        `;
        document.body.style.marginRight = '450px';
      }
      sendResponse({ success: true });
      return true;
    }
    
    // Inject sidebar script into page context
    console.log('[Content] Injecting sidebar script...');
    
    // For Gmail, wait a bit for the page to fully load (async handling)
    const injectSidebar = async () => {
      if (window.location.href.includes('gmail.com') || window.location.href.includes('mail.google.com')) {
        await new Promise(r => setTimeout(r, 500));
      }
      
      try {
        const script = document.createElement('script');
        const sidebarUrl = chrome.runtime.getURL('sidebar.js');
        console.log('[Content] Sidebar URL:', sidebarUrl);
        script.src = sidebarUrl;
        
        let responded = false;
      
      script.addEventListener('load', function() {
        this.remove();
        // Wait a bit for sidebar to initialize
        setTimeout(() => {
          const sidebar = document.getElementById('job-extractor-sidebar');
          if (sidebar) {
            // Load jobs into sidebar
            loadJobsIntoSidebar();
            if (!responded) {
              sendResponse({ success: true });
              responded = true;
            }
          } else {
            console.error('Sidebar element not found after script load');
            if (!responded) {
              sendResponse({ success: false, error: 'Sidebar not created' });
              responded = true;
            }
          }
        }, 300);
      });
      
      script.addEventListener('error', function() {
        console.error('Failed to load sidebar.js');
        if (!responded) {
          sendResponse({ success: false, error: 'Failed to load sidebar script' });
          responded = true;
        }
      });
      
      // Timeout fallback
      setTimeout(() => {
        if (!responded) {
          const sidebar = document.getElementById('job-extractor-sidebar');
          if (sidebar) {
            sendResponse({ success: true });
          } else {
            sendResponse({ success: false, error: 'Sidebar injection timeout' });
          }
          responded = true;
        }
      }, 2000);
      
        (document.head || document.documentElement).appendChild(script);
      } catch (error) {
        console.error('Error injecting sidebar script:', error);
        sendResponse({ success: false, error: error.message });
      }
    };
    
    // Call the async function
    injectSidebar();
    
    return true;
  }
});

// Load jobs into sidebar
async function loadJobsIntoSidebar() {
  const stored = await chrome.storage.local.get(['extractedJobs']);
  if (stored.extractedJobs) {
    updateSidebarJobs(stored.extractedJobs);
  }
}

// Update sidebar jobs list
function updateSidebarJobs(jobs) {
  const countEl = document.getElementById('job-count');
  const listEl = document.getElementById('extracted-jobs-list');
  const bulkActions = document.getElementById('bulk-actions');
  
  if (countEl) countEl.textContent = (jobs.length || 0).toString();
  if (bulkActions) bulkActions.style.display = (jobs.length > 0) ? 'flex' : 'none';
  
  if (listEl) {
    const escapeHtml = (text) => {
      const div = document.createElement('div');
      div.textContent = text || '';
      return div.innerHTML;
    };
    
    listEl.innerHTML = (jobs || []).map((job, idx) => `
      <div class="job-item">
        <div class="job-item-header">
          <h3>${idx + 1}. ${escapeHtml(job.title || 'Untitled Job')}</h3>
        </div>
        <div class="job-detail">
          <strong>Role:</strong> ${escapeHtml(job.role || 'N/A')}
        </div>
        <div class="job-detail">
          <strong>Skills:</strong> ${escapeHtml(job.skills || 'N/A')}
        </div>
        <div class="job-detail">
          <strong>Description:</strong>
        </div>
        <div class="job-requirements">${escapeHtml(job.description || 'No description')}</div>
      </div>
    `).join('');
  }
}

// Helper function to handle job extraction
async function handleExtractJob() {
  const isEmail = window.location.href.includes('mail.') || 
                 window.location.href.includes('gmail.com') ||
                 window.location.href.includes('outlook.com');
  
  let job;
  if (isEmail) {
    job = await extractJobFromEmail();
  } else {
    job = await extractSingleSelectedJob();
  }
  
  if (!job) {
    return { success: false, error: 'No job found. For LinkedIn, please select a job from the list first.' };
  }
  
  // Save job to storage
  const stored = await chrome.storage.local.get(['extractedJobs']);
  const jobs = stored.extractedJobs || [];
  
  // Check if job already exists
  const exists = jobs.some(j => 
    j.title.toLowerCase().trim() === job.title.toLowerCase().trim() &&
    j.sourceUrl === job.sourceUrl
  );
  
  if (exists) {
    return { success: false, error: 'This job is already extracted!' };
  }
  
  // Add job
  job.id = Date.now();
  jobs.push(job);
  await chrome.storage.local.set({ extractedJobs: jobs });
  
  // Update sidebar
  updateSidebarJobs(jobs);
  
  // Also send update to sidebar via postMessage
  window.postMessage({
    type: 'JOB_EXTRACTOR_UPDATE_JOBS',
    data: jobs
  }, '*');
  
  return { success: true, data: job, allJobs: jobs };
}

// OpenAI API Key - Get from storage
// Team members: Add your API key via chrome.storage or configure in popup
let DEFAULT_OPENAI_KEY = '';

// Helper for conditional logging
function log(...args) {
  if (DEBUG) console.log(...args);
}
function logError(...args) {
  console.error(...args); // Always log errors
}

// Listen for extraction requests
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractJob' || request.action === 'extractAllJobs') {
    // Check if it's an email page
    const isEmail = window.location.href.includes('mail.') || 
                   window.location.href.includes('gmail.com') ||
                   window.location.href.includes('outlook.com') ||
                   document.querySelector('[role="main"][aria-label*="mail"]');
    
    if (isEmail) {
      extractJobFromEmail().then(job => {
        sendResponse({ success: true, data: job });
      }).catch(error => {
        sendResponse({ success: false, error: error.message });
      });
    } else {
      // NEW: Extract single selected job (1 at a time)
      log('=== EXTRACTING SINGLE SELECTED JOB ===');
      log('Current URL:', window.location.href);
      extractSingleSelectedJob().then(job => {
        if (job) {
          log(`=== SENDING JOB BACK: "${job.title}" ===`);
          sendResponse({ success: true, data: job });
        } else {
          log('=== NO JOB FOUND ===');
          sendResponse({ success: false, error: 'No job found. For LinkedIn, please select a job from the list first to see the detail panel.' });
        }
      }).catch(error => {
        logError('=== EXTRACTION ERROR ===', error);
        sendResponse({ success: false, error: error.message });
      });
    }
    return true;
  }
  if (request.action === 'extractJobSiteUrl') {
    const jobSiteUrl = extractJobSiteUrl();
    sendResponse({ success: true, url: jobSiteUrl });
    return true;
  }
  if (request.action === 'fillJobForm') {
    fillJobFormOnPage(request.jobData).then(result => {
      sendResponse({ success: true, result });
    }).catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    return true;
  }
});

// Clean duplicate text from titles (e.g., "Mobile DeveloperMobile Developer" -> "Mobile Developer")
function cleanDuplicateText(text) {
  if (!text) return text;
  
  let cleaned = text.trim();
  
  // Remove exact duplicate phrases (e.g., "Mobile DeveloperMobile Developer")
  const words = cleaned.split(/\s+/);
  if (words.length >= 2) {
    const mid = Math.floor(words.length / 2);
    const firstHalf = words.slice(0, mid).join(' ');
    const secondHalf = words.slice(mid).join(' ');
    if (firstHalf.toLowerCase() === secondHalf.toLowerCase()) {
      cleaned = firstHalf;
    }
  }
  
  // Remove consecutive duplicate words
  const wordArray = cleaned.split(/\s+/);
  const uniqueWords = [];
  for (let i = 0; i < wordArray.length; i++) {
    if (i === 0 || wordArray[i].toLowerCase() !== wordArray[i - 1].toLowerCase()) {
      uniqueWords.push(wordArray[i]);
    }
  }
  cleaned = uniqueWords.join(' ');
  
  // Remove duplicate phrases using regex
  cleaned = cleaned.replace(/(\b\w{3,}\b)(\s+\1)+/gi, '$1');
  
  return cleaned.trim();
}

// Get stable signature for a card (title or ID-based, NEVER text blobs)
function getCardSignature(card) {
  // 🔥 PRIORITY 1: Use ID-based signatures (most reliable - unique per card)
  const jobId = card.getAttribute('data-occludable-job-id') || 
                card.getAttribute('data-job-id') || 
                card.getAttribute('data-entity-urn');
  if (jobId) {
    return `id:${jobId}`;
  }
  
  // Also check for IDs in child elements
  const idEl = card.querySelector('[data-occludable-job-id], [data-job-id], [data-entity-urn]');
  if (idEl) {
    const id = idEl.getAttribute('data-occludable-job-id') || 
               idEl.getAttribute('data-job-id') || 
               idEl.getAttribute('data-entity-urn');
    if (id) {
      return `id:${id}`;
    }
  }
  
  // 🔥 PRIORITY 2: For LinkedIn, get title from WITHIN the card only (not parent/document)
  if (window.location.href.includes('linkedin.com')) {
    // Search ONLY within the card element (not parent containers)
    const linkedInTitleSelectors = [
      '.job-card-list__title',
      '[class*="job-card-list__title"]',
      'a[class*="job-card-list__title"]'
    ];
    
    for (const selector of linkedInTitleSelectors) {
      try {
        const titleEl = card.querySelector(selector);
        if (titleEl) {
          let title = titleEl.textContent.trim();
          if (title && title.length > 5 && title.length < 250) {
            title = cleanDuplicateText(title).toLowerCase().trim();
            if (title && title !== 'easy apply' && !title.startsWith('apply')) {
              return `title:${title}`;
            }
          }
        }
      } catch (e) {
        // Continue
      }
    }
  }
  
  // Generic: Try title extraction (works for non-LinkedIn sites)
  const title = extractTitleFromElement(card);
  if (title && title.trim().length > 5) {
    const cleanedTitle = cleanDuplicateText(title).toLowerCase().trim();
    if (cleanedTitle && cleanedTitle !== 'easy apply' && !cleanedTitle.startsWith('apply')) {
      return `title:${cleanedTitle}`;
    }
  }
  
  // No stable signature found - allow extraction (don't skip)
  return null;
}

// Extract job title from element (LinkedIn-specific logic included)
function extractTitleFromElement(element) {
  // LinkedIn-specific: Try LinkedIn's job title selectors first
  if (window.location.href.includes('linkedin.com')) {
    // LinkedIn uses specific classes for job titles
    const linkedInTitleSelectors = [
      '.job-card-list__title',
      '.job-card-container__primary-description',
      '.jobs-unified-top-card__job-title',
      '.jobs-unified-top-card__job-title-link',
      '.jobs-search-results__list-item .job-card-list__title',
      '[class*="job-card-list__title"]',
      '[class*="job-card-container__primary-description"]',
      '[class*="jobs-unified-top-card__job-title"]',
      'a[class*="job-card-list__title"]',
      'a[class*="jobs-unified-top-card__job-title"]'
    ];
    
    // Try finding title in the element itself
    for (const selector of linkedInTitleSelectors) {
      try {
        const titleEl = element.querySelector(selector);
        if (titleEl) {
          let text = titleEl.textContent.trim();
          if (text && text.length > 5 && text.length < 250) {
            text = cleanDuplicateText(text);
            const lower = text.toLowerCase();
            if (lower !== 'easy apply' && 
                lower !== 'apply now' && 
                !lower.startsWith('apply') &&
                text.split(/\s+/).length >= 2) {
              log(`✓ Found LinkedIn title from selector "${selector}": "${text}"`);
              return text;
            }
          }
        }
      } catch (e) {
        // Selector might not work in this context
      }
    }
    
    // Try finding title in parent containers (LinkedIn titles are often in parent DOM)
    let parent = element.parentElement;
    for (let i = 0; i < 5 && parent; i++) {
      for (const selector of linkedInTitleSelectors) {
        try {
          const titleEl = parent.querySelector(selector);
          if (titleEl) {
            let text = titleEl.textContent.trim();
            if (text && text.length > 5 && text.length < 250) {
              text = cleanDuplicateText(text);
              const lower = text.toLowerCase();
              if (lower !== 'easy apply' && 
                  lower !== 'apply now' && 
                  !lower.startsWith('apply') &&
                  text.split(/\s+/).length >= 2) {
                log(`✓ Found LinkedIn title from parent (selector "${selector}"): "${text}"`);
                return text;
              }
            }
          }
        } catch (e) {
          // Continue trying
        }
      }
      parent = parent.parentElement;
    }
    
    // Also try document-level search for LinkedIn titles (they might be siblings)
    try {
      const allLinkedInTitles = document.querySelectorAll('.job-card-list__title, [class*="job-card-list__title"], [class*="jobs-unified-top-card__job-title"]');
      for (const titleEl of allLinkedInTitles) {
        // Check if this title is related to our element (within reasonable DOM distance)
        const container = titleEl.closest('[class*="job-card"], [class*="jobs-search-results__list-item"], [data-occludable-job-id]');
        if (container && (container === element || container.contains(element) || element.contains(container))) {
          let text = titleEl.textContent.trim();
          if (text && text.length > 5 && text.length < 250) {
            text = cleanDuplicateText(text);
            const lower = text.toLowerCase();
            if (lower !== 'easy apply' && 
                lower !== 'apply now' && 
                !lower.startsWith('apply') &&
                text.split(/\s+/).length >= 2) {
              log(`✓ Found LinkedIn title from document search: "${text}"`);
              return text;
            }
          }
        }
      }
    } catch (e) {
      logError('LinkedIn title search error:', e);
    }
  }
  
  // Strategy 1: Headings FIRST (most reliable for job titles)
  const headings = element.querySelectorAll('h1, h2, h3, h4, h5, h6');
  for (const heading of headings) {
    let text = heading.textContent.trim();
    if (text && text.length > 5 && text.length < 250) {
      text = cleanDuplicateText(text);
      const lower = text.toLowerCase();
      if (!lower.includes('find your dream job') &&
          !lower.includes('discover opportunities') &&
          !lower.includes('hope you are') &&
          lower !== 'easy apply' &&
          lower !== 'apply now' &&
          lower !== 'view details' &&
          !lower.startsWith('apply') &&
          text.split(/\s+/).length >= 2) {
        return text;
      }
    }
  }
  
  // Strategy 2: Links with job URLs
  const allLinks = element.querySelectorAll('a[href]');
  for (const link of allLinks) {
    let text = link.textContent.trim();
    const href = (link.href || '').toLowerCase();
    
    if (text && text.length > 5 && text.length < 250 && 
        (href.includes('/jobs/') || href.includes('/job/') || href.includes('position') || href.includes('/jobs/view/'))) {
      text = cleanDuplicateText(text);
      const lower = text.toLowerCase();
      if (lower !== 'view details' && 
          lower !== 'apply now' && 
          lower !== 'easy apply' &&
          lower !== 'save' &&
          lower !== 'view' &&
          lower !== 'apply' &&
          !lower.startsWith('apply') &&
          !lower.includes('hope you are') &&
          !lower.includes('hi my name') &&
          text.split(/\s+/).length >= 2 &&
          /[A-Z]/.test(text)) {
        return text;
      }
    }
  }
  
  // Strategy 3: Title-related classes
  const titleEls = element.querySelectorAll('[class*="title"], [class*="job-title"], [class*="position"], [class*="role"]');
  for (const el of titleEls) {
    let text = el.textContent.trim();
    if (text && text.length > 5 && text.length < 250) {
      text = cleanDuplicateText(text);
      const lower = text.toLowerCase();
      if (!lower.includes('hope you are') && 
          !lower.includes('find your dream job') &&
          !lower.includes('view details') &&
          !lower.includes('apply now') &&
          text.split(/\s+/).length >= 2) {
        return text;
      }
    }
  }
  
  // Strategy 4: First meaningful line of text (last resort)
  const lines = element.textContent.split('\n').map(l => l.trim()).filter(l => l.length > 8 && l.length < 250);
  for (const line of lines.slice(0, 25)) {
    const lower = line.toLowerCase();
    if (lower.includes('hope you are') || 
        lower.includes('hi my name') || 
        lower.includes('view details') ||
        lower.includes('apply now') ||
        lower.includes('easy apply') ||
        lower.startsWith('apply') ||
        lower.includes('posted by') ||
        lower.includes('location:') ||
        lower.includes('salary:') ||
        lower.includes('find your dream job') ||
        line.includes('!!') ||
        line.match(/^\d+\/\d+\/\d+$/) ||
        line.match(/^\$\d+/) ||
        line.split(/\s+/).length < 2) {
      continue;
    }
    if (line.split(/\s+/).length >= 2 && /[A-Z]/.test(line)) {
      return cleanDuplicateText(line);
    }
  }
  
  return '';
}

// Extract skills from text
function extractSkills(text) {
  const skills = [];
  const skillPatterns = [
    /\b(Java|JavaScript|Python|C\+\+|C#|\.NET|React|Angular|Vue|Node\.js|Nodejs|SQL|MySQL|PostgreSQL|MongoDB|AWS|Azure|Docker|Kubernetes|Jenkins|Git|HTML|CSS|TypeScript|Spring|Hibernate|REST|API|Microservices|Agile|Scrum|SAP|Salesforce|Oracle|Linux|Windows|iOS|Android|Swift|Kotlin|PHP|Ruby|Go|Rust)\b/gi
  ];
  
  for (const pattern of skillPatterns) {
    const matches = text.match(pattern);
    if (matches) {
      skills.push(...matches.map(m => m.trim()));
    }
  }
  
  return [...new Set(skills)].join(', ').substring(0, 500);
}

// Clean description without AI
function cleanDescription(text) {
  let cleaned = text;
  
  // Remove contact text and greetings
  cleaned = cleaned.replace(/^(Hi|Hello|Greetings|Dear)[\s,]+[^\n]*/i, '');
  cleaned = cleaned.replace(/(hope you are doing well|hi my name|please find|please share|updated resume|hi,?\s*hope)/gi, '');
  cleaned = cleaned.replace(/^[^\n]*(?:Please share|share the profile|which is not submitted)[^\n]*/i, '');
  
  // Remove email signatures
  cleaned = cleaned.replace(/(Thanks?[\s&]*Regards?|Thank you|Best regards|Sincerely)[\s\S]*$/i, '');
  cleaned = cleaned.replace(/(?:Team Lead|Sr\.|Senior|Manager|Director|Naga Team)[\s\S]*$/i, '');
  
  // Remove metadata
  cleaned = cleaned.replace(/\d+\s*(minute|hour|day|week|month)s?\s+ago/gi, '');
  cleaned = cleaned.replace(/be an early applicant/gi, '');
  cleaned = cleaned.replace(/why this job is a match/gi, '');
  cleaned = cleaned.replace(/\d+%experience level/gi, '');
  cleaned = cleaned.replace(/\d+%skills/gi, '');
  cleaned = cleaned.replace(/less than \d+ applicants/gi, '');
  cleaned = cleaned.replace(/ask orion/gi, '');
  cleaned = cleaned.replace(/(Images not displayed|SHOW IMAGES|ALWAYS SHOW IMAGES)/gi, '');
  cleaned = cleaned.replace(/apply with autofill/gi, '');
  cleaned = cleaned.replace(/strong match/gi, '');
  cleaned = cleaned.replace(/h1b sponsor/gi, '');
  
  // Remove extra whitespace
  cleaned = cleaned.replace(/\s+/g, ' ').replace(/\n\s*\n/g, '\n').trim();
  
  return cleaned.substring(0, 2000);
}

// Use AI to consolidate/clean description (via background service worker)
async function consolidateDescription(rawText, title) {
  if (!rawText) return rawText.substring(0, 2000);
  
  try {
    // Call background service worker to handle OpenAI API call
    const response = await chrome.runtime.sendMessage({
      action: 'cleanDescription',
      text: rawText.substring(0, 4000),
      title: title || 'N/A'
    });
    
    if (response && response.success && response.description) {
      return response.description;
    }
  } catch (error) {
    logError('AI consolidation failed (message passing error):', error);
  }
  
  // Fallback: return cleaned text
  return cleanDescription(rawText);
}

// Extract single job from card
async function extractJobFromCard(card) {
  const text = card.textContent || '';
  if (!text || text.length < 50) {
    log('Card too short, skipping');
    return null;
  }
  
  // Extract title - LinkedIn-specific first (titles are in different DOM subtree)
  let title = '';
  
  // For LinkedIn, explicitly use LinkedIn's title selectors - BUT SCOPE TO CARD ONLY
  if (window.location.href.includes('linkedin.com')) {
    const linkedInTitleSelectors = [
      '.job-card-list__title',
      '[class*="job-card-list__title"]',
      'a[class*="job-card-list__title"]',
      'span[class*="job-card-list__title"]',
      '.job-card-container__primary-description',
      '[class*="job-card-container__primary-description"]',
      // DO NOT use jobs-unified-top-card__job-title - that's the detail panel!
      // '.jobs-unified-top-card__job-title',
      // 'a[class*="jobs-unified-top-card__job-title"]'
    ];
    
    // 🔥 CRITICAL: Search ONLY within the card element (not parent containers or document-level)
    // LinkedIn job cards in the list have titles within the card itself
    for (const selector of linkedInTitleSelectors) {
      try {
        const titleEl = card.querySelector(selector);
        if (titleEl) {
          let text = titleEl.textContent.trim();
          if (text && text.length > 5 && text.length < 250) {
            text = cleanDuplicateText(text);
            const lower = text.toLowerCase();
            if (lower !== 'easy apply' && 
                lower !== 'apply now' && 
                !lower.startsWith('apply') &&
                text.split(/\s+/).length >= 2) {
              title = text;
              log(`✓ Found LinkedIn title in card (selector "${selector}"): "${title}"`);
              break;
            }
          }
        }
      } catch (e) {
        // Continue trying other selectors
      }
    }
    
    // If still no title, try finding title from first link within card (but check it's actually in the card)
    if (!title) {
      const links = card.querySelectorAll('a[href*="/jobs/view/"], a[href*="/jobs/"]');
      for (const link of links) {
        // Make sure the link is actually within this card (not a child of detail panel)
        if (card.contains(link)) {
          let linkText = link.textContent.trim();
          // Exclude common non-title text
          if (linkText && linkText.length > 5 && linkText.length < 250 && 
              !linkText.toLowerCase().includes('easy apply') &&
              !linkText.toLowerCase().includes('apply now') &&
              !linkText.toLowerCase().includes('view') &&
              linkText.split(/\s+/).length >= 2) {
            title = cleanDuplicateText(linkText);
            log(`✓ Found LinkedIn title from card link: "${title}"`);
            break;
          }
        }
      }
    }
    
    // Final fallback: Get first meaningful text line from card (but NOT from detail panel)
    if (!title) {
      // Get text, but exclude anything that might be from detail panel
      const cardText = card.innerText || card.textContent || '';
      const lines = cardText.split('\n').map(l => l.trim()).filter(l => 
        l.length > 8 && 
        l.length < 250 &&
        !l.toLowerCase().includes('easy apply') &&
        !l.toLowerCase().includes('apply now') &&
        !l.toLowerCase().includes('company description') &&
        !l.toLowerCase().includes('role description') &&
        !l.toLowerCase().includes('about the job') &&
        l.split(/\s+/).length >= 2
      );
      if (lines.length > 0) {
        title = cleanDuplicateText(lines[0]);
        log(`✓ Found LinkedIn title from first line: "${title}"`);
      }
    }
  }
  
  // Fallback: Use generic title extraction
  if (!title || title.trim().length < 5) {
    title = extractTitleFromElement(card);
  }
  
  // If still no title, try more aggressive approaches
  if (!title || title.trim().length < 5) {
    // Look for spans/divs with job title classes
    const titleSpans = card.querySelectorAll('span[class*="title"], span[class*="job"], div[class*="title"], div[class*="job"]');
    for (const span of titleSpans) {
      let spanText = span.textContent.trim();
      if (spanText && spanText.length > 5 && spanText.length < 250 && spanText.split(/\s+/).length >= 2) {
        spanText = cleanDuplicateText(spanText);
        const lower = spanText.toLowerCase();
        if (!lower.includes('hope you are') && 
            !lower.includes('view details') &&
            !lower.includes('apply now') &&
            !lower.includes('easy apply')) {
          title = spanText;
          break;
        }
      }
    }
  }
  
  // Final fallback: first meaningful line
  if (!title || title.trim().length < 5) {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 8 && l.length < 250);
    for (const line of lines.slice(0, 15)) {
      const lower = line.toLowerCase();
      if (!lower.includes('hope') && 
          !lower.includes('hi my name') && 
          !lower.includes('view details') &&
          !lower.includes('apply now') &&
          !lower.includes('easy apply') &&
          !lower.startsWith('apply') &&
          !lower.includes('posted by') &&
          !lower.includes('location:') &&
          !lower.includes('salary:') &&
          !line.match(/^\$\d+/) &&
          !line.match(/^\d+\/\d+\/\d+$/) &&
          !line.match(/^\d+\s*(minute|hour|day|week)/i) &&
          line.split(/\s+/).length >= 2 &&
          /[A-Z]/.test(line)) {
        title = cleanDuplicateText(line);
        break;
      }
    }
  }
  
  if (!title || title.trim().length < 5) {
    log('✗ No valid title found in card');
    return null;
  }
  
  // Clean title
  title = cleanDuplicateText(title);
  log(`Extracting job with title: ${title}`);
  
  // Extract skills
  const skills = extractSkills(text) || 'N/A';
  
  // Extract description
  let description = text;
  description = description.replace(new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '').trim();
  
  // Remove common metadata lines
  const lines = description.split('\n').map(l => l.trim()).filter(l => 
    l.length > 15 && 
    !l.match(/^(Posted|Location|Salary|ago|week|day|hour|View|Apply|Save|Company|Contact|Posted by|Be an early|Why this job)/i) &&
    !l.match(/^\$\d+/) &&
    !l.match(/^\d+\s*(minute|hour|day|week)s?\s+ago/i) &&
    !l.match(/^\d+\/\d+\/\d+$/) &&
    !l.match(/^(hope you are doing well|hi my name|please find|please share)/i)
  );
  
  description = lines.join('\n').substring(0, 4000);
  
  // Use AI to consolidate description (via background service worker)
  let consolidatedDescription;
  try {
    consolidatedDescription = await consolidateDescription(description, title);
  } catch (error) {
    logError('AI consolidation failed, using fallback:', error);
    consolidatedDescription = cleanDescription(description);
  }
  
  return {
    title: title.trim(),
    description: consolidatedDescription || cleanDescription(description),
    skills: skills,
    sourceUrl: window.location.href,
    extractedAt: new Date().toISOString()
  };
}

// Wait for job container to appear (LinkedIn loads jobs after React hydration)
async function waitForJobs() {
  log('Waiting for job container to initialize...');
  for (let i = 0; i < 20; i++) {
    if (
      document.querySelector('[role="listitem"]') ||
      document.querySelector('[class*="job-card"]') ||
      document.querySelector('[data-occludable-job-id]') ||
      document.querySelector('[data-job-id]')
    ) {
      log('Job container found!');
      return true;
    }
    await new Promise(r => setTimeout(r, 500));
  }
  log('Job container not found, continuing anyway...');
  return false;
}

// Auto-scroll to load all jobs (for SPA/virtualized job boards)
async function autoScroll() {
  log('=== AUTO-SCROLLING TO LOAD ALL JOBS ===');
  let previousHeight = document.body.scrollHeight;
  let stableCount = 0;
  
  // Count job cards/buttons
  const countJobs = () => {
    const cards = document.querySelectorAll('[class*="job-card"], [class*="job-item"], [class*="job-listing"]');
    const buttons = Array.from(document.querySelectorAll('button, a')).filter(btn => {
      const text = btn.textContent.toLowerCase();
      return text.includes('view details') || text.includes('view') || (text.includes('apply') && !text.includes('easy apply'));
    });
    return { cards: cards.length, buttons: buttons.length, total: cards.length + buttons.length };
  };
  
  let lastJobCount = countJobs();
  log(`Initial job count: ${lastJobCount.total}`);
  
  for (let i = 0; i < 20; i++) {
    // Scroll down
    window.scrollBy(0, window.innerHeight * 0.9);
    await new Promise(r => setTimeout(r, 1500));
    await new Promise(r => setTimeout(r, 800));
    
    const currentHeight = document.body.scrollHeight;
    const currentJobCount = countJobs();
    
    log(`Scroll ${i + 1}: Jobs=${currentJobCount.total}`);
    
    // Check if content stopped loading
    if (currentHeight === previousHeight && currentJobCount.total === lastJobCount.total) {
      stableCount++;
      if (stableCount >= 3) {
        log('No new content loaded, stopping scroll');
        break;
      }
    } else {
      stableCount = 0;
      previousHeight = currentHeight;
      lastJobCount = currentJobCount;
    }
    
    // If we've scrolled to bottom
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 200) {
      log('Reached bottom, scrolling to absolute end');
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise(r => setTimeout(r, 2000));
      break;
    }
  }
  
  // Scroll back to top
  window.scrollTo(0, 0);
  await new Promise(r => setTimeout(r, 1000));
  const finalCount = countJobs();
  log(`=== AUTO-SCROLL COMPLETE === Final job count: ${finalCount.total}`);
}

// Find all job cards on page - CLEAN 2-PASS APPROACH
function findAllJobCards() {
  const cards = [];
  const seen = new Set();
  
  log('=== FINDING JOB CARDS ===');
  
  // PASS 1: Discover candidates (single DOM query - all at once)
  const candidates = new Set();
  
  // For LinkedIn, use LinkedIn-specific selectors first
  if (window.location.href.includes('linkedin.com')) {
    // LinkedIn uses specific classes and data attributes
    const linkedInSelectors = [
      'li[class*="jobs-search-results__list-item"]', // Main LinkedIn job card
      'li[class*="jobs-search-results_list-item"]',  // Variant
      '[data-occludable-job-id]', // LinkedIn data attribute
      '[data-job-id]', // Generic job ID
      '[data-entity-urn*="job"]', // LinkedIn entity URN
      '[class*="job-card-container"]', // LinkedIn container
      '[class*="job-card-list__entity-lockup"]', // LinkedIn lockup
      '[class*="jobs-search-results__list"] > *', // Direct children of list
      '[class*="jobs-search-results_list"] > *' // Variant
    ];
    
    for (const selector of linkedInSelectors) {
      try {
        const elements = document.querySelectorAll(selector);
        log(`LinkedIn selector "${selector}" found ${elements.length} elements`);
        elements.forEach(el => candidates.add(el));
      } catch (e) {
        logError(`LinkedIn selector "${selector}" error:`, e);
      }
    }
  } else {
    // For other sites, use generic selectors
    document.querySelectorAll('[role="listitem"]').forEach(el => candidates.add(el));
    document.querySelectorAll('[class*="job-card"]').forEach(el => candidates.add(el));
    document.querySelectorAll('[data-job-id]').forEach(el => candidates.add(el));
    document.querySelectorAll('[data-entity-urn*="job"]').forEach(el => candidates.add(el));
  }
  
  console.log(`Found ${candidates.size} candidate elements`); // Always log this
  
  // PASS 2: Filter candidates (validate they're actual job cards)
  for (const el of candidates) {
    // Exclude navigation (but be careful - LinkedIn job cards might be in containers that match these)
    const isInNav = el.closest('header, nav, footer, [class*="header"], [class*="nav"], [class*="footer"], [class*="sidebar"], [class*="menu"]');
    if (isInNav && !window.location.href.includes('linkedin.com')) {
      // For non-LinkedIn, exclude navigation strictly
      continue;
    }
    
    const text = el.textContent || '';
    
    // For LinkedIn, be VERY lenient - if it matched our LinkedIn selectors, trust it
    if (window.location.href.includes('linkedin.com')) {
      // LinkedIn: minimal validation - just check it's not empty and not obviously wrong
      if (text.length < 50) {
        log(`✗ LinkedIn card too short: ${text.length} chars`);
        continue;
      }
      
      // Only exclude if it's clearly not a job (navigation, dashboard, etc.)
      if (/(dashboard|find jobs|candidate|resumes|ats|checker|admin|post job|users|jobs posted|email|template|marketing|activity|tracker|support|profile|sign out|sign in|home|my network|messaging|notifications)/i.test(text) && text.length < 300) {
        log(`✗ LinkedIn card looks like navigation: ${text.substring(0, 100)}`);
        continue;
      }
      
      // If it has LinkedIn job indicators, definitely include it
      const hasLinkedInJobIndicators = /(easy apply|apply now|applicants|promoted|company review time|save job|view job|ago|hour|day|week|minute|posted|full-time|part-time|contract|remote|on-site|hybrid)/i.test(text);
      if (hasLinkedInJobIndicators) {
        log(`✓ LinkedIn card has job indicators`);
      }
      
      // For LinkedIn, if it matched our specific selectors, include it (very lenient)
      log(`✓ LinkedIn card passed filter: ${text.substring(0, 100)}...`);
    } else {
      // For other sites, use stricter validation
      if (text.length < 100 || text.length > 6000) continue;
      
      const hasJobKeywords = /(engineer|developer|analyst|manager|specialist|architect|\.net|java|python|software|qa|test|senior|junior|sdet|sap|mobile|full stack|backend|frontend)/i.test(text);
      const hasLocation = /(remote|on-site|hybrid|full-time|part-time|contract|dallas|irving|arlington|california|texas|florida|new york)/i.test(text);
      const hasTimeAgo = /(ago|hour|day|week|minute|posted|1\/|12\/2026)/i.test(text);
      const hasJobDescription = /(hi my name|hope you are|description|requirements|responsibilities|job title|location|salary|view details)/i.test(text);
      
      if (!hasJobKeywords && !hasLocation && !hasTimeAgo && !hasJobDescription) continue;
      
      // Skip navigation text
      if (/(dashboard|find jobs|candidate|resumes|ats|checker|admin|post job|users|jobs posted|email|template|marketing|activity|tracker|support|profile|sign out|sign in)/i.test(text) && text.length < 500) continue;
    }
    
    // Use stable signature (title or ID-based, NEVER text blobs)
    const sig = getCardSignature(el);
    if (sig && seen.has(sig)) {
      log(`✗ Skipped duplicate: ${sig.substring(0, 50)}`);
      continue;
    }
    if (sig) {
      seen.add(sig);
    }
    
    // Add card even if no title found (title will be extracted later in extractJobFromCard)
    cards.push(el);
    if (DEBUG && sig) {
      if (sig.startsWith('title:')) {
        log(`✓ Added: ${sig.substring(6, 80)}`);
      } else if (sig.startsWith('id:')) {
        log(`✓ Added (ID): ${sig.substring(3, 50)}`);
      }
    }
  }
  
  console.log(`Found ${cards.length} job cards`); // Always show final count
  return cards;
}

// Extract SINGLE selected/visible job from page (1 at a time approach)
async function extractSingleSelectedJob() {
  log(`=== EXTRACTING SINGLE SELECTED JOB ===`);
  
  // For LinkedIn: Extract from the detail panel on the right side
  if (window.location.href.includes('linkedin.com')) {
    return await extractFromLinkedInDetailPanel();
  }
  
  // For other sites: Extract from the currently visible job detail page
  return await extractFromCurrentJobPage();
}

// Extract from LinkedIn's detail panel (right side when job is selected)
async function extractFromLinkedInDetailPanel() {
  log('Extracting from LinkedIn detail panel...');
  
  // Wait a bit for detail panel to load
  await new Promise(r => setTimeout(r, 1000));
  
  // Find the detail panel (right side expanded view)
  const detailPanel = document.querySelector('[class*="jobs-unified-top-card"], [class*="jobs-details__main-content"], [data-view-name="job-details"]');
  
  if (!detailPanel) {
    log('✗ LinkedIn detail panel not found. Please select a job from the list first.');
    return null;
  }
  
  const text = detailPanel.textContent || detailPanel.innerText || '';
  if (!text || text.length < 100) {
    log('✗ LinkedIn detail panel has no content. Please select a job from the list first.');
    return null;
  }
  
  // Extract title from detail panel (this is the selected job's title)
  let title = '';
  const linkedInDetailTitleSelectors = [
    '.jobs-unified-top-card__job-title',
    '.jobs-unified-top-card__job-title-link',
    '[class*="jobs-unified-top-card__job-title"]',
    'h1[class*="job-title"]',
    'h2[class*="job-title"]'
  ];
  
  for (const selector of linkedInDetailTitleSelectors) {
    try {
      const titleEl = detailPanel.querySelector(selector) || document.querySelector(selector);
      if (titleEl) {
        title = titleEl.textContent.trim();
        if (title && title.length > 5 && title.length < 250) {
          title = cleanDuplicateText(title);
          log(`✓ Found LinkedIn detail title: "${title}"`);
          break;
        }
      }
    } catch (e) {
      // Continue
    }
  }
  
  // Fallback: Try to get title from first meaningful heading in detail panel
  if (!title || title.length < 5) {
    const headings = detailPanel.querySelectorAll('h1, h2, h3, [class*="title"]');
    for (const heading of headings) {
      const headingText = heading.textContent.trim();
      if (headingText && headingText.length > 5 && headingText.length < 250 &&
          !headingText.toLowerCase().includes('easy apply') &&
          !headingText.toLowerCase().includes('about the job')) {
        title = cleanDuplicateText(headingText);
        log(`✓ Found LinkedIn title from heading: "${title}"`);
        break;
      }
    }
  }
  
  if (!title || title.length < 5) {
    log('✗ Could not extract job title from LinkedIn detail panel');
    return null;
  }
  
  // Extract role, type, location dynamically from visible text (no hardcoding)
  // Look for key-value pairs like "Role: Java Developer", "Type: Fulltime", etc.
  let role = 'N/A';
  let jobType = 'N/A';
  let location = 'N/A';
  
  // Extract key-value pairs from text (generic pattern matching)
  const keyValuePatterns = [
    // Pattern: "Key: Value" or "Key Value"
    /(\w+)\s*:?\s*([^\n:]{3,100})/gi
  ];
  
  // Also check for common field labels in the text
  const fieldPatterns = {
    role: /\b(Role|Position|Job Role|Job Title)\s*:?\s*([^\n]{3,100})/i,
    type: /\b(Type|Employment Type|Job Type|Work Type)\s*:?\s*([^\n]{3,100})/i,
    location: /\b(Location|Work Location|Job Location|City|Area)\s*:?\s*([^\n]{3,100})/i
  };
  
  // Extract role
  const roleMatch = text.match(fieldPatterns.role);
  if (roleMatch && roleMatch[2]) {
    role = roleMatch[2].trim();
    // Clean up - remove extra text that might be on the same line
    role = role.split(/\n|\r|Type\s*:|Location\s*:|Fulltime|Parttime|Onsite|Remote|Hybrid/)[0].trim();
    role = role.replace(/[,;]$/, '').trim();
    if (role.length > 3 && role.length < 150) {
      log(`✓ Found role from text: "${role}"`);
    } else {
      role = 'N/A';
    }
  }
  
  // Extract job type
  const typeMatch = text.match(fieldPatterns.type);
  if (typeMatch && typeMatch[2]) {
    jobType = typeMatch[2].trim();
    jobType = jobType.split(/\n|\r|Location\s*:/)[0].trim();
    if (jobType.length > 2 && jobType.length < 50) {
      log(`✓ Found job type from text: "${jobType}"`);
    } else {
      jobType = 'N/A';
    }
  }
  
  // Extract location
  const locationMatch = text.match(fieldPatterns.location);
  if (locationMatch && locationMatch[2]) {
    location = locationMatch[2].trim();
    location = location.split(/\n|\r|Type\s*:|Fulltime|Parttime/)[0].trim();
    if (location.length > 3 && location.length < 150) {
      log(`✓ Found location from text: "${location}"`);
    } else {
      location = 'N/A';
    }
  }
  
  // Fallback: Use title as role if no separate role field found
  if (role === 'N/A' || role.length < 3) {
    role = title;
    log(`✓ Using title as role: "${role}"`);
  }
  
  // Extract skills
  const skills = extractSkills(text) || 'N/A';
  
  // Extract full description from visible screen content (no hardcoding)
  let description = text;
  
  // Try to get description from visible content sections
  const descriptionSections = detailPanel.querySelectorAll(
    '[class*="jobs-description"], [class*="description"], [class*="about"], [class*="content"], section'
  );
  
  if (descriptionSections.length > 0) {
    // Get all visible text from description sections
    const descText = Array.from(descriptionSections)
      .map(s => {
        const sectionText = s.textContent || '';
        // Only include sections with substantial content (likely job description)
        return sectionText.length > 100 ? sectionText : '';
      })
      .filter(t => t.length > 0)
      .join('\n\n');
    
    if (descText.length > 200) {
      description = descText;
      log(`✓ Got description from visible sections (${descText.length} chars)`);
    }
  }
  
  // Remove only obvious UI elements (buttons, navigation), keep all job content
  const lines = description.split('\n').map(l => l.trim()).filter(l => {
    // Only filter out obvious UI elements, keep everything else
    return l.length > 5 && 
           !l.match(/^(Easy Apply|Apply Now|Save job|View job|Posted|ago|View|Apply|Save)/i) &&
           !l.match(/^\d+\s*(minute|hour|day|week)s?\s+ago$/i) &&
           !l.toLowerCase().includes('dashboard') &&
           !l.toLowerCase().includes('find jobs') &&
           !l.toLowerCase().match(/^(messaging|notifications|sign out|sign in)$/i);
  });
  
  description = lines.join('\n');
  
  // If description seems too short, use more of the original visible text
  if (description.length < 200) {
    description = text;
    // Only remove very obvious UI patterns, keep all job content
    description = description.replace(/^(Easy Apply|Apply Now|Save job|View job|Update your profile).*/gim, '').trim();
  }
  
  // Limit description length
  description = description.substring(0, 4000).trim();
  log(`✓ Description extracted: ${description.length} chars`);
  
  // Use AI to consolidate description
  let consolidatedDescription;
  try {
    consolidatedDescription = await consolidateDescription(description, title);
  } catch (error) {
    logError('AI consolidation failed, using fallback:', error);
    consolidatedDescription = cleanDescription(description);
  }
  
  const job = {
    title: title.trim(),
    role: role, // Extracted role (or title if no separate role field)
    jobType: jobType, // Fulltime, Parttime, etc.
    location: location, // Location
    description: consolidatedDescription || cleanDescription(description),
    skills: skills,
    sourceUrl: window.location.href,
    extractedAt: new Date().toISOString()
  };
  
  log(`✓ Extracted LinkedIn job: "${job.title}"`);
  return job;
}

// Extract from current job detail page (for non-LinkedIn sites)
async function extractFromCurrentJobPage() {
  log('Extracting from current job page...');
  
  // Wait a bit for page to load
  await new Promise(r => setTimeout(r, 500));
  
  const body = document.body;
  const text = body.textContent || body.innerText || '';
  
  if (!text || text.length < 100) {
    log('✗ Page has insufficient content');
    return null;
  }
  
  // Extract title
  let title = extractTitleFromElement(body);
  
  // If no title found, try looking for "Job Title:" or similar patterns
  if (!title || title.length < 5) {
    const patterns = [
      /(?:Job Title|Position|Role)[\s:]+([^\n]{5,150})/i,
      /(?:Title)[\s:]+([^\n]{5,150})/i
    ];
    
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        title = match[1].trim();
        if (title.length >= 5) break;
      }
    }
  }
  
  if (!title || title.length < 5) {
    log('✗ Could not extract job title');
    return null;
  }
  
  // Extract skills
  const skills = extractSkills(text) || 'N/A';
  
  // Use AI to consolidate description
  let description;
  try {
    description = await consolidateDescription(text, title);
  } catch (error) {
    logError('AI consolidation failed, using fallback:', error);
    description = cleanDescription(text);
  }
  
  const job = {
    title: title.trim(),
    description: description || cleanDescription(text),
    skills: skills,
    sourceUrl: window.location.href,
    extractedAt: new Date().toISOString()
  };
  
  log(`✓ Extracted job: "${job.title}"`);
  return job;
}

// Extract from email (Gmail, Outlook, etc.)
async function extractJobFromEmail() {
  log('Extracting job from email...');
  
  // Extract sender email (vendor email) from email headers - get the FROM email
  let vendorEmail = '';
  try {
    // Method 1: Look for "From:" field in email headers
    const fromSelectors = [
      'span[email]',
      '[data-sender-email]',
      'span[dir="ltr"] a[href^="mailto:"]',
      '.go[href^="mailto:"]',
      'a[href^="mailto:"]'
    ];
    
    for (const selector of fromSelectors) {
      const elements = document.querySelectorAll(selector);
      for (const el of elements) {
        const email = el.getAttribute('email') || 
                     el.getAttribute('href')?.replace('mailto:', '') ||
                     el.textContent?.trim();
        if (email && email.includes('@') && !email.includes('noreply') && !email.includes('no-reply')) {
          // Check if this is in the "From" section (not signature)
          const parent = el.closest('div, span, td');
          if (parent) {
            const parentText = parent.textContent || '';
            if (parentText.toLowerCase().includes('from') || 
                parentText.toLowerCase().includes('sender') ||
                el.closest('[class*="header"], [class*="from"], [class*="sender"]')) {
              vendorEmail = email.match(/[\w\.-]+@[\w\.-]+\.\w+/)?.[0] || email;
              log(`✓ Found vendor email from selector: ${vendorEmail}`);
              break;
            }
          }
        }
      }
      if (vendorEmail) break;
    }
    
    // Method 2: Look for email in "From:" text pattern
    if (!vendorEmail) {
      const fromPattern = /(?:From|Sender|Sent from)[\s:]+[^<\n]*<([\w\.-]+@[\w\.-]+\.\w+)>/i;
      const fromMatch = document.body.textContent?.match(fromPattern);
      if (fromMatch && fromMatch[1]) {
        vendorEmail = fromMatch[1];
        log(`✓ Found vendor email from pattern: ${vendorEmail}`);
      }
    }
    
    // Method 3: Get first email that's not a system email
    if (!vendorEmail) {
      const emailRegex = /[\w\.-]+@[\w\.-]+\.\w+/g;
      const emailMatches = document.body.textContent?.match(emailRegex);
      if (emailMatches && emailMatches.length > 0) {
        // Filter out common system emails and get the first personal email
        for (const email of emailMatches) {
          if (!email.includes('noreply') && 
              !email.includes('no-reply') && 
              !email.includes('mailer') &&
              !email.includes('system') &&
              !email.includes('notification')) {
            vendorEmail = email;
            log(`✓ Found vendor email from text: ${vendorEmail}`);
            break;
          }
        }
      }
    }
  } catch (e) {
    log('Could not extract vendor email:', e);
  }
  
  // 🔥 CRITICAL: Gmail & Outlook load email content inside iframes
  let body = document.body;
  let text = body.textContent || body.innerText || '';
  
  // Try to get email body content specifically (avoid Gmail UI elements)
  const emailBodySelectors = [
    '[role="main"] div[dir="ltr"]',
    '.ii.gt',
    '[class*="message-body"]',
    '[class*="email-body"]',
    'div[aria-label*="Message Body"]'
  ];
  
  for (const selector of emailBodySelectors) {
    const emailBody = document.querySelector(selector);
    if (emailBody) {
      const bodyText = emailBody.textContent || emailBody.innerText || '';
      if (bodyText.length > text.length && bodyText.length > 100) {
        text = bodyText;
        body = emailBody;
        log('Found email body using selector:', selector);
        break;
      }
    }
  }
  
  // Try iframe first (Gmail/Outlook)
  if (!text || text.length < 100) {
    const iframe = document.querySelector('iframe[class*="sandbox"], iframe[id*="mail"], iframe[title*="mail"], iframe[src*="mail"]');
    if (iframe && iframe.contentDocument) {
      try {
        body = iframe.contentDocument.body;
        text = body.innerText || body.textContent || '';
        log('Found email content in iframe');
      } catch (e) {
        log('Cannot access iframe content (CSP), trying main document');
      }
    }
    
    // Also try all iframes
    if (!text || text.length < 100) {
      const allIframes = document.querySelectorAll('iframe');
      for (const frame of allIframes) {
        try {
          if (frame.contentDocument && frame.contentDocument.body) {
            const iframeText = frame.contentDocument.body.innerText || frame.contentDocument.body.textContent || '';
            if (iframeText.length > text.length && iframeText.length > 100) {
              text = iframeText;
              body = frame.contentDocument.body;
              log('Found email content in iframe');
            }
          }
        } catch (e) {
          // CSP blocks iframe access, skip
        }
      }
    }
  }
  
  // Clean text - remove Gmail UI elements
  const uiPatterns = [
    /Gmail|Search|tab|Help|Training|Send feedback|Google|Try Gemini|Upgrade|Upgrade for premium features/gi,
    /Images not displayed|SHOW IMAGES|ALWAYS SHOW IMAGES FROM THIS SENDER/gi
  ];
  
  for (const pattern of uiPatterns) {
    text = text.replace(pattern, '');
  }
  
  if (!text || text.length < 100) {
    log('Email text too short or not found');
    return null;
  }
  
  // Extract title from email - prioritize subject, then body patterns
  let title = '';
  
  // Method 1: Extract from email subject (most reliable)
  const subjectElement = document.querySelector('[data-thread-perm-id]') ||
                        document.querySelector('h2[data-thread-id]') ||
                        document.querySelector('h2') ||
                        document.querySelector('[class*="subject"]') ||
                        document.querySelector('[class*="title"]') ||
                        document.querySelector('div[class*="subject"]');
  if (subjectElement) {
    let subjectText = subjectElement.textContent || '';
    // Remove "RE:" or "FWD:" prefixes
    subjectText = subjectText.replace(/^(RE|FWD|Fw|Re):\s*/i, '').trim();
    
    // Extract job title from subject (often format: "Need :: Job Title :: Location :: Experience" or "SDET, NJ")
    const subjectPatterns = [
      /(?:Need|Looking for|Requirement|Position)[\s:]+::?\s*([^:]+?)(?:\s*::?\s*|$)/i,
      /^([A-Z][A-Za-z\s&()-]+(?:Engineer|Developer|Architect|Specialist|Manager|Analyst|Consultant|Lead|Senior|Junior|SDET|QA|Tester|Testing)[^,]{0,50})/i,
      /::?\s*([A-Z][^:]{5,100}?)(?:\s*::?\s*|$)/,
      /^([A-Z][A-Za-z\s&()-]+(?:Engineer|Developer|Architect|Specialist|Manager|Analyst|Consultant|Lead|Senior|Junior|SDET|QA|Tester)[^,]{0,50})/i
    ];
    
    for (const pattern of subjectPatterns) {
      const match = subjectText.match(pattern);
      if (match && match[1]) {
        title = match[1].trim();
        // Clean up - remove location suffixes like ", NJ" or " - Location"
        title = title.replace(/,\s*[A-Z]{2}$/, '').replace(/\s*-\s*[A-Z][^,]+$/, '').trim();
        if (title.length >= 5 && title.length < 200) {
          log(`✓ Found title from subject pattern: "${title}"`);
          break;
        }
      }
    }
    
    // If no pattern match, use cleaned subject as fallback
    if (!title || title.length < 5) {
      // Remove common prefixes and suffixes, but keep job title
      title = subjectText.replace(/^(Need|Looking for|Requirement|Position)[\s:]+/i, '')
                         .split('::')[0]
                         .split(',')[0]  // Remove location like ", NJ"
                         .split(' - ')[0]
                         .trim();
      if (title.length >= 5 && title.length < 200 &&
          !title.toLowerCase().includes('configuration') &&
          !title.toLowerCase().includes('hello')) {
        log(`✓ Using cleaned subject as title: "${title}"`);
      } else {
        title = '';
      }
    }
  }
  
  // Method 2: Look for job title in email body - check for patterns like "SDET - Selenium Tester" or "Job Title: ..."
  if (!title || title.length < 5) {
    const bodyTitlePatterns = [
      /(?:Job Title|Position|Role|Title)[\s:–-]+([^\n]{5,150})/i,
      /^([A-Z]{2,10}\s*[-–]\s*[A-Z][A-Za-z\s&()-]+(?:Engineer|Developer|Architect|Specialist|Manager|Analyst|Consultant|Tester|Testing)[^\n]{0,50})/m,
      /([A-Z]{2,10}\s*[-–]\s*[A-Z][A-Za-z\s&()-]+(?:Engineer|Developer|Architect|Specialist|Manager|Analyst|Consultant|Tester|Testing)[^\n]{0,50})/i,
      /(?:as|for|position of|role of)\s+["']?([A-Z][^\n]{10,150}?)(?:["']|[\s-]*(?:\(|Location|Contract|Duration|Rate|Max Rate))/i,
      /(?:Senior|Junior|Lead|Principal|Staff|SDET)\s+[A-Z][A-Za-z\s&()-]+(?:Engineer|Developer|Architect|Specialist|Manager|Analyst|Consultant|Tester)[^\n]{0,50}/i,
      /([A-Z][A-Za-z\s&()-]+(?:Engineer|Developer|Architect|Specialist|Manager|Analyst|Consultant|Lead|Senior|Junior|SDET|QA|Tester)[^\n]{0,50})/i
    ];
    
    // Try to find title in first few lines (before description) - look for patterns like "SDET - Selenium Tester"
    const lines = text.split('\n').slice(0, 30);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      // Check for direct job title patterns like "SDET - Selenium Tester"
      if (line.match(/^[A-Z]{2,10}\s*[-–]\s*[A-Z]/) || 
          line.match(/^(?:Job Title|Position|Role|Title)[\s:–-]/i)) {
        for (const pattern of bodyTitlePatterns) {
          const match = line.match(pattern);
          if (match && match[1]) {
            title = match[1].trim();
            // Clean up title - remove common prefixes
            title = title.replace(/^(Need|Looking for|Requirement|Position|Job Title|Title|Role)[\s:–-]+/i, '').trim();
            if (title.length >= 5 && title.length < 200 &&
                !title.toLowerCase().includes('hello') &&
                !title.toLowerCase().includes('greetings') &&
                !title.toLowerCase().includes('gmail') &&
                !title.toLowerCase().includes('search') &&
                !title.toLowerCase().includes('configuration')) {
              log(`✓ Found title from body line ${i}: "${title}"`);
              break;
            }
          } else if (match && match[0]) {
            // Pattern matched but no capture group
            title = match[0].trim();
            title = title.replace(/^(Need|Looking for|Requirement|Position|Job Title|Title|Role)[\s:–-]+/i, '').trim();
            if (title.length >= 5 && title.length < 200 &&
                !title.toLowerCase().includes('hello') &&
                !title.toLowerCase().includes('greetings') &&
                !title.toLowerCase().includes('configuration')) {
              log(`✓ Found title from body line ${i}: "${title}"`);
              break;
            }
          }
        }
        if (title && title.length >= 5) break;
      }
    }
  }
  
  if (!title || title.length < 5 || title.toLowerCase().includes('hello') || title.toLowerCase().includes('greetings')) {
    title = 'Job from Email';
    log('⚠ Could not extract job title, using default');
  }
  
  // Extract skills - only from mentioned skills or use AI to extract from description
  let skills = 'N/A';
  
  // First, try to find explicitly mentioned skills sections
  const skillsSections = [
    /(?:Skills|Technical Skills|Required Skills|Top Skills|Must Have|Must-Have)[\s:]+([^\n]{10,500})/i,
    /(?:Top\s+\d+\s+)?(?:Must\s+Have|Must-Have)[\s:]+([^\n]{10,500})/i,
    /(?:Technologies|Tech Stack|Tools)[\s:]+([^\n]{10,500})/i
  ];
  
  let mentionedSkills = '';
  for (const pattern of skillsSections) {
    const match = text.match(pattern);
    if (match && match[1]) {
      mentionedSkills = match[1].trim();
      break;
    }
  }
  
  if (mentionedSkills) {
    // Extract skills from mentioned section
    skills = extractSkills(mentionedSkills) || 'N/A';
    log(`✓ Found skills from mentioned section: ${skills}`);
  } else {
    // No explicit skills section - use AI to extract from description/responsibilities
    try {
      const skillsResponse = await new Promise((resolve) => {
        chrome.runtime.sendMessage({
          action: 'extractSkills',
          text: text.substring(0, 2000),
          title: title
        }, (response) => {
          resolve(response || { success: false, skills: 'N/A' });
        });
      });
      
      if (skillsResponse && skillsResponse.success && skillsResponse.skills) {
        skills = skillsResponse.skills;
        log(`✓ Extracted skills using AI: ${skills}`);
      } else {
        // Fallback: only extract if skills are clearly mentioned in text
        const extracted = extractSkills(text);
        if (extracted && extracted !== 'N/A' && extracted.length > 0) {
          skills = extracted;
        } else {
          skills = 'N/A';
        }
      }
    } catch (error) {
      logError('Skills extraction failed, using fallback:', error);
      // Only extract if clearly mentioned
      const extracted = extractSkills(text);
      skills = (extracted && extracted.length > 0) ? extracted : 'N/A';
    }
  }
  
  // Clean text before sending to AI - remove greetings, signatures, etc.
  let cleanedText = text;
  
  // Remove common email patterns
  cleanedText = cleanedText.replace(/^(Hi|Hello|Greetings|Dear)[\s,]+[^\n]*/i, '');
  cleanedText = cleanedText.replace(/(Thanks?[\s&]*Regards?|Thank you|Best regards|Sincerely)[\s,]*[^\n]*/i, '');
  cleanedText = cleanedText.replace(/(Images not displayed|SHOW IMAGES|ALWAYS SHOW IMAGES)/gi, '');
  
  // Remove email signatures (usually at the end) - but keep job description
  const signaturePatterns = [
    /(?:Thanks?[\s&]*Regards?|Thank you|Best regards|Sincerely)[\s\S]*$/i,
    /(?:Team Lead|Sr\.|Senior|Manager|Director|Naga Team)[\s\S]*$/i
  ];
  
  for (const pattern of signaturePatterns) {
    cleanedText = cleanedText.replace(pattern, '');
  }
  
  // Remove "Please share profile" type requests at the start
  cleanedText = cleanedText.replace(/^[^\n]*(?:Please share|share the profile|which is not submitted)[^\n]*/i, '');
  
  // Use AI to consolidate description (via background service worker)
  let description;
  try {
    description = await consolidateDescription(cleanedText, title || 'Job from Email');
    
    // Validate AI response - if it seems generic or wrong, use fallback
    if (description && (
        description.toLowerCase().includes('configuration specialist') && !cleanedText.toLowerCase().includes('configuration specialist') ||
        description.toLowerCase().includes('ideal candidate') && description.length < 200 ||
        !description.toLowerCase().includes(title.toLowerCase().split(' ')[0])
      )) {
      log('⚠ AI response seems generic, using fallback');
      description = cleanDescription(cleanedText);
    }
  } catch (error) {
    logError('AI consolidation failed, using fallback:', error);
    description = cleanDescription(cleanedText);
  }
  
  // Final fallback: if description is too short or seems wrong, use cleaned text directly
  if (!description || description.length < 100) {
    description = cleanDescription(cleanedText);
  }
  
  return {
    title: title.trim(),
    description: description || cleanDescription(text),
    skills: skills,
    vendorEmail: vendorEmail || '',
    sourceUrl: window.location.href,
    extractedAt: new Date().toISOString()
  };
}

// Extract job site URL
function extractJobSiteUrl() {
  if (window.location.href.includes('zenoautoapply.com')) {
    return window.location.origin + '/manage-jobs';
  }
  
  const links = document.querySelectorAll('a[href]');
  for (const link of links) {
    const href = link.href.toLowerCase();
    const text = link.textContent.toLowerCase();
    if ((text.includes('post job') || text.includes('manage job') || href.includes('manage-job')) && href.includes('zenoautoapply.com')) {
      return href;
    }
  }
  
  return 'https://zenoautoapply.com/api/jobs';
}

// Fill job posting form on ZenoAutoApply
async function fillJobFormOnPage(jobData) {
  if (!window.location.href.includes('zenoautoapply.com/manage-jobs')) {
    throw new Error('Not on job posting page');
  }
  
  // Find form fields
  const titleField = document.querySelector('input[name*="title"], input[id*="title"], input[placeholder*="title" i]');
  const descriptionField = document.querySelector('textarea[name*="description"], textarea[id*="description"], textarea[placeholder*="description" i]');
  const skillsField = document.querySelector('input[name*="skill"], input[id*="skill"], textarea[name*="skill"], textarea[id*="skill"]');
  const vendorEmailField = document.querySelector('input[name*="vendor"], input[id*="vendor"], input[name*="email"], input[id*="email"], input[placeholder*="vendor" i], input[placeholder*="email" i]');
  
  if (titleField) {
    titleField.value = jobData.title || '';
    titleField.dispatchEvent(new Event('input', { bubbles: true }));
    titleField.dispatchEvent(new Event('change', { bubbles: true }));
  }
  
  if (descriptionField) {
    descriptionField.value = jobData.description || '';
    descriptionField.dispatchEvent(new Event('input', { bubbles: true }));
    descriptionField.dispatchEvent(new Event('change', { bubbles: true }));
  }
  
  if (skillsField) {
    skillsField.value = jobData.skills || '';
    skillsField.dispatchEvent(new Event('input', { bubbles: true }));
    skillsField.dispatchEvent(new Event('change', { bubbles: true }));
  }
  
  // Fill vendor email if available
  if (vendorEmailField && jobData.vendorEmail) {
    vendorEmailField.value = jobData.vendorEmail;
    vendorEmailField.dispatchEvent(new Event('input', { bubbles: true }));
    vendorEmailField.dispatchEvent(new Event('change', { bubbles: true }));
    log(`✓ Filled vendor email: ${jobData.vendorEmail}`);
  }
  
  return { success: true };
}

