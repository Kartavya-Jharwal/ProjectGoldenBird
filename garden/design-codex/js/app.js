// ===== APPLICATION STATE =====
const STORAGE_LAST = 'goldenbird:garden:codex-last-section';
const TOC_MOBILE = window.matchMedia('(max-width: 999px)');

let contentLoaded = false;
let saveSectionTimer = 0;
let tocFilter = 'all';
let tocSearchQuery = '';

// ===== DOM ELEMENTS =====
const elements = {
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),
    menuToggle: document.getElementById('menuToggle'),
    closeSidebar: document.getElementById('closeSidebar'),
    navList: document.getElementById('navList'),
    content: document.getElementById('content'),
    progressBar: document.getElementById('progressBar'),
    backToTop: document.getElementById('backToTop'),
    loading: document.getElementById('loading'),
    resumeRow: document.getElementById('resumeRow'),
    resumeReading: document.getElementById('resumeReading')
};

function isMobileToc() {
    return TOC_MOBILE.matches;
}

function escapeNavText(text) {
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
}

// ===== LOAD HTML CONTENT FROM PANDOC =====
async function loadContent() {
    try {
        const response = await fetch('content.html');
        if (!response.ok) {
            throw new Error('Failed to load content');
        }
        const html = await response.text();
        
        // Parse the HTML to extract body content
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        // Extract the main content (everything in body)
        const bodyContent = doc.body.innerHTML;
        
        // Insert content
        elements.content.innerHTML = bodyContent;
        // Pandoc’s built-in ToC is redundant with the app chrome
        const pandocToc = elements.content.querySelector('#TOC, nav#TOC, [role="doc-toc"]');
        if (pandocToc) {
            pandocToc.remove();
        }

        return true;
    } catch (error) {
        console.error('Error loading content:', error);
        elements.content.innerHTML = `
            <div class="section course-error" role="alert">
                <h2 class="section-title">Error loading content</h2>
                <p>Unable to load the codex. Ensure <code>content.html</code> is present next to this page.</p>
                <p class="course-error-detail">Error: ${error.message}</p>
            </div>
        `;
        return false;
    }
}

// ===== GENERATE NAVIGATION FROM CONTENT =====
function generateNavigation() {
    const headers = elements.content.querySelectorAll('h1, h2, h3');
    const navItems = [];

    headers.forEach((header, index) => {
        const level = parseInt(header.tagName.substring(1), 10);
        const text = header.textContent;
        const phaseSection = header.closest('section.section--phase');
        let id = header.id;
        if (!id && phaseSection && level === 1 && /PHASE/i.test(text)) {
            id = phaseSection.id;
        }
        if (!id) {
            header.id = `section-${index}`;
            id = header.id;
        }
        navItems.push({ level, text, id });
    });
    
    // Build navigation HTML
    const navHtml = buildNavigationTree(navItems);
    elements.navList.innerHTML = navHtml;
    
    // Add click handlers
    elements.navList.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            scrollToSection(targetId);
            if (isMobileToc()) {
                closeSidebar();
            }
        });
    });

}

function buildNavigationTree(items) {
    let html = '';

    items.forEach((item, index) => {
        const { level, text, id } = item;
        if (index === 0 && level === 1) {
            return;
        }

        if (level <= 2) {
            const safe = escapeNavText(text);
            const kind = level === 1 ? 'Part' : 'Section';
            const liClass = `nav-item--h${level}`;
            const phaseClass = /phase/i.test(text) ? ' nav-item--phase' : '';
            html += `<li class="${liClass}${phaseClass}" data-level="${level}"><a href="#${id}" data-section="${id}"><span class="nav-title">${safe}</span><span class="nav-kind">${kind}</span></a></li>`;
        }
    });

    return html;
}

