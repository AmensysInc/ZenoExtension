// This script is injected into the page context to handle sidebar interactions

// Listen for messages from content script and handle sidebar actions
window.addEventListener('message', async (event) => {
  // Only accept messages from our extension
  if (event.source !== window || !event.data || event.data.type !== 'JOB_EXTRACTOR_FROM_CONTENT') {
    return;
  }

  const { action, data } = event.data;

  if (action === 'initSidebar') {
    setupSidebarListeners();
  } else if (action === 'updateJobs') {
    updateJobsDisplay(data);
  }
});

function setupSidebarListeners() {
  // Close button
  const closeBtn = document.getElementById('job-extractor-close');
  if (closeBtn) {
    closeBtn.onclick = () => {
      const sidebar = document.getElementById('job-extractor-sidebar');
      if (sidebar) {
        sidebar.style.display = 'none';
        document.body.style.marginRight = '0';
      }
    };
  }

  // Extract button
  const extractBtn = document.getElementById('extract-btn');
  if (extractBtn) {
    extractBtn.onclick = async () => {
      const statusEl = document.getElementById('extraction-status');
      if (statusEl) {
        statusEl.className = 'status info';
        statusEl.textContent = 'Extracting selected job...';
        statusEl.style.display = 'block';
      }

      // Send message to content script
      window.postMessage({
        type: 'JOB_EXTRACTOR_TO_CONTENT',
        action: 'extractJob'
      }, '*');
    };
  }

  // Reload button
  const reloadBtn = document.getElementById('reload-btn');
  if (reloadBtn) {
    reloadBtn.onclick = () => {
      window.location.reload();
    };
  }

  // Save URL button
  const saveUrlBtn = document.getElementById('save-url');
  if (saveUrlBtn) {
    saveUrlBtn.onclick = () => {
      const url = document.getElementById('job-site-url')?.value;
      if (url) {
        window.postMessage({
          type: 'JOB_EXTRACTOR_TO_CONTENT',
          action: 'saveUrl',
          url: url
        }, '*');
      }
    };
  }

  // Reload URL button
  const reloadUrlBtn = document.getElementById('reload-url');
  if (reloadUrlBtn) {
    reloadUrlBtn.onclick = () => {
      window.postMessage({
        type: 'JOB_EXTRACTOR_TO_CONTENT',
        action: 'reloadUrl'
      }, '*');
    };
  }
}

function updateJobsDisplay(jobs) {
  const countEl = document.getElementById('job-count');
  const listEl = document.getElementById('extracted-jobs-list');
  const bulkActions = document.getElementById('bulk-actions');

  if (countEl) countEl.textContent = jobs.length || 0;
  if (bulkActions) bulkActions.style.display = jobs.length > 0 ? 'flex' : 'none';

  if (listEl) {
    listEl.innerHTML = jobs.map((job, idx) => `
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

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

