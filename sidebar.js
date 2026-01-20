// Sidebar script - runs in the page context, injected by content script

(function() {
  'use strict';
  
  // Simple log function for debugging
  function log(msg) {
    console.log('[Job Extractor Sidebar]', msg);
  }

  // Inject sidebar HTML and styles
  function injectSidebar() {
    log('Starting sidebar injection...');
    // Remove existing sidebar if any
    const existing = document.getElementById('job-extractor-sidebar');
    if (existing) {
      log('Removing existing sidebar');
      existing.remove();
    }

    // Create sidebar container using DOM methods (avoid innerHTML for CSP compliance)
    const sidebar = document.createElement('div');
    sidebar.id = 'job-extractor-sidebar';
    
    // Create header
    const header = document.createElement('header');
    const h1 = document.createElement('h1');
    h1.textContent = 'Job Details Extractor';
    const closeBtn = document.createElement('button');
    closeBtn.id = 'job-extractor-close';
    closeBtn.title = 'Close sidebar';
    closeBtn.textContent = '×';
    header.appendChild(h1);
    header.appendChild(closeBtn);
    
    // Create container
    const container = document.createElement('div');
    container.className = 'container';
    
    // Configuration section
    const configSection = document.createElement('div');
    configSection.className = 'section';
    const configH2 = document.createElement('h2');
    configH2.textContent = 'Configuration';
    const infoBox = document.createElement('div');
    infoBox.className = 'info-box';
    const infoP1 = document.createElement('p');
    infoP1.appendChild(document.createTextNode('✅ OpenAI API Key: '));
    const strong = document.createElement('strong');
    strong.textContent = 'Pre-configured';
    infoP1.appendChild(strong);
    const infoP2 = document.createElement('p');
    infoP2.style.fontSize = '11px';
    infoP2.style.color = '#666';
    infoP2.style.marginTop = '4px';
    infoP2.textContent = 'The extension uses a built-in API key. No setup needed!';
    infoBox.appendChild(infoP1);
    infoBox.appendChild(infoP2);
    
    const inputGroup = document.createElement('div');
    inputGroup.className = 'input-group';
    inputGroup.style.marginTop = '12px';
    const label = document.createElement('label');
    label.setAttribute('for', 'job-site-url');
    label.textContent = 'Job Site API URL (Auto-detected):';
    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'job-site-url';
    input.placeholder = 'Will be detected from page...';
    const buttonGroup1 = document.createElement('div');
    buttonGroup1.className = 'button-group';
    buttonGroup1.style.marginTop = '8px';
    const saveBtn = document.createElement('button');
    saveBtn.id = 'save-url';
    saveBtn.className = 'btn-success';
    saveBtn.textContent = 'Save';
    const reloadUrlBtn = document.createElement('button');
    reloadUrlBtn.id = 'reload-url';
    reloadUrlBtn.className = 'btn-secondary btn-reload';
    reloadUrlBtn.title = 'Reload from current page';
    reloadUrlBtn.textContent = '🔄';
    buttonGroup1.appendChild(saveBtn);
    buttonGroup1.appendChild(reloadUrlBtn);
    inputGroup.appendChild(label);
    inputGroup.appendChild(input);
    inputGroup.appendChild(buttonGroup1);
    configSection.appendChild(configH2);
    configSection.appendChild(infoBox);
    configSection.appendChild(inputGroup);
    
    // Jobs section
    const jobsSection = document.createElement('div');
    jobsSection.className = 'section jobs-section';
    const jobsH2 = document.createElement('h2');
    const jobCountSpan = document.createElement('span');
    jobCountSpan.id = 'job-count';
    jobCountSpan.textContent = '0';
    jobsH2.textContent = 'Extracted Jobs (';
    jobsH2.appendChild(jobCountSpan);
    jobsH2.appendChild(document.createTextNode(')'));
    const jobsList = document.createElement('div');
    jobsList.id = 'extracted-jobs-list';
    const bulkActions = document.createElement('div');
    bulkActions.className = 'button-group';
    bulkActions.id = 'bulk-actions';
    bulkActions.style.display = 'none';
    bulkActions.style.marginTop = '10px';
    const postAllBtn = document.createElement('button');
    postAllBtn.id = 'post-all-btn';
    postAllBtn.className = 'btn-success';
    postAllBtn.textContent = 'Start Posting Jobs';
    const fillNextBtn = document.createElement('button');
    fillNextBtn.id = 'fill-next-btn';
    fillNextBtn.className = 'btn-primary';
    fillNextBtn.textContent = 'Fill Next Job';
    fillNextBtn.style.display = 'none';
    const clearAllBtn = document.createElement('button');
    clearAllBtn.id = 'clear-all-btn';
    clearAllBtn.className = 'btn-secondary';
    clearAllBtn.textContent = 'Clear All';
    bulkActions.appendChild(postAllBtn);
    bulkActions.appendChild(fillNextBtn);
    bulkActions.appendChild(clearAllBtn);
    jobsSection.appendChild(jobsH2);
    jobsSection.appendChild(jobsList);
    jobsSection.appendChild(bulkActions);
    
    // Actions section
    const actionsSection = document.createElement('div');
    actionsSection.className = 'section extract-section';
    const actionsH2 = document.createElement('h2');
    actionsH2.textContent = 'Actions';
    const buttonGroup2 = document.createElement('div');
    buttonGroup2.className = 'button-group';
    const extractBtn = document.createElement('button');
    extractBtn.id = 'extract-btn';
    extractBtn.className = 'btn-primary';
    extractBtn.textContent = 'Extract from Current Page';
    const reloadBtn = document.createElement('button');
    reloadBtn.id = 'reload-btn';
    reloadBtn.className = 'btn-secondary';
    reloadBtn.textContent = '🔄 Reload Page';
    buttonGroup2.appendChild(extractBtn);
    buttonGroup2.appendChild(reloadBtn);
    const statusDiv = document.createElement('div');
    statusDiv.id = 'extraction-status';
    statusDiv.className = 'status';
    actionsSection.appendChild(actionsH2);
    actionsSection.appendChild(buttonGroup2);
    actionsSection.appendChild(statusDiv);
    
    // Assemble sidebar
    container.appendChild(configSection);
    container.appendChild(jobsSection);
    container.appendChild(actionsSection);
    sidebar.appendChild(header);
    sidebar.appendChild(container);

    // Inject styles
    const style = document.createElement('style');
    style.textContent = `
      #job-extractor-sidebar {
        position: fixed !important;
        top: 0 !important;
        right: 0 !important;
        width: 450px !important;
        height: 100vh !important;
        max-height: 100vh !important;
        background: #ffffff !important;
        box-shadow: -2px 0 10px rgba(0, 0, 0, 0.1) !important;
        z-index: 2147483647 !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif !important;
        display: flex !important;
        flex-direction: column !important;
        visibility: visible !important;
        opacity: 1 !important;
      }

      #job-extractor-sidebar header {
        background: #2c3e50 !important;
        color: white !important;
        padding: 16px 20px !important;
        flex-shrink: 0 !important;
        display: flex !important;
        justify-content: space-between !important;
        align-items: center !important;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1) !important;
      }

      #job-extractor-sidebar header h1 {
        font-size: 18px !important;
        font-weight: 600 !important;
        margin: 0 !important;
      }

      #job-extractor-close {
        background: transparent !important;
        border: none !important;
        color: white !important;
        font-size: 24px !important;
        cursor: pointer !important;
        padding: 0 !important;
        width: 30px !important;
        height: 30px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        border-radius: 4px !important;
        transition: background 0.2s !important;
      }

      #job-extractor-close:hover {
        background: rgba(255, 255, 255, 0.2) !important;
      }

      #job-extractor-sidebar .container {
        padding: 20px !important;
        display: flex !important;
        flex-direction: column !important;
        flex: 1 !important;
        overflow-y: auto !important;
        gap: 16px !important;
        background: #f5f5f5 !important;
      }

      #job-extractor-sidebar .section {
        background: #f9f9f9 !important;
        padding: 16px !important;
        border-radius: 8px !important;
        border: 1px solid #e0e0e0 !important;
      }

      #job-extractor-sidebar .section h2 {
        font-size: 16px !important;
        color: #333 !important;
        margin-bottom: 12px !important;
        font-weight: 600 !important;
      }

      #job-extractor-sidebar .info-box {
        background: #e8f5e9 !important;
        padding: 12px !important;
        border-radius: 6px !important;
        font-size: 13px !important;
        color: #2e7d32 !important;
        margin-bottom: 12px !important;
      }

      #job-extractor-sidebar .input-group {
        display: flex !important;
        flex-direction: column !important;
        gap: 8px !important;
      }

      #job-extractor-sidebar label {
        font-size: 13px !important;
        font-weight: 500 !important;
        color: #555 !important;
      }

      #job-extractor-sidebar input[type="text"] {
        width: 100% !important;
        padding: 10px 12px !important;
        border: 1px solid #ddd !important;
        border-radius: 6px !important;
        font-size: 13px !important;
        transition: border-color 0.2s !important;
      }
      
      #job-extractor-sidebar input[type="text"]:focus {
        outline: none !important;
        border-color: #4285f4 !important;
        box-shadow: 0 0 0 2px rgba(66, 133, 244, 0.1) !important;
      }

      #job-extractor-sidebar .button-group {
        display: flex !important;
        gap: 8px !important;
        flex-wrap: wrap !important;
        margin-top: 8px !important;
      }

      #job-extractor-sidebar button,
      #job-extractor-sidebar button[type="button"],
      #job-extractor-sidebar button:not(#job-extractor-close) {
        display: inline-block !important;
        padding: 10px 16px !important;
        margin: 0 !important;
        border: 1px solid transparent !important;
        border-radius: 6px !important;
        font-size: 13px !important;
        font-weight: 500 !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif !important;
        cursor: pointer !important;
        transition: all 0.2s !important;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1) !important;
        text-align: center !important;
        text-decoration: none !important;
        text-transform: none !important;
        letter-spacing: normal !important;
        user-select: none !important;
        -webkit-appearance: none !important;
        appearance: none !important;
        white-space: nowrap !important;
        vertical-align: middle !important;
        line-height: 1.4 !important;
        min-height: 38px !important;
      }
      
      #job-extractor-sidebar button:hover {
        transform: translateY(-1px) !important;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15) !important;
      }
      
      #job-extractor-sidebar button:active {
        transform: translateY(0px) !important;
        box-shadow: 0 1px 1px rgba(0, 0, 0, 0.1) !important;
      }
      
      #job-extractor-sidebar button:focus {
        outline: 2px solid #4285f4 !important;
        outline-offset: 2px !important;
      }

      /* Primary buttons (blue) */
      #job-extractor-sidebar .btn-primary,
      #job-extractor-sidebar button.btn-primary,
      #job-extractor-sidebar #extract-btn {
        background: #4285f4 !important;
        color: white !important;
        border: 1px solid #357ae8 !important;
      }

      #job-extractor-sidebar .btn-primary:hover,
      #job-extractor-sidebar button.btn-primary:hover,
      #job-extractor-sidebar #extract-btn:hover {
        background: #357ae8 !important;
        border-color: #2968c8 !important;
      }

      /* Success buttons (green) */
      #job-extractor-sidebar .btn-success,
      #job-extractor-sidebar button.btn-success,
      #job-extractor-sidebar #save-url,
      #job-extractor-sidebar #post-all-btn {
        background: #34a853 !important;
        color: white !important;
        border: 1px solid #2d8f47 !important;
      }

      #job-extractor-sidebar .btn-success:hover,
      #job-extractor-sidebar button.btn-success:hover,
      #job-extractor-sidebar #save-url:hover,
      #job-extractor-sidebar #post-all-btn:hover {
        background: #2d8f47 !important;
        border-color: #267d3f !important;
      }
      
      #job-extractor-sidebar #fill-next-btn {
        background: #4285f4 !important;
        color: white !important;
        border: 1px solid #357ae8 !important;
      }
      
      #job-extractor-sidebar #fill-next-btn:hover {
        background: #357ae8 !important;
        border-color: #2968c8 !important;
      }

      /* Secondary buttons (gray) */
      #job-extractor-sidebar .btn-secondary,
      #job-extractor-sidebar button.btn-secondary,
      #job-extractor-sidebar #reload-btn,
      #job-extractor-sidebar #reload-url,
      #job-extractor-sidebar #clear-all-btn {
        background: #f1f1f1 !important;
        color: #333 !important;
        border: 1px solid #ddd !important;
      }

      #job-extractor-sidebar .btn-secondary:hover,
      #job-extractor-sidebar button.btn-secondary:hover,
      #job-extractor-sidebar #reload-btn:hover,
      #job-extractor-sidebar #reload-url:hover,
      #job-extractor-sidebar #clear-all-btn:hover {
        background: #e0e0e0 !important;
        border-color: #ccc !important;
      }
      
      /* Ensure all buttons have proper styles - override any page CSS */
      #job-extractor-sidebar #extract-btn,
      #job-extractor-sidebar #reload-btn,
      #job-extractor-sidebar #save-url,
      #job-extractor-sidebar #reload-url,
      #job-extractor-sidebar #post-all-btn,
      #job-extractor-sidebar #fill-next-btn,
      #job-extractor-sidebar #clear-all-btn {
        background-color: inherit !important;
        color: inherit !important;
        border: inherit !important;
        padding: 10px 16px !important;
        display: inline-block !important;
        font-size: 13px !important;
        font-weight: 500 !important;
        cursor: pointer !important;
        text-decoration: none !important;
      }

      #job-extractor-sidebar .btn-reload,
      #job-extractor-sidebar button.btn-reload {
        padding: 8px 12px !important;
        font-size: 14px !important;
      }

      #job-extractor-sidebar .jobs-section {
        flex: 1 !important;
        min-height: 300px !important;
        display: flex !important;
        flex-direction: column !important;
      }

      #job-extractor-sidebar #extracted-jobs-list {
        flex: 1 !important;
        overflow-y: auto !important;
        max-height: 500px !important;
        margin-bottom: 12px !important;
        min-height: 200px !important;
      }

      #job-extractor-sidebar .job-item {
        background: white !important;
        padding: 16px !important;
        border-radius: 8px !important;
        border: 1px solid #e0e0e0 !important;
        margin-bottom: 12px !important;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05) !important;
        transition: box-shadow 0.2s !important;
      }
      
      #job-extractor-sidebar .job-item:hover {
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1) !important;
      }

      #job-extractor-sidebar .job-item-header {
        display: flex !important;
        justify-content: space-between !important;
        align-items: center !important;
        margin-bottom: 8px !important;
      }

      #job-extractor-sidebar .job-item-header h3 {
        font-size: 15px !important;
        font-weight: 600 !important;
        color: #2c3e50 !important;
        margin: 0 !important;
        line-height: 1.4 !important;
      }

      #job-extractor-sidebar .job-detail {
        font-size: 13px !important;
        color: #555 !important;
        margin-bottom: 8px !important;
        line-height: 1.5 !important;
      }

      #job-extractor-sidebar .job-detail strong {
        color: #2c3e50 !important;
        font-weight: 600 !important;
        min-width: 80px !important;
        display: inline-block !important;
      }

      #job-extractor-sidebar .job-requirements {
        font-size: 12px !important;
        color: #444 !important;
        max-height: 200px !important;
        overflow-y: auto !important;
        padding: 12px !important;
        background: #f9f9f9 !important;
        border-radius: 6px !important;
        margin-top: 8px !important;
        line-height: 1.6 !important;
        border: 1px solid #e8e8e8 !important;
      }

      #job-extractor-sidebar .status {
        margin-top: 12px !important;
        padding: 10px !important;
        border-radius: 6px !important;
        font-size: 12px !important;
        display: none !important;
      }

      #job-extractor-sidebar .status.success {
        background: #e8f5e9 !important;
        color: #2e7d32 !important;
        display: block !important;
      }

      #job-extractor-sidebar .status.error {
        background: #ffebee !important;
        color: #c62828 !important;
        display: block !important;
      }

      #job-extractor-sidebar .status.warning {
        background: #fff3e0 !important;
        color: #e65100 !important;
        display: block !important;
      }

      #job-extractor-sidebar .status.info {
        background: #e3f2fd !important;
        color: #1565c0 !important;
        display: block !important;
      }

      #job-extractor-sidebar .extract-section {
        flex-shrink: 0 !important;
      }

      #job-extractor-sidebar::-webkit-scrollbar,
      #extracted-jobs-list::-webkit-scrollbar {
        width: 8px !important;
      }

      #job-extractor-sidebar::-webkit-scrollbar-track,
      #extracted-jobs-list::-webkit-scrollbar-track {
        background: #f1f1f1 !important;
      }

      #job-extractor-sidebar::-webkit-scrollbar-thumb,
      #extracted-jobs-list::-webkit-scrollbar-thumb {
        background: #888 !important;
        border-radius: 4px !important;
      }

      #job-extractor-sidebar::-webkit-scrollbar-thumb:hover,
      #extracted-jobs-list::-webkit-scrollbar-thumb:hover {
        background: #555 !important;
      }
    `;

    // Make sure body exists (especially important for Gmail which loads dynamically)
    if (!document.body) {
      // Wait for body to be ready - try multiple times for Gmail
      let attempts = 0;
      const checkBody = setInterval(() => {
        attempts++;
        if (document.body || attempts > 20) {
          clearInterval(checkBody);
          if (document.body) {
            injectSidebar();
          } else {
            log('✗ Body not found after waiting');
          }
        }
      }, 100);
      return;
    }
    
    // Inject styles first (remove if exists)
    const existingStyle = document.getElementById('job-extractor-sidebar-style');
    if (existingStyle) {
      existingStyle.remove();
    }
    style.id = 'job-extractor-sidebar-style';
    document.head.appendChild(style);
    
    // Inject sidebar into body (append at end so it's on top)
    document.body.appendChild(sidebar);
    log('Sidebar element appended to body');
    
    // Verify sidebar is in DOM
    const verifySidebar = document.getElementById('job-extractor-sidebar');
    if (verifySidebar) {
      log('✓ Sidebar verified in DOM');
    } else {
      log('✗ ERROR: Sidebar not found in DOM after append!');
    }

    // Adjust page margin to accommodate sidebar
    document.body.style.marginRight = '450px';
    document.body.style.transition = 'margin-right 0.3s ease';
    log('Page margin adjusted');
    
    // Force visibility check
    const computedStyle = window.getComputedStyle(sidebar);
    log('Sidebar computed display:', computedStyle.display);
    log('Sidebar computed visibility:', computedStyle.visibility);
    log('Sidebar computed opacity:', computedStyle.opacity);
    log('Sidebar computed z-index:', computedStyle.zIndex);
    
    // Force sidebar to be visible with inline styles (highest priority)
    sidebar.style.cssText = `
      position: fixed !important;
      top: 0 !important;
      right: 0 !important;
      width: 450px !important;
      height: 100vh !important;
      max-height: 100vh !important;
      background: #ffffff !important;
      box-shadow: -2px 0 10px rgba(0, 0, 0, 0.1) !important;
      z-index: 2147483647 !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      display: flex !important;
      flex-direction: column !important;
      visibility: visible !important;
      opacity: 1 !important;
    `;
    
    // Force all buttons to have proper button styling
    setTimeout(() => {
      try {
        const allButtons = sidebar.querySelectorAll('button');
        log(`Found ${allButtons.length} buttons to style`);
        allButtons.forEach(btn => {
          try {
            if (btn.id !== 'job-extractor-close') {
              btn.style.cssText += `
                display: inline-block !important;
                padding: 10px 16px !important;
                margin: 0 !important;
                border: 1px solid transparent !important;
                border-radius: 6px !important;
                font-size: 13px !important;
                font-weight: 500 !important;
                cursor: pointer !important;
                text-align: center !important;
                text-decoration: none !important;
                min-height: 38px !important;
              `;
              
              // Apply class-specific colors
              if (btn.classList.contains('btn-primary') || btn.id === 'extract-btn') {
                btn.style.background = '#4285f4';
                btn.style.color = 'white';
                btn.style.borderColor = '#357ae8';
              } else if (btn.classList.contains('btn-success') || btn.id === 'save-url' || btn.id === 'post-all-btn') {
                btn.style.background = '#34a853';
                btn.style.color = 'white';
                btn.style.borderColor = '#2d8f47';
              } else if (btn.id === 'fill-next-btn' || btn.classList.contains('btn-primary') || btn.id === 'extract-btn') {
                btn.style.background = '#4285f4';
                btn.style.color = 'white';
                btn.style.borderColor = '#357ae8';
              } else if (btn.classList.contains('btn-secondary') || btn.id === 'reload-btn' || btn.id === 'reload-url' || btn.id === 'clear-all-btn') {
                btn.style.background = '#f1f1f1';
                btn.style.color = '#333';
                btn.style.borderColor = '#ddd';
              }
            }
          } catch (btnError) {
            console.error('[Job Extractor] Error styling button:', btnError);
          }
        });
        log('Button styling complete');
      } catch (error) {
        console.error('[Job Extractor] Error in button styling timeout:', error);
      }
    }, 150);
    
    console.log('[Job Extractor] Sidebar injected and visible', sidebar);
    
    // Wait for DOM to be ready before setting up event listeners
    setTimeout(() => {
      setupSidebarEventListeners();
      // Request initial jobs from content script
      requestJobsFromContent();
    }, 100);
  }
  
  // Request jobs from content script (which has access to chrome.storage)
  function requestJobsFromContent() {
    try {
      window.postMessage({ 
        type: 'JOB_EXTRACTOR_SIDEBAR', 
        data: { action: 'getJobs' } 
      }, '*');
    } catch (error) {
      console.error('[Job Extractor] Error requesting jobs:', error);
    }
  }

  // Setup event listeners for sidebar buttons
  function setupSidebarEventListeners() {
    // Setup message bridge
    window.jobExtractorSidebar = {
      sendMessage: function(message) {
        return new Promise((resolve) => {
          const msgId = Date.now() + Math.random();
          message.id = msgId;
          window.postMessage({ type: 'JOB_EXTRACTOR_SIDEBAR', data: message }, '*');
          
          // Listen for response
          const handler = (event) => {
            if (event.data && event.data.type === 'JOB_EXTRACTOR_RESPONSE' && event.data.id === msgId) {
              window.removeEventListener('message', handler);
              resolve(event.data.data);
            }
          };
          window.addEventListener('message', handler);
          
          // Timeout after 30 seconds
          setTimeout(() => {
            window.removeEventListener('message', handler);
            resolve({ success: false, error: 'Request timeout' });
          }, 30000);
        });
      }
    };
    
    // Listen for job updates from content script
    window.addEventListener('message', (event) => {
      if (event.source !== window) return;
      
      if (event.data && event.data.type === 'JOB_EXTRACTOR_RESPONSE') {
        const response = event.data.data;
        if (response && response.allJobs !== undefined) {
          updateJobsDisplay(response.allJobs || []);
        }
      }
      
      // Also listen for direct job updates
      if (event.data && event.data.type === 'JOB_EXTRACTOR_UPDATE_JOBS') {
        if (event.data.data) {
          updateJobsDisplay(event.data.data);
        }
      }
    });
    
    // Close button
    const closeBtn = document.getElementById('job-extractor-close');
    if (closeBtn) {
      closeBtn.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        const sidebar = document.getElementById('job-extractor-sidebar');
        if (sidebar) {
          // Force hide with multiple methods
          sidebar.style.cssText += `
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
          `;
          if (document.body) {
            document.body.style.marginRight = '0';
          }
          // Notify content script that sidebar was closed
          window.postMessage({
            type: 'JOB_EXTRACTOR_SIDEBAR_CLOSED'
          }, '*');
          log('Sidebar closed');
        }
      };
    }
    
    // Extract button
    const extractBtn = document.getElementById('extract-btn');
    if (extractBtn) {
      extractBtn.onclick = async function() {
        const statusEl = document.getElementById('extraction-status');
        if (statusEl) {
          statusEl.className = 'status info';
          statusEl.textContent = 'Extracting selected job...';
          statusEl.style.display = 'block';
        }
        
        try {
          const message = { action: 'extractJob' };
          const response = await window.jobExtractorSidebar.sendMessage(message);
          
          if (response && response.success) {
            // Update jobs list in sidebar
            if (response.allJobs) {
              updateJobsDisplay(response.allJobs);
            }
            
            if (statusEl) {
              statusEl.className = 'status success';
              const count = response.allJobs ? response.allJobs.length : 1;
              statusEl.textContent = 'Job extracted! Total: ' + count + ' job(s) saved.';
            }
          } else {
            if (statusEl) {
              statusEl.className = 'status error';
              statusEl.textContent = response?.error || 'Failed to extract job';
            }
          }
        } catch (error) {
          if (statusEl) {
            statusEl.className = 'status error';
            statusEl.textContent = 'Error: ' + (error.message || 'Unknown error');
          }
        }
      };
    }
    
    // Reload button
    const reloadBtn = document.getElementById('reload-btn');
    if (reloadBtn) {
      reloadBtn.onclick = function() {
        window.location.reload();
      };
    }
    
    // Save URL button
    const saveUrlBtn = document.getElementById('save-url');
    if (saveUrlBtn) {
      saveUrlBtn.onclick = async function() {
        const urlInput = document.getElementById('job-site-url');
        if (urlInput && urlInput.value) {
          try {
            const response = await window.jobExtractorSidebar.sendMessage({
              action: 'saveUrl',
              url: urlInput.value
            });
            
            const statusEl = document.getElementById('extraction-status');
            if (statusEl) {
              if (response && response.success) {
                statusEl.className = 'status success';
                statusEl.textContent = 'Job site URL saved!';
                statusEl.style.display = 'block';
                setTimeout(() => {
                  statusEl.style.display = 'none';
                }, 3000);
              } else {
                statusEl.className = 'status error';
                statusEl.textContent = response?.error || 'Failed to save URL';
                statusEl.style.display = 'block';
              }
            }
          } catch (error) {
            console.error('Error saving URL:', error);
            const statusEl = document.getElementById('extraction-status');
            if (statusEl) {
              statusEl.className = 'status error';
              statusEl.textContent = 'Error saving URL';
              statusEl.style.display = 'block';
            }
          }
        } else {
          const statusEl = document.getElementById('extraction-status');
          if (statusEl) {
            statusEl.className = 'status error';
            statusEl.textContent = 'Please enter a URL first';
            statusEl.style.display = 'block';
          }
        }
      };
    }
    
    // Reload URL button
    const reloadUrlBtn = document.getElementById('reload-url');
    if (reloadUrlBtn) {
      reloadUrlBtn.onclick = async function() {
        try {
          const response = await window.jobExtractorSidebar.sendMessage({
            action: 'reloadUrl'
          });
          if (response && response.success && response.url) {
            const urlInput = document.getElementById('job-site-url');
            if (urlInput) {
              urlInput.value = response.url;
            }
          }
        } catch (error) {
          console.error('Error reloading URL:', error);
        }
      };
    }
    
    // Post All Jobs button (starts the process - fills first job)
    const postAllBtn = document.getElementById('post-all-btn');
    if (postAllBtn) {
      postAllBtn.onclick = async function() {
        const statusEl = document.getElementById('extraction-status');
        const fillNextBtn = document.getElementById('fill-next-btn');
        
        if (statusEl) {
          statusEl.className = 'status info';
          statusEl.textContent = 'Filling first job...';
          statusEl.style.display = 'block';
        }
        
        try {
          const response = await window.jobExtractorSidebar.sendMessage({
            action: 'postAllJobs'
          });
          
          if (response && response.success) {
            if (statusEl) {
              statusEl.className = 'status success';
              statusEl.textContent = response.message || 'First job filled!';
            }
            // Show "Fill Next Job" button
            if (fillNextBtn) {
              fillNextBtn.style.display = 'inline-block';
            }
            // Hide "Start Posting Jobs" button
            if (postAllBtn) {
              postAllBtn.style.display = 'none';
            }
          } else {
            if (statusEl) {
              statusEl.className = 'status error';
              statusEl.textContent = response?.error || 'Failed to fill job';
            }
          }
        } catch (error) {
          if (statusEl) {
            statusEl.className = 'status error';
            statusEl.textContent = 'Error: ' + (error.message || 'Unknown error');
          }
        }
      };
    }
    
    // Fill Next Job button
    const fillNextBtn = document.getElementById('fill-next-btn');
    if (fillNextBtn) {
      fillNextBtn.onclick = async function() {
        const statusEl = document.getElementById('extraction-status');
        
        if (statusEl) {
          statusEl.className = 'status info';
          statusEl.textContent = 'Filling next job...';
          statusEl.style.display = 'block';
        }
        
        try {
          const response = await window.jobExtractorSidebar.sendMessage({
            action: 'fillNextJob'
          });
          
          if (response && response.success) {
            if (statusEl) {
              statusEl.className = 'status success';
              statusEl.textContent = response.message || 'Next job filled!';
            }
            
            // If this was the last job, hide the button and show "Start Posting Jobs" again
            if (response.isLast) {
              if (fillNextBtn) {
                fillNextBtn.style.display = 'none';
              }
              if (postAllBtn) {
                postAllBtn.style.display = 'inline-block';
                postAllBtn.textContent = 'Start Posting Jobs';
              }
            }
          } else {
            if (statusEl) {
              statusEl.className = 'status error';
              statusEl.textContent = response?.error || 'Failed to fill next job';
            }
            
            // If all done, reset buttons
            if (response && response.allDone) {
              if (fillNextBtn) {
                fillNextBtn.style.display = 'none';
              }
              if (postAllBtn) {
                postAllBtn.style.display = 'inline-block';
                postAllBtn.textContent = 'Start Posting Jobs';
              }
            }
          }
        } catch (error) {
          if (statusEl) {
            statusEl.className = 'status error';
            statusEl.textContent = 'Error: ' + (error.message || 'Unknown error');
          }
        }
      };
    }
    
    // Clear All button
    const clearAllBtn = document.getElementById('clear-all-btn');
    if (clearAllBtn) {
      clearAllBtn.onclick = async function() {
        if (confirm('Are you sure you want to clear all extracted jobs?')) {
          try {
            const response = await window.jobExtractorSidebar.sendMessage({
              action: 'clearAllJobs'
            });
            
            if (response && response.success) {
              updateJobsDisplay([]);
              const statusEl = document.getElementById('extraction-status');
              const fillNextBtn = document.getElementById('fill-next-btn');
              const postAllBtn = document.getElementById('post-all-btn');
              
              // Reset buttons
              if (fillNextBtn) {
                fillNextBtn.style.display = 'none';
              }
              if (postAllBtn) {
                postAllBtn.style.display = 'inline-block';
                postAllBtn.textContent = 'Start Posting Jobs';
              }
              
              if (statusEl) {
                statusEl.className = 'status success';
                statusEl.textContent = 'All jobs cleared!';
                statusEl.style.display = 'block';
              }
            }
          } catch (error) {
            console.error('Error clearing jobs:', error);
          }
        }
      };
    }
  }
  
  // Helper function to update jobs display
  function updateJobsDisplay(jobs) {
    const countEl = document.getElementById('job-count');
    const listEl = document.getElementById('extracted-jobs-list');
    const bulkActions = document.getElementById('bulk-actions');
    
    if (countEl) {
      countEl.textContent = (jobs && jobs.length) ? jobs.length.toString() : '0';
    }
    if (bulkActions) {
      bulkActions.style.display = (jobs && jobs.length > 0) ? 'flex' : 'none';
    }
    
    if (listEl && jobs && jobs.length > 0) {
      // Clear existing content
      listEl.textContent = '';
      
      jobs.forEach(function(job, idx) {
        const jobItem = document.createElement('div');
        jobItem.className = 'job-item';
        
        const header = document.createElement('div');
        header.className = 'job-item-header';
        const h3 = document.createElement('h3');
        h3.textContent = (idx + 1) + '. ' + (job.title || 'Untitled Job');
        header.appendChild(h3);
        jobItem.appendChild(header);
        
        const roleDetail = document.createElement('div');
        roleDetail.className = 'job-detail';
        const roleStrong = document.createElement('strong');
        roleStrong.textContent = 'Role: ';
        roleDetail.appendChild(roleStrong);
        roleDetail.appendChild(document.createTextNode(job.role || 'N/A'));
        jobItem.appendChild(roleDetail);
        
        const skillsDetail = document.createElement('div');
        skillsDetail.className = 'job-detail';
        const skillsStrong = document.createElement('strong');
        skillsStrong.textContent = 'Skills: ';
        skillsDetail.appendChild(skillsStrong);
        skillsDetail.appendChild(document.createTextNode(job.skills || 'N/A'));
        jobItem.appendChild(skillsDetail);
        
        if (job.vendorEmail) {
          const vendorDetail = document.createElement('div');
          vendorDetail.className = 'job-detail';
          const vendorStrong = document.createElement('strong');
          vendorStrong.textContent = 'Vendor Email: ';
          vendorDetail.appendChild(vendorStrong);
          vendorDetail.appendChild(document.createTextNode(job.vendorEmail));
          jobItem.appendChild(vendorDetail);
        }
        
        const descLabel = document.createElement('div');
        descLabel.className = 'job-detail';
        const descStrong = document.createElement('strong');
        descStrong.textContent = 'Description:';
        descLabel.appendChild(descStrong);
        jobItem.appendChild(descLabel);
        
        const descDiv = document.createElement('div');
        descDiv.className = 'job-requirements';
        descDiv.textContent = job.description || 'No description';
        jobItem.appendChild(descDiv);
        
        listEl.appendChild(jobItem);
      });
    } else if (listEl) {
      listEl.textContent = '';
      const emptyDiv = document.createElement('div');
      emptyDiv.style.padding = '20px';
      emptyDiv.style.textAlign = 'center';
      emptyDiv.style.color = '#666';
      emptyDiv.textContent = 'No jobs extracted yet. Click "Extract from Current Page" to get started.';
      listEl.appendChild(emptyDiv);
    }
  }

    // Initialize sidebar
    try {
      injectSidebar();
    } catch (error) {
      console.error('[Job Extractor] Error initializing sidebar:', error);
      // Try again after a short delay
      setTimeout(() => {
        try {
          injectSidebar();
        } catch (e) {
          console.error('[Job Extractor] Failed to initialize sidebar after retry:', e);
        }
      }, 500);
    }
  })();