// ===== ENHANCE CONTENT STYLING =====
function enhanceContentStyling() {
    const h1Elements = Array.from(elements.content.querySelectorAll('h1')).filter((h) =>
        h.textContent.includes('PHASE')
    );

    h1Elements.forEach((h1) => {
        if (h1.textContent.includes('PHASE')) {
            const phaseId =
                h1.id || `phase-${h1.textContent.replace(/\s+/g, '-').toLowerCase().replace(/[^a-z0-9-]/gi, '')}`;
            if (!h1.id) {
                h1.id = phaseId;
            }
            let currentElement = h1.nextElementSibling;
            const sectionContent = [h1];
            while (currentElement && currentElement.tagName !== 'H1') {
                sectionContent.push(currentElement);
                currentElement = currentElement.nextElementSibling;
            }
            const section = document.createElement('section');
            section.className = 'section section--phase';
            section.id = phaseId;
            section.setAttribute('data-phase', phaseId);
            section.setAttribute('aria-label', h1.textContent.trim());
            sectionContent.forEach((el) => {
                section.appendChild(el.cloneNode(true));
                el.remove();
            });
            const innerH1 = section.querySelector('h1');
            if (innerH1) {
                innerH1.removeAttribute('id');
            }
            if (currentElement) {
                currentElement.parentNode.insertBefore(section, currentElement);
            } else {
                elements.content.appendChild(section);
            }
        }
    });
    
    elements.content.querySelectorAll('h2').forEach((h2) => {
        if (!h2.closest('.section')) {
            h2.classList.add('section-title');
        }
    });

    wrapCodexPreface();
    
    // Enhance Artist's Lens blocks
    const paragraphs = elements.content.querySelectorAll('p');
    paragraphs.forEach(p => {
        if (p.innerHTML.includes("Artist's / Maker's Lens:") || 
            p.innerHTML.includes("Artist's / Maker's Lens")) {
            p.classList.add('lens-block');
            // Add label
            const label = document.createElement('div');
            label.className = 'lens-label';
            label.textContent = "Artist's / Maker's Lens";
            p.innerHTML = p.innerHTML.replace(/\*?Artist's \/ Maker's Lens:?\*?/g, '');
            p.insertBefore(label, p.firstChild);
        }
    });
    
    // Enhance emphasis blocks
    elements.content.querySelectorAll('em').forEach(em => {
        const parent = em.parentElement;
        if (parent.tagName === 'P' && parent.textContent.trim() === em.textContent.trim()) {
            parent.classList.add('emphasis-block');
        }
    });
}

function wrapCodexPreface() {
    const phase0 = elements.content.querySelector('section#phase-0-contact');
    if (!phase0 || !phase0.parentNode) {
        return;
    }
    const parent = phase0.parentNode;
    if (parent.querySelector('.codex-preface')) {
        return;
    }
    const preface = document.createElement('div');
    preface.className = 'codex-preface';
    preface.setAttribute('role', 'region');
    preface.setAttribute('aria-label', 'Preface: title, how to use this codex, and first ritual');
    let node = parent.firstChild;
    while (node && node !== phase0) {
        const next = node.nextSibling;
        preface.appendChild(node);
        node = next;
    }
    parent.insertBefore(preface, phase0);
}

const PHASE_BLURBS = {
    'phase-0-contact': 'Hand, mark, contact — the body before the system.',
    'phase-1-perception': 'Learning to see: attention, pattern, and honest looking.',
    'phase-2-language': 'Names, frames, and the agreements we code into form.',
    'phase-3-lineage': 'Histories, debts, and who gets credit for what we inherit.',
    'phase-4-critique': 'Uncomfortable reading: what design tries not to say.',
    'phase-5-systems': 'Wholes, webs, and consequences beyond the artefact.',
    'phase-6-depth': 'Going under the surface: craft, time, and rigour.',
    'phase-7-the-threshold': 'At the edge of the map: what comes next in your practice.',
    'phase-8-sovereignty': 'Your terms: integrity, work, and a practice you can live in.'
};

const READ_WPM = 200;

function countWords(node) {
    if (!node || !node.innerText) {
        return 0;
    }
    return node.innerText
        .split(/\s+/)
        .map((s) => s.trim())
        .filter(Boolean).length;
}

function formatReadMinutes(n) {
    if (n < 1) {
        return '< 1 min';
    }
    if (n < 60) {
        return `${n} min`;
    }
    const h = Math.floor(n / 60);
    const m = n % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
}

