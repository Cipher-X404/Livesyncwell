/* ============================================
   LifeSyncWell Navbar - JavaScript (Modular)
   ============================================ */

function initNavbar() {
    // Elements
    const navbar = document.getElementById('navbar');
    const progressBar = document.getElementById('progressBar');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const subscribeBtn = document.getElementById('subscribeBtn');
    const navbarNav = document.querySelector('.navbar-nav');
    const navItems = document.querySelectorAll('.nav-item');

    // Create overlay element for mobile
    const overlay = document.createElement('div');
    overlay.className = 'mobile-nav-overlay';
    document.body.appendChild(overlay);

    // SCROLL HANDLER - Navbar State + Progress Bar
    function handleScroll() {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;

        // Toggle scrolled class
        if (scrollTop > 10) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        // Update progress bar
        if (docHeight > 0) {
            const scrollPercent = (scrollTop / docHeight) * 100;
            progressBar.style.width = `${scrollPercent}%`;
        }
    }

    // Throttle scroll events for performance
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                handleScroll();
                ticking = false;
            });
            ticking = true;
        }
    });

    // Initial call
    handleScroll();

    // MOBILE MENU TOGGLE
    function openMobileMenu() {
        mobileMenuBtn.classList.add('active');
        navbarNav.classList.add('active');
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeMobileMenu() {
        mobileMenuBtn.classList.remove('active');
        navbarNav.classList.remove('active');
        overlay.classList.remove('active');
        document.body.style.overflow = '';

        // Close all dropdowns      
        navItems.forEach(item => {
            item.classList.remove('dropdown-open');
        });
    }

    function toggleMobileMenu() {
        if (mobileMenuBtn.classList.contains('active')) {
            closeMobileMenu();
        } else {
            openMobileMenu();
        }
    }

    // Mobile menu button click
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', toggleMobileMenu);
    }

    // Close on overlay click
    overlay.addEventListener('click', closeMobileMenu);

    // DROPDOWN TOGGLE (Click on arrow button)
    const dropdownToggles = document.querySelectorAll('.dropdown-toggle');

    dropdownToggles.forEach(toggle => {
        toggle.addEventListener('click', (e) => {
            // Only apply click toggle on mobile/tablet
            if (window.innerWidth <= 991) {
                e.preventDefault();
                e.stopPropagation();

                const navItem = toggle.closest('.nav-item');

                // Close other dropdowns
                navItems.forEach(otherItem => {
                    if (otherItem !== navItem) {
                        otherItem.classList.remove('dropdown-open');
                    }
                });

                // Toggle current dropdown
                navItem.classList.toggle('dropdown-open');
            }
        });
    });

    // Close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.nav-item')) {
            navItems.forEach(item => {
                item.classList.remove('dropdown-open');
            });
        }
    });

    // Close dropdowns when clicking on a dropdown link
    const dropdownLinks = document.querySelectorAll('.logic-board__link');
    dropdownLinks.forEach(link => {
        link.addEventListener('click', () => {
            navItems.forEach(item => {
                item.classList.remove('dropdown-open');
            });
        });
    });

    // RESIZE HANDLER
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            // Close mobile menu if resizing to desktop
            if (window.innerWidth > 991) {
                closeMobileMenu();
            }
        }, 100);
    });

    // SUBSCRIBE BUTTON (Mobile Click)
    if (subscribeBtn) {
        subscribeBtn.addEventListener('click', () => {
            // In mobile/tablet, click toggles the "Thanks" state
            subscribeBtn.classList.toggle('active');
        });
    }

    // Expose for Escape key logic
    return {
        closeMobileMenu,
        navbarNav
    };
}

function initSearch() {
    const searchBtn = document.getElementById('searchBtn');
    const searchModal = document.getElementById('searchModal');
    const searchInput = document.getElementById('searchInput');
    const searchClose = document.getElementById('searchClose');

    function openSearch() {
        searchModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        setTimeout(() => {
            searchInput.focus();
        }, 100);
    }

    function closeSearch() {
        searchModal.classList.remove('active');
        document.body.style.overflow = '';
        searchInput.value = '';
    }

    // Safe text encoder for DOM rendering (prevents XSS)
    function encodeText(str) {
        const div = document.createElement('div');
        div.innerText = String(str);
        return div.innerHTML;
    }

    // Safe URL builder for search queries (prevents open redirect)
    function buildSearchURL(q) {
        const base = '/search';
        return `${base}?q=${encodeURIComponent(q)}`;
    }

    // Open search
    searchBtn.addEventListener('click', openSearch);

    // Close search
    searchClose.addEventListener('click', closeSearch);

    // Close on backdrop click
    searchModal.addEventListener('click', (e) => {
        if (e.target === searchModal) {
            closeSearch();
        }
    });

    // Intercept Enter key to prevent accidental form submission
    if (searchInput) {
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const raw = searchInput.value || '';
                const q = raw.trim().slice(0, 200);

                if (q.length > 0) {
                    // Uncomment next lines to enable actual search navigation
                    // const url = buildSearchURL(q);
                    // window.location.assign(url);

                    // For now, just log (safe no-op)
                    console.log('Search query:', encodeText(q));
                }
            }
        });
    }

    // Freeze searchInput reference to prevent DOM clobbering attacks
    Object.freeze(searchInput);

    // Expose for Escape key logic
    return {
        closeSearch,
        searchModal
    };
}

