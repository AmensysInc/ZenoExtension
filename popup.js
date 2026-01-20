// Store extracted jobs in memory
let extractedJobs = [];

// Load saved configuration and jobs
document.addEventListener('DOMContentLoaded', async () => {
  const config = await chrome.storage.sync.get(['jobSiteUrl']);
  if (config.jobSiteUrl) {
    document.getElementById('job-site-url').value = config.jobSiteUrl;
  }
  
  // Load extracted jobs from storage
  const stored = await chrome.storage.local.get(['extractedJobs']);
  if (stored.extractedJobs) {
    extractedJobs = stored.extractedJobs;
    updateJobsList();
  }
  
  // Auto-detect job site URL on load
  await detectJobSiteUrl();
});

// Auto-detect job site URL from current page
async function detectJobSiteUrl() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const result = await chrome.tabs.sendMessage(tab.id, { action: 'extractJobSiteUrl' });
    if (result && result.success && result.url) {
      document.getElementById('job-site-url').value = result.url;
      await chrome.storage.sync.set({ jobSiteUrl: result.url });
    }
  } catch (error) {
    // Silently fail - user can manually enter URL
    console.log('Could not auto-detect job site URL');
  }
}

// Reload job site URL detection
document.getElementById('reload-url').addEventListener('click', async () => {
  await detectJobSiteUrl();
  showStatus('extraction-status', 'Job site URL reloaded!', 'success');
});

// Save job site URL
document.getElementById('save-url').addEventListener('click', async () => {
  const url = document.getElementById('job-site-url').value.trim();
  if (url) {
    await chrome.storage.sync.set({ jobSiteUrl: url });
    showStatus('extraction-status', 'Job site URL saved!', 'success');
  }
});

// Reload page
document.getElementById('reload-btn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.tabs.reload(tab.id);
  showStatus('extraction-status', 'Page reloaded!', 'success');
});

// Extract job from current page (single job at a time)
document.getElementById('extract-btn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  showStatus('extraction-status', 'Extracting selected job...', 'info');
  
  try {
    // Extract single selected job (for LinkedIn: from detail panel, for others: from current page)
    const result = await chrome.tabs.sendMessage(tab.id, { action: 'extractJob' });
    
    if (result && result.success && result.data) {
      // Check if job already exists (by title and source URL)
      const existingJob = extractedJobs.find(j => 
        j.title.toLowerCase().trim() === result.data.title.toLowerCase().trim() &&
        j.sourceUrl === (result.data.sourceUrl || tab.url)
      );
      
      if (existingJob) {
        showStatus('extraction-status', 'This job is already extracted!', 'warning');
        return;
      }
      
      // Add single job to list
      const jobData = {
        ...result.data,
        id: Date.now(),
        sourceUrl: result.data.sourceUrl || tab.url
      };
      extractedJobs.push(jobData);
      await saveExtractedJobs();
      updateJobsList();
      showStatus('extraction-status', `✓ Job extracted! Total: ${extractedJobs.length} job(s) saved. Select another job to extract more.`, 'success');
    } else {
      showStatus('extraction-status', result?.error || 'Failed to extract job details', 'error');
    }
    
    // Auto-detect job site URL if not set
    if (!document.getElementById('job-site-url').value) {
      await detectJobSiteUrl();
    }
  } catch (error) {
    // Try to inject script if content script not loaded
    if (error.message.includes('Receiving end does not exist') || error.message.includes('Could not establish connection')) {
      try {
        // Inject content script
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
        
        // Inject CSS if needed
        try {
          await chrome.scripting.insertCSS({
            target: { tabId: tab.id },
            files: ['content.css']
          });
        } catch (cssError) {
          // CSS injection is optional
        }
        
        // Wait a bit for script to initialize, then retry
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // Try extract all jobs first
        let result = await chrome.tabs.sendMessage(tab.id, { action: 'extractAllJobs' });
        
        if (!result || !result.success || (result.data && result.data.length === 0)) {
          result = await chrome.tabs.sendMessage(tab.id, { action: 'extractJob' });
        }
        
        if (result && result.success) {
          if (result.data && Array.isArray(result.data) && result.data.length > 0) {
            // Multiple jobs
            let addedCount = 0;
            for (const job of result.data) {
              const jobData = {
                ...job,
                id: Date.now() + addedCount,
                sourceUrl: job.sourceUrl || tab.url
              };
              extractedJobs.push(jobData);
              addedCount++;
            }
            await saveExtractedJobs();
            updateJobsList();
            showStatus('extraction-status', `Extracted ${addedCount} jobs! Total: ${extractedJobs.length}`, 'success');
          } else if (result.data.isListing && result.data.allJobs) {
            // Listing page with allJobs
            let addedCount = 0;
            for (const job of result.data.allJobs) {
              const jobData = {
                ...job,
                id: Date.now() + addedCount,
                sourceUrl: job.sourceUrl || tab.url
              };
              extractedJobs.push(jobData);
              addedCount++;
            }
            await saveExtractedJobs();
            updateJobsList();
            showStatus('extraction-status', `Extracted ${addedCount} jobs! Total: ${extractedJobs.length}`, 'success');
          } else {
            // Single job
            const jobData = {
              ...result.data,
              id: Date.now(),
              sourceUrl: result.data.sourceUrl || tab.url
            };
            extractedJobs.push(jobData);
            await saveExtractedJobs();
            updateJobsList();
            showStatus('extraction-status', `Job extracted! Total: ${extractedJobs.length}`, 'success');
          }
        } else {
          showStatus('extraction-status', result?.error || 'Failed to extract after injection', 'error');
        }
      } catch (retryError) {
        showStatus('extraction-status', 'Error: Could not inject script. Make sure you\'re on a valid page.', 'error');
      }
    } else {
      showStatus('extraction-status', 'Error: ' + error.message, 'error');
    }
  }
});