function buildJourneyMap() {
    const mount = document.getElementById('journeyMount');
    if (!mount) {
        return;
    }
    const sections = Array.from(elements.content.querySelectorAll('section.section--phase'));
    if (!sections.length) {
        mount.setAttribute('hidden', '');
        return;
    }
    let totalMin = 0;
    const items = sections.map((sec, i) => {
        const w = countWords(sec);
        const m = Math.max(1, Math.round(w / READ_WPM));
        totalMin += m;
        const id = sec.id;
        const label = sec.getAttribute('aria-label') || sec.querySelector('h1')?.textContent?.trim() || `Phase ${i}`;
        const short = label.replace(/^PHASE\s+\d+:\s*/i, '').trim();
        const blurb = PHASE_BLURBS[id] || `Stage ${i + 1} of the codex.`;
        return { id, index: i, label, short, m, blurb };
    });
    const totalStr = formatReadMinutes(totalMin);
    const listHtml = items
        .map(
            (it) => `
    <li class="journey-step" data-journey-target="${it.id}">
      <a class="journey-step-link" href="#${it.id}" data-section="${it.id}">
        <span class="journey-step-idx" aria-hidden="true">${it.index + 1}</span>
        <span class="journey-step-body">
          <span class="journey-step-name">${escapeNavText(it.short)}</span>
          <span class="journey-step-blurb">${escapeNavText(it.blurb)}</span>
          <span class="journey-step-time">${it.m} min read</span>
        </span>
      </a>
    </li>`
        )
        .join('');
    mount.innerHTML = `
  <section class="conquest-journey" id="conquest-journey" aria-labelledby="conquest-journey-title">
    <h2 class="journey-title" id="conquest-journey-title">A lifelong conquest in nine stages</h2>
    <p class="journey-lede">Design as a subject takes years, not sprints. These phases are a path you can walk in order the first time, then revisit for the rest of your life. Each block is one sitting’s worth, not a finish line.</p>
    <p class="journey-meta"><strong>~${totalStr}</strong> total at a slow study pace (~${READ_WPM} wpm). Skim, deep read, or return — the map stays.</p>
    <ol class="journey-grid" role="list">
      ${listHtml}
    </ol>
    <p class="journey-hint" id="journeyContext" aria-live="polite"></p>
  </section>`;
    mount.removeAttribute('hidden');
    mount.querySelectorAll('.journey-step-link').forEach((a) => {
        a.addEventListener('click', (e) => {
            e.preventDefault();
            const id = a.getAttribute('data-section') || a.getAttribute('href')?.replace('#', '');
            if (id) {
                scrollToSection(id);
            }
        });
    });
    const ctx = document.getElementById('journeyContext');
    if (ctx) {
        ctx.setAttribute('aria-live', 'polite');
    }
    window._conquestJourney = { items, totalMin, sections };
}

function updateJourneyActive(phaseId) {
    if (!window._conquestJourney) {
        return;
    }
    const mount = document.getElementById('journeyMount');
    if (!mount) {
        return;
    }
    mount.querySelectorAll('.journey-step').forEach((li) => {
        const t = li.getAttribute('data-journey-target');
        li.classList.toggle('journey-step--active', Boolean(phaseId) && t === phaseId);
    });
    const ctx = document.getElementById('journeyContext');
    if (!ctx) {
        return;
    }
    if (!phaseId) {
        ctx.textContent = '';
        return;
    }
    const it = window._conquestJourney.items.find((x) => x.id === phaseId);
    ctx.textContent = it
        ? `You are in ${it.label} (stage ${it.index + 1} of 9) · about ${it.m} min in this part`
        : '';
}

function getCurrentVisiblePhaseId() {
    const sections = elements.content.querySelectorAll('section.section--phase');
    const vh = window.innerHeight;
    let best = null;
    let maxVis = 0;
    sections.forEach((sec) => {
        const r = sec.getBoundingClientRect();
        const vis = Math.min(r.bottom, vh) - Math.max(r.top, 0);
        if (vis > maxVis && vis > vh * 0.12) {
            maxVis = vis;
            best = sec.id;
        }
    });
    return best;
}

// ===== NAVIGATION FUNCTIONS =====
function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId);
    if (element) {
        const topBar = 8;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - topBar;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const y = Math.max(0, Math.min(offsetPosition, maxScroll));
        try {
            history.replaceState(null, '', `#${sectionId}`);
        } catch { /* file:// or restricted */ }
        window.scrollTo({
            top: y,
            behavior: 'smooth'
        });
        updateActiveNav(sectionId);
    }
}

function updateActiveNav(sectionId) {
    elements.navList.querySelectorAll('a').forEach(link => {
        link.classList.remove('active');
        if (link.dataset.section === sectionId) {
            link.classList.add('active');
        }
    });
}

function setSidebarBackdropOpen(open) {
    if (!elements.sidebarBackdrop) return;
    if (open) {
        elements.sidebarBackdrop.hidden = false;
        elements.sidebarBackdrop.classList.add('is-open');
    } else {
        elements.sidebarBackdrop.classList.remove('is-open');
        elements.sidebarBackdrop.hidden = true;
    }
}

