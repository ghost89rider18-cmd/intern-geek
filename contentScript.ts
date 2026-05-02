
/**
 * Intern Geek Content Script
 * Injected into LinkedIn/Indeed to scrape details and bridge to extension storage.
 */

const injectClipButton = () => {
  if (document.getElementById('intern-geek-clip-btn')) return;

  const btn = document.createElement('div');
  btn.id = 'intern-geek-clip-btn';
  btn.innerHTML = `
    <div style="
      position: fixed;
      right: 25px;
      bottom: 25px;
      z-index: 2147483647;
      background: linear-gradient(135deg, #6366f1 0%, #4338ca 100%);
      color: white;
      width: 60px;
      height: 60px;
      border-radius: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 15px 35px -5px rgba(67, 56, 202, 0.5);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      border: 2px solid rgba(255, 255, 255, 0.3);
    " onmouseover="this.style.transform='scale(1.1) translateY(-5px)'" onmouseout="this.style.transform='scale(1) translateY(0)'">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
    </div>
  `;

  btn.onclick = async () => {
    const jobData = extractJobDetails();
    if (jobData) {
      const clip = {
        ...jobData,
        clippedAt: Date.now(),
        id: 'clip_' + Math.random().toString(36).substr(2, 9)
      };

      // Real Chrome Extension Storage
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['ig_clipped_jobs'], (result) => {
          const existing = result.ig_clipped_jobs || [];
          chrome.storage.local.set({ ig_clipped_jobs: [...existing, clip] });
        });
      } else {
        // Fallback for preview mode
        const existing = JSON.parse(localStorage.getItem('ig_clipped_jobs') || '[]');
        localStorage.setItem('ig_clipped_jobs', JSON.stringify([...existing, clip]));
      }
      
      // Visual feedback
      const originalIcon = btn.innerHTML;
      btn.style.background = '#10b981';
      btn.style.boxShadow = '0 15px 35px -5px rgba(16, 185, 129, 0.5)';
      btn.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      
      setTimeout(() => {
        btn.style.background = 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)';
        btn.style.boxShadow = '0 15px 35px -5px rgba(67, 56, 202, 0.5)';
        btn.innerHTML = originalIcon;
      }, 2000);
    }
  };

  document.body.appendChild(btn);
};

const extractJobDetails = () => {
  let title = '', company = '', description = '';

  if (window.location.host.includes('linkedin.com')) {
    title = document.querySelector('.job-details-jobs-unified-top-card__job-title')?.textContent?.trim() || 
            document.querySelector('.jobs-unified-top-card__content--two-pane .t-24')?.textContent?.trim() || '';
    company = document.querySelector('.job-details-jobs-unified-top-card__company-name')?.textContent?.trim() || 
              document.querySelector('.jobs-unified-top-card__company-name')?.textContent?.trim() || '';
    description = document.querySelector('.jobs-description-content__text')?.textContent?.trim() || 
                  document.querySelector('#job-details')?.textContent?.trim() || '';
  } else if (window.location.host.includes('indeed.com')) {
    title = document.querySelector('.jobsearch-JobInfoHeader-title')?.textContent?.trim() || '';
    company = document.querySelector('[data-company-name="true"]')?.textContent?.trim() || '';
    description = document.querySelector('#jobDescriptionText')?.textContent?.trim() || '';
  }

  if (!title && !description) {
    alert("Please click on a specific job to view details before clipping!");
    return null;
  }

  return { title, company, description, url: window.location.href };
};

setInterval(injectClipButton, 2000);