// Update jobs list display
function updateJobsList() {
  const listElement = document.getElementById('extracted-jobs-list');
  const countElement = document.getElementById('job-count');
  const bulkActions = document.getElementById('bulk-actions');
  
  countElement.textContent = extractedJobs.length;
  
  if (extractedJobs.length === 0) {
    listElement.innerHTML = '<div style="color: #999; font-size: 13px; text-align: center; padding: 60px 20px; display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%;"><p style="margin-bottom: 10px;">📋 No jobs extracted yet</p><p style="font-size: 11px; color: #aaa;">Click "Extract from Current Page" at the bottom to start</p></div>';
    bulkActions.style.display = 'none';
    return;
  }
  
  bulkActions.style.display = 'flex';
  
  // Helper function to escape HTML
  const escapeHtml = (text) => {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  };
  
  listElement.innerHTML = extractedJobs.map((job, index) => {
    let sourceHost = 'Unknown';
    if (job.sourceUrl) {
      try {
        if (job.sourceUrl.startsWith('http://') || job.sourceUrl.startsWith('https://') || job.sourceUrl.startsWith('file://')) {
          sourceHost = new URL(job.sourceUrl).hostname || new URL(job.sourceUrl).pathname.split('/').pop() || 'Local File';
        } else {
          sourceHost = job.sourceUrl;
        }
      } catch (e) {
        sourceHost = job.sourceUrl.length > 30 ? job.sourceUrl.substring(0, 30) + '...' : job.sourceUrl;
      }
    }
    
    const title = escapeHtml(job.title || 'Untitled Job');
    const role = escapeHtml(job.role || 'N/A');
    const skills = escapeHtml(job.skills || 'N/A');
    const requirements = escapeHtml(job.requirements || 'No requirements specified');
    
    return `
    <div class="job-item">
      <div class="job-item-header">
        <h3>${index + 1}. ${title}</h3>
        <button class="btn-delete-small" onclick="removeJob(${job.id})" title="Remove">×</button>
      </div>
      <div class="job-detail">
        <strong>Role:</strong> ${role}
      </div>
      <div class="job-detail">
        <strong>Skills:</strong> ${skills}
      </div>
      <div class="job-detail">
        <strong>Description:</strong>
      </div>
      <div class="job-requirements">${escapeHtml(job.description || requirements)}</div>
      <p class="job-source"><small>Source: ${escapeHtml(sourceHost)}</small></p>
      <div class="job-item-actions">
        <button class="btn-edit" onclick="editJob(${job.id})">Edit</button>
        <button class="btn-post" onclick="postSingleJob(${job.id})">Post</button>
      </div>
    </div>
  `;
  }).join('');
}