function closeSidebar() {
    if (!isMobileToc()) {
        return;
    }
    elements.sidebar.classList.remove('active');
    setSidebarBackdropOpen(false);
}

function openSidebar() {
    if (!isMobileToc()) {
        return;
    }
    elements.sidebar.classList.add('active');
    setSidebarBackdropOpen(true);
}

// ===== SCROLL HANDLERS =====
function updateProgressBar() {
    const windowHeight = window.innerHeight;
    const documentHeight = document.documentElement.scrollHeight - windowHeight;
    if (documentHeight <= 0) {
        elements.progressBar.style.width = '0%';
        return;
    }
    const scrolled = window.scrollY;
    const progress = (scrolled / documentHeight) * 100;
    elements.progressBar.style.width = `${Math.min(Math.max(0, progress), 100)}%`;
}

function toggleBackToTop() {
    if (window.scrollY > 300) {
        elements.backToTop.classList.add('visible');
    } else {
        elements.backToTop.classList.remove('visible');
    }
}

function handleScroll() {
    updateProgressBar();
    toggleBackToTop();

    const sections = elements.content.querySelectorAll('h1[id], h2[id], h3[id]');
    let currentActive = null;
    const mid = 120;
    sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        if (rect.top <= mid && rect.bottom >= 0) {
            currentActive = section.id;
        }
    });

    if (!currentActive) {
        const phaseSec = elements.content.querySelectorAll('section.section--phase');
        phaseSec.forEach((sec) => {
            const rect = sec.getBoundingClientRect();
            if (rect.top <= mid + 40 && rect.bottom > 80) {
                currentActive = sec.id;
            }
        });
    }

    const phaseInView = getCurrentVisiblePhaseId();
    updateJourneyActive(phaseInView);

    if (currentActive) {
        updateActiveNav(currentActive);
        if (saveSectionTimer) {
            window.clearTimeout(saveSectionTimer);
        }
        saveSectionTimer = window.setTimeout(() => {
            try {
                localStorage.setItem(STORAGE_LAST, currentActive);
            } catch { /* private mode / quota */ }
        }, 500);
    }
}

// ===== EVENT LISTENERS =====
function initSkipLink() {
    const skip = document.querySelector('.skip-link');
    const main = document.getElementById('content');
    if (!skip || !main) {
        return;
    }
    skip.addEventListener('click', () => {
        window.requestAnimationFrame(() => {
            try {
                main.focus({ preventScroll: true });
            } catch {
                main.focus();
            }
        });
    });
}

function initEventListeners() {
    initSkipLink();
    if (elements.menuToggle) {
        elements.menuToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            if (isMobileToc()) {
                if (elements.sidebar.classList.contains('active')) {
                    closeSidebar();
                } else {
                    openSidebar();
                }
            }
        });
    }
    if (elements.closeSidebar) {
        elements.closeSidebar.addEventListener('click', closeSidebar);
    }
    if (elements.sidebarBackdrop) {
        elements.sidebarBackdrop.addEventListener('click', closeSidebar);
    }

    document.addEventListener('click', (e) => {
        if (!isMobileToc() || !elements.sidebar.classList.contains('active')) {
            return;
        }
        if (
            !elements.sidebar.contains(e.target) &&
            e.target !== elements.menuToggle &&
            !elements.menuToggle?.contains(e.target)
        ) {
            closeSidebar();
        }
    });

    if (elements.resumeReading && elements.resumeRow) {
        elements.resumeReading.addEventListener('click', () => {
            const id = localStorage.getItem(STORAGE_LAST);
            if (id) {
                scrollToSection(id);
            }
            elements.resumeRow.setAttribute('hidden', '');
        });
    }

    TOC_MOBILE.addEventListener('change', () => {
        if (!isMobileToc()) {
            elements.sidebar.classList.remove('active');
            setSidebarBackdropOpen(false);
        }
    });

    // Back to top
    elements.backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Scroll handler with throttling
    let scrollTimeout;
    window.addEventListener('scroll', () => {
        if (scrollTimeout) {
            window.cancelAnimationFrame(scrollTimeout);
        }
        scrollTimeout = window.requestAnimationFrame(() => {
            handleScroll();
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isMobileToc() && elements.sidebar.classList.contains('active')) {
            e.preventDefault();
            closeSidebar();
        }
        if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const t = e.target;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) {
                return;
            }
            if (isMobileToc()) {
                e.preventDefault();
                if (elements.sidebar.classList.contains('active')) {
                    closeSidebar();
                } else {
                    openSidebar();
                }
            }
        }
    });

    elements.content.addEventListener('click', (e) => {
        const a = e.target.closest('a');
        if (a && a.getAttribute('href')?.startsWith('#')) {
            e.preventDefault();
            const targetId = a.getAttribute('href').substring(1);
            scrollToSection(targetId);
        }
    });
}