function initVideoModal() {
    const videoManifestoBtn = document.querySelector('.video-manifesto__play');
    const videoManifestoModal = document.getElementById('videoManifestoModal');
    const videoManifestoIframe = document.getElementById('videoManifestoIframe');
    const videoManifestoClose = document.querySelector('.video-manifesto-modal__close');
    const MANIFESTO_VIDEO_BASE = 'https://www.youtube.com/embed/zs1a8tFsvdc?si=CJM3OuTDxP2ce38K';

    function openVideoManifesto() {
        if (!videoManifestoModal || !videoManifestoIframe) return;
        const joinChar = MANIFESTO_VIDEO_BASE.includes('?') ? '&' : '?';
        const src = `${MANIFESTO_VIDEO_BASE}${joinChar}autoplay=1&rel=0&playsinline=1&modestbranding=1`;
        videoManifestoIframe.src = src;
        videoManifestoModal.classList.add('active');
        videoManifestoModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeVideoManifesto() {
        if (!videoManifestoModal || !videoManifestoIframe) return;
        videoManifestoModal.classList.remove('active');
        videoManifestoModal.setAttribute('aria-hidden', 'true');
        // Reset src to fully stop playback/audio
        videoManifestoIframe.src = '';
        document.body.style.overflow = '';
    }

    if (videoManifestoBtn) {
        videoManifestoBtn.addEventListener('click', openVideoManifesto);
    }

    if (videoManifestoClose) {
        videoManifestoClose.addEventListener('click', closeVideoManifesto);
    }

    if (videoManifestoModal) {
        videoManifestoModal.addEventListener('click', (e) => {
            if (e.target === videoManifestoModal) {
                closeVideoManifesto();
            }
        });
    }

    // Expose for Escape key logic
    return {
        closeVideoManifesto,
        videoManifestoModal
    };
}

function initHeroCarousel() {
    // Make all variables private to this closure
    const textData = [
        {
            category: "Ancestral Nutrition",
            headline: "The Surprising Benefits of Garlic and Honey"
        },
        {
            category: "Flow State",
            headline: "Rates of Autism Diagnostics in Children"
        },
        {
            category: "Metabolic Flex",
            headline: "What is Type 5 Diabetes? A New Study."
        }
    ];

    const images = document.querySelectorAll('.slide-image');
    const cCat = document.getElementById('c-cat');
    const cTitle = document.getElementById('c-title');
    const cProgress = document.getElementById('c-progress');

    let activeIndex = 0;
    let slideTimer;

    function initDots() {
        if (cProgress) {
            cProgress.innerHTML = '';
            images.forEach((_, i) => {
                const dot = document.createElement('div');
                dot.className = 'progress-dot';
                dot.onclick = () => window.manualSwitch(i);
                cProgress.appendChild(dot);
            });
        }
    }

    function updateCarousel(idx) {
        if (!images.length) return;

        const dots = document.querySelectorAll('.progress-dot');
        const nextIdx = (idx + 1) % images.length;

        // Image Classes
        images.forEach((img, i) => {
            img.className = 'slide-image hidden';
            if (i === idx) {
                img.className = 'slide-image active';
            }
            else if (i === nextIdx) {
                img.className = 'slide-image next';
            }
        });

        // Dot Active State
        dots.forEach((dot, i) => dot.classList.toggle('active', i === idx));

        // Text Animation
        if (cCat && cTitle) {
            cCat.classList.remove('text-active');
            cTitle.classList.remove('text-active');

            setTimeout(() => {
                if (textData[idx]) {
                    cCat.innerText = textData[idx].category;
                    cTitle.innerText = textData[idx].headline;
                    cCat.classList.add('text-active');
                    cTitle.classList.add('text-active');
                }
            }, 300);
        }
    }

    function startLoop() {
        if (slideTimer) clearInterval(slideTimer);
        slideTimer = setInterval(() => {
            activeIndex = (activeIndex + 1) % images.length;
            updateCarousel(activeIndex);
        }, 5000);
    }

    // Expose manualSwitch so HTML onClick can use it
    window.manualSwitch = function (i) {
        clearInterval(slideTimer);
        activeIndex = i;
        updateCarousel(activeIndex);
        startLoop();
    };

    // START
    if (images.length > 0) {
        initDots();
        updateCarousel(0);
        startLoop();
    }
}

function initLogicBoardInsights() {
    // LOGIC BOARD - Insight Panel Updates
    const insightData = {
        home1: {
            icon: 'ri-layout-4-line',
            title: 'Classic Layout',
            text: 'Clean, minimal design focused on content hierarchy.'
        },
        home2: {
            icon: 'ri-layout-5-line',
            title: 'Dynamic Layout',
            text: 'Bold, modern design with interactive elements.'
        }
    };

    // Update insight panel on link hover (for HOME dropdown)
    const homeLinks = document.querySelectorAll('[data-insight="home1"], [data-insight="home2"]');
    const homeInsight = document.getElementById('insight-home');

    homeLinks.forEach(link => {
        link.addEventListener('mouseenter', () => {
            const insightKey = link.dataset.insight;
            const data = insightData[insightKey];

            if (data && homeInsight) {
                homeInsight.innerHTML = `
                    <i class="${data.icon} insight-icon"></i>
                    <span class="insight-title">${data.title}</span>
                    <p class="insight-text">${data.text}</p>
                `;
            }
        });
    });

    // Reset HOME insight on mouse leave
    const homeNavItem = document.querySelector('.nav-item:first-child');
    if (homeNavItem) {
        homeNavItem.addEventListener('mouseleave', () => {
            if (homeInsight) {
                homeInsight.innerHTML = `
                    <i class="ri-home-smile-2-line insight-icon"></i>
                    <span class="insight-title">Welcome Home</span>
                    <p class="insight-text">Your wellness journey starts here.</p>
                `;
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Init modules
    const navbar = initNavbar();
    const search = initSearch();
    const videoModal = initVideoModal();
    initHeroCarousel();
    initLogicBoardInsights();

    // ESCAPE KEY HANDLER (cross-module)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (search && search.searchModal && search.searchModal.classList.contains('active')) {
                search.closeSearch();
            }
            if (navbar && navbar.navbarNav && navbar.navbarNav.classList.contains('active')) {
                navbar.closeMobileMenu();
            }
            if (videoModal && videoModal.videoManifestoModal && videoModal.videoManifestoModal.classList.contains('active')) {
                videoModal.closeVideoManifesto();
            }
        }
    });

    // ============================================
    // FEATURED WATCHLIST
    // ============================================
    function initVideoWatchlist() {
        const cards = document.querySelectorAll('.video-card');
        if (!cards.length) return;

        // Preload YouTube iframe API
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

        // Store players by video ID
        const players = {};

        cards.forEach(card => {
            const id = card.dataset.videoId;
            const thumb = card.querySelector('.video-thumb');
            const wrapper = card.querySelector('.thumb-wrapper');
            const playButton = card.querySelector('.play-glass');
            
            if (id && thumb) {
                // Use higher quality thumbnail for better preview
                thumb.src = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
                thumb.alt = `${card.querySelector('.video-title')?.textContent || 'Video'} thumbnail`;
                
                // Preload the video thumbnail on hover
                card.addEventListener('mouseenter', () => {
                    const img = new Image();
                    img.src = `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
                }, { once: true });
            }

            card.addEventListener('click', (e) => {
                e.preventDefault();
                if (!id || !wrapper) return;
                
                const existingIframe = wrapper.querySelector('iframe');
                if (existingIframe) {
                    // If already playing, do nothing
                    if (players[id] && players[id].getPlayerState() === 1) return;
                    // If paused, play it
                    if (players[id] && players[id].getPlayerState() === 2) {
                        players[id].playVideo();
                        return;
                    }
                }

                // Show loading state
                const loader = document.createElement('div');
                loader.className = 'video-loading';
                loader.innerHTML = `
                    <div class="loader">
                        <div class="loader-spinner"></div>
                    </div>
                `;
                wrapper.innerHTML = '';
                wrapper.appendChild(loader);
                
                // Create iframe with YouTube Player API
                const playerDiv = document.createElement('div');
                playerDiv.id = `ytplayer-${id}`;
                wrapper.innerHTML = '';
                wrapper.appendChild(playerDiv);

                // Initialize YouTube Player
                players[id] = new YT.Player(playerDiv, {
                    height: '100%',
                    width: '100%',
                    videoId: id,
                    playerVars: {
                        'autoplay': 1,
                        'controls': 1,
                        'rel': 0,
                        'modestbranding': 1,
                        'playsinline': 1,
                        'origin': window.location.origin
                    },
                    events: {
                        'onReady': () => {
                            // Video is ready, remove loading state
                            const loader = wrapper.querySelector('.video-loading');
                            if (loader) loader.remove();
                        },
                        'onStateChange': (event) => {
                            // Handle video state changes if needed
                        }
                    }
                });
            }, { passive: true });
        });
    }

    initVideoWatchlist();

    const articleLinks = document.querySelectorAll('.article-card__link');
    articleLinks.forEach(link => {
        if (!link.getAttribute('aria-label')) {
            link.setAttribute('aria-label', 'Read this article');
        }
        const icon = link.querySelector('i');
        if (icon) {
            icon.setAttribute('aria-hidden', 'true');
        }
    });
});