// Remove job from list
window.removeJob = async function(jobId) {
  extractedJobs = extractedJobs.filter(j => j.id !== jobId);
  await saveExtractedJobs();
  updateJobsList();
};

// Edit job
window.editJob = async function(jobId) {
  const job = extractedJobs.find(j => j.id === jobId);
  if (job) {
    populateJobForm(job);
    document.getElementById('job-preview-section').style.display = 'block';
    // Store current editing job ID
    document.getElementById('job-preview-section').dataset.editingId = jobId;
  }
};

// Save job (update existing or add new)
document.getElementById('save-job-btn').addEventListener('click', async () => {
  const jobData = getJobData();
  const editingId = document.getElementById('job-preview-section').dataset.editingId;
  
  if (editingId) {
    // Update existing
    const index = extractedJobs.findIndex(j => j.id == editingId);
    if (index !== -1) {
      extractedJobs[index] = { ...extractedJobs[index], ...jobData };
    }
  } else {
    // Add new
    jobData.id = Date.now();
    extractedJobs.push(jobData);
  }
  
  await saveExtractedJobs();
  updateJobsList();
  clearForm();
  showStatus('post-status', 'Job saved!', 'success');
});

// Post single job
window.postSingleJob = async function(jobId) {
  const job = extractedJobs.find(j => j.id === jobId);
  if (!job) return;
  
  await postJobToSite(job);
};

// Post job from edit form
document.getElementById('post-single-btn').addEventListener('click', async () => {
  const jobData = getJobData();
  const editingId = document.getElementById('job-preview-section').dataset.editingId;
  
  if (editingId) {
    const job = extractedJobs.find(j => j.id == editingId);
    if (job) {
      await postJobToSite({ ...job, ...jobData });
    }
  } else {
    await postJobToSite(jobData);
  }
});

// Post all jobs
document.getElementById('post-all-btn').addEventListener('click', async () => {
  if (extractedJobs.length === 0) {
    showStatus('extraction-status', 'No jobs to post', 'error');
    return;
  }
  
  // Check if we're on ZenoAutoApply page
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const isZenoPage = tab.url && tab.url.includes('zenoautoapply.com') && 
                     (tab.url.includes('manage-jobs') || tab.url.includes('post-jobs'));
  
  if (isZenoPage) {
    // Use bulk form filling
    showStatus('extraction-status', `Filling ${extractedJobs.length} jobs into form...`, 'info');
    
    try {
      const jobsToFill = extractedJobs.map(job => ({
        title: job.title,
        skills: job.skills,
        requirements: job.requirements
      }));
      
      const result = await chrome.tabs.sendMessage(tab.id, { 
        action: 'postJobsToPage', 
        jobs: jobsToFill 
      });
      
      if (result && result.success) {
        showStatus('extraction-status', `Filled ${result.result.successCount} job(s)! Please review and click Post button.`, 'success');
        // Clear jobs after successful fill
        extractedJobs = [];
        await saveExtractedJobs();
        updateJobsList();
      } else {
        showStatus('extraction-status', result?.error || 'Failed to fill jobs', 'error');
      }
    } catch (error) {
      showStatus('extraction-status', 'Error: ' + error.message, 'error');
    }
    return;
  }
  
  // Fallback to API posting
  const config = await chrome.storage.sync.get(['jobSiteUrl']);
  if (!config.jobSiteUrl) {
    showStatus('extraction-status', 'Please configure your job site URL first', 'error');
    return;
  }
  
  showStatus('extraction-status', `Posting ${extractedJobs.length} jobs...`, 'info');
  
  let successCount = 0;
  let failCount = 0;
  
  for (const job of extractedJobs) {
    try {
      await postJobToSite(job, false); // Don't show individual status
      successCount++;
    } catch (error) {
      failCount++;
      console.error('Failed to post job:', error);
    }
  }
  
  showStatus('extraction-status', `Posted: ${successCount} | Failed: ${failCount}`, successCount > 0 ? 'success' : 'error');
  
  // Clear successfully posted jobs
  if (successCount > 0) {
    extractedJobs = [];
    await saveExtractedJobs();
    updateJobsList();
  }
});