function updateTocListVisibility() {
    const q = (tocSearchQuery || '').toLowerCase().trim();
    elements.navList.querySelectorAll('li').forEach((li) => {
        const level = li.dataset.level || '';
        const levelOk = tocFilter === 'all' || level === String(tocFilter);
        const sub = li.querySelector('.nav-title');
        const link = li.querySelector('a');
        const text = (sub && sub.textContent) || (link && link.textContent) || '';
        const textOk = !q || text.toLowerCase().includes(q);
        li.style.display = levelOk && textOk ? '' : 'none';
    });
}

// ===== SEARCH + REFERENCE TOOLBAR (see course/Library.html) =====
function initSearch() {
    const searchBox = document.createElement('div');
    searchBox.className = 'search-box';
    searchBox.innerHTML = `
        <label class="visually-hidden" for="searchInput">Filter sections in the table of contents</label>
        <input type="search" id="searchInput" name="search" placeholder="Filter the list&hellip;" autocomplete="off" />
    `;
    const navList = document.getElementById('navList');
    if (navList) {
        elements.sidebar.querySelector('.sidebar-content').insertBefore(searchBox, navList);
    }

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            tocSearchQuery = e.target.value;
            updateTocListVisibility();
        });
    }
}

function initDocToolbarFilter() {
    const group = document.getElementById('docFilterGroup');
    if (group) {
        const opts = group.querySelectorAll('.filter-opt[data-filter]');
        opts.forEach((btn) => {
            btn.addEventListener('click', () => {
                const f = btn.dataset.filter || 'all';
                tocFilter = f;
                updateTocListVisibility();
                opts.forEach((b) => {
                    b.classList.toggle('active', b === btn);
                    b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
                });
            });
        });
    }
    const jumpToMap = document.getElementById('jumpToMap');
    if (jumpToMap) {
        jumpToMap.addEventListener('click', () => {
            const mapEl = document.getElementById('conquest-journey');
            if (mapEl) {
                const id = mapEl.id;
                scrollToSection(id);
            }
        });
    }
}

function initResumeAndHash() {
    const raw = (location.hash || '').replace(/^#/, '');
    if (raw) {
        const el = document.getElementById(raw);
        if (el) {
            const y = el.getBoundingClientRect().top + window.scrollY - 8;
            window.scrollTo(0, Math.max(0, y));
            updateActiveNav(raw);
            if (elements.resumeRow) {
                elements.resumeRow.setAttribute('hidden', '');
            }
            return;
        }
    }
    let stored = null;
    try {
        stored = localStorage.getItem(STORAGE_LAST);
    } catch {
        /* */
    }
    if (stored && document.getElementById(stored) && elements.resumeRow) {
        elements.resumeRow.removeAttribute('hidden');
    }
}

// ===== INITIALIZATION =====
async function init() {
    try {
        const success = await loadContent();

        if (success) {
            enhanceContentStyling();
            generateNavigation();
            buildJourneyMap();
            initSearch();
            initDocToolbarFilter();
            tocFilter = 'all';
            tocSearchQuery = document.getElementById('searchInput')?.value || '';
            updateTocListVisibility();
            initEventListeners();
            requestAnimationFrame(() => {
                handleScroll();
                initResumeAndHash();
            });
        }

        setTimeout(() => {
            if (elements.loading) {
                elements.loading.setAttribute('aria-busy', 'false');
                elements.loading.classList.add('hidden');
            }
        }, 400);
        
        contentLoaded = true;
    } catch (error) {
        console.error('Initialization error:', error);
        elements.loading.classList.add('course-load-error');
        elements.loading.innerHTML = `
            <div class="spinner"></div>
            <p>Error loading content. Please refresh the page.</p>
            <p class="course-error-detail">${error.message}</p>
        `;
    }
}

// ===== START APPLICATION =====
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// ===== UTILITY: Print functionality =====
window.printContent = function() {
    window.print();
};