// Clear all jobs
document.getElementById('clear-all-btn').addEventListener('click', async () => {
  if (confirm(`Clear all ${extractedJobs.length} extracted jobs?`)) {
    extractedJobs = [];
    await saveExtractedJobs();
    updateJobsList();
    showStatus('extraction-status', 'All jobs cleared', 'success');
  }
});

// Post job to site
async function postJobToSite(jobData, showIndividualStatus = true) {
  // Check if we're on ZenoAutoApply page
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const isZenoPage = tab.url && tab.url.includes('zenoautoapply.com') && 
                     (tab.url.includes('manage-jobs') || tab.url.includes('post-jobs'));
  
  if (isZenoPage) {
    // Use form filling instead of API
    if (showIndividualStatus) {
      showStatus('post-status', 'Filling form...', 'info');
    }
    
    try {
      const result = await chrome.tabs.sendMessage(tab.id, { 
        action: 'fillJobForm', 
        jobData: {
          title: jobData.title,
          skills: jobData.skills,
          requirements: jobData.requirements
        }
      });
      
      if (result && result.success) {
        if (showIndividualStatus) {
          showStatus('post-status', 'Form filled! Please review and click Post button.', 'success');
        }
        return true;
      } else {
        throw new Error(result?.error || 'Failed to fill form');
      }
    } catch (error) {
      if (showIndividualStatus) {
        showStatus('post-status', 'Error: ' + error.message, 'error');
      }
      throw error;
    }
  }
  
  // Fallback to API posting if not on ZenoAutoApply page
  const config = await chrome.storage.sync.get(['jobSiteUrl']);
  if (!config.jobSiteUrl) {
    if (showIndividualStatus) {
      showStatus('post-status', 'Please configure your job site URL first', 'error');
    }
    throw new Error('Job site URL not configured');
  }
  
  if (showIndividualStatus) {
    showStatus('post-status', 'Posting job...', 'info');
  }
  
  try {
    const response = await fetch(config.jobSiteUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: jobData.title,
        role: jobData.role,
        skills: jobData.skills,
        requirements: jobData.requirements,
        extractedAt: jobData.extractedAt || new Date().toISOString(),
        sourceUrl: jobData.sourceUrl
      })
    });
    
    if (response.ok) {
      if (showIndividualStatus) {
        showStatus('post-status', 'Job posted successfully!', 'success');
      }
      return true;
    } else {
      const error = await response.text();
      if (showIndividualStatus) {
        showStatus('post-status', 'Failed to post: ' + error, 'error');
      }
      throw new Error(error);
    }
  } catch (error) {
    if (showIndividualStatus) {
      showStatus('post-status', 'Error: ' + error.message, 'error');
    }
    throw error;
  }
}

// Clear form
document.getElementById('clear-btn').addEventListener('click', () => {
  clearForm();
});

function populateJobForm(data) {
  document.getElementById('job-title').value = data.title || '';
  document.getElementById('job-role').value = data.role || '';
  document.getElementById('job-skills').value = data.skills || '';
  document.getElementById('job-requirements').value = data.requirements || '';
}

function getJobData() {
  return {
    title: document.getElementById('job-title').value.trim(),
    role: document.getElementById('job-role').value.trim(),
    skills: document.getElementById('job-skills').value.trim(),
    requirements: document.getElementById('job-requirements').value.trim(),
    extractedAt: new Date().toISOString()
  };
}

function clearForm() {
  document.getElementById('job-title').value = '';
  document.getElementById('job-role').value = '';
  document.getElementById('job-skills').value = '';
  document.getElementById('job-requirements').value = '';
  document.getElementById('job-preview-section').style.display = 'none';
  delete document.getElementById('job-preview-section').dataset.editingId;
  document.getElementById('post-status').classList.remove('success', 'error', 'info');
  document.getElementById('post-status').style.display = 'none';
}

function showStatus(elementId, message, type) {
  const element = document.getElementById(elementId);
  element.textContent = message;
  element.className = `status ${type}`;
  element.style.display = 'block';
  
  if (type === 'success') {
    setTimeout(() => {
      element.style.display = 'none';
    }, 3000);
  }
}

async function saveExtractedJobs() {
  await chrome.storage.local.set({ extractedJobs: extractedJobs });
}
