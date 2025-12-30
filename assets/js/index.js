document.addEventListener('DOMContentLoaded', () => {
    // State management
    let stateCurrentSection = 'today-in-space';
    let stateApodDate = new Date().toISOString().split('T')[0];
    let statePlanetsData = {};
    let stateLaunches = [];

    // DOM Elements
    const elNavLinks = document.querySelectorAll('.nav-link');
    const elSections = document.querySelectorAll('.app-section');
    const elSidebar = document.getElementById('sidebar');
    const elSidebarToggle = document.getElementById('sidebar-toggle');

    // APOD Elements
    const elApodImage = document.getElementById('apod-image');
    const elApodTitle = document.getElementById('apod-title');
    const elApodExplanation = document.getElementById('apod-explanation');
    const elApodDateDetail = document.getElementById('apod-date-detail');
    const elApodDateInfo = document.getElementById('apod-date-info');
    const elApodCopyright = document.getElementById('apod-copyright');
    const elApodMediaType = document.getElementById('apod-media-type');
    const elApodLoading = document.getElementById('apod-loading');
    const elApodDateInput = document.getElementById('apod-date-input');
    const elLoadDateBtn = document.getElementById('load-date-btn');
    const elTodayApodBtn = document.getElementById('today-apod-btn');

    // Launches Elements
    const elLaunchesGrid = document.getElementById('launches-grid');
    const elFeaturedLaunch = document.getElementById('featured-launch');
    const elLaunchesCount = document.getElementById('launches-count');
    const elLaunchesCountMobile = document.getElementById('launches-count-mobile');

    // Planets Elements
    const elPlanetsGrid = document.getElementById('planets-grid');
    const elPlanetCards = document.querySelectorAll('.planet-card');

    // API Configuration
    const API_NASA_APOD = 'https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY';
    const API_SPACEDEVS = 'https://lldev.thespacedevs.com/2.2.0/launch/upcoming/?limit=10'; // Using dev endpoint
    const API_SOLAR_SYSTEM = 'https://api.le-systeme-solaire.net/rest/bodies/';

    // --- Navigation Logic ---
    function initNavigation() {
        elNavLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetSection = link.dataset.section;
                navigateToSection(targetSection);
            });
        });

        // Date Picker Max Date (Today)
        const today = new Date().toISOString().split('T')[0];
        if (elApodDateInput) {
            elApodDateInput.max = today;
            elApodDateInput.value = today;
        }

        // Mobile Sidebar Toggle
        if (elSidebarToggle) {
            elSidebarToggle.addEventListener('click', () => {
                elSidebar.classList.toggle('-translate-x-full');
            });
        }
    }

    function navigateToSection(sectionId) {
        stateCurrentSection = sectionId;

        // Update Nav Links
        elNavLinks.forEach(link => {
            if (link.dataset.section === sectionId) {
                link.classList.add('bg-blue-500/10', 'text-blue-400');
                link.classList.remove('text-slate-300', 'hover:bg-slate-800');
            } else {
                link.classList.remove('bg-blue-500/10', 'text-blue-400');
                link.classList.add('text-slate-300', 'hover:bg-slate-800');
            }
        });

        // Show/Hide Sections
        elSections.forEach(section => {
            if (section.id === sectionId) {
                section.classList.remove('hidden');
                // Trigger data fetch if needed
                if (sectionId === 'launches' && stateLaunches.length === 0) fetchLaunches();
                if (sectionId === 'planets') updatePlanetsData(); // Refresh or init planets
            } else {
                section.classList.add('hidden');
            }
        });
    }

    // --- APOD Functionality ---
    async function fetchAPOD(date) {
        setApodLoading(true);
        try {
            const url = date ? `${API_NASA_APOD}&date=${date}` : API_NASA_APOD;
            const response = await fetch(url);
            const data = await response.json();

            updateApodUI(data);
        } catch (error) {
            console.error('Error fetching APOD:', error);
            if (elApodTitle) elApodTitle.textContent = 'Error Loading Image';
            if (elApodExplanation) elApodExplanation.textContent = 'Failed to load astronomy picture of the day. Please try again later.';
        } finally {
            setApodLoading(false);
        }
    }

    function updateApodUI(data) {
        if (!data) return;

        if (elApodImage) {
            if (data.media_type === 'image') {
                elApodImage.src = data.url;
                elApodImage.parentElement.classList.remove('hidden');
            } else if (data.media_type === 'video') {
                elApodImage.src = data.thumbnail_url || 'assets/images/placeholder.webp';
            }
        }

        if (elApodTitle) elApodTitle.textContent = data.title;
        if (elApodExplanation) elApodExplanation.textContent = data.explanation;
        if (elApodDateDetail) elApodDateDetail.innerHTML = `<i class="far fa-calendar mr-2"></i>${data.date}`;
        if (elApodDateInfo) elApodDateInfo.textContent = data.date;
        if (elApodMediaType) elApodMediaType.textContent = data.media_type.charAt(0).toUpperCase() + data.media_type.slice(1);

        if (elApodCopyright) {
            if (data.copyright) {
                elApodCopyright.textContent = `© ${data.copyright}`;
                elApodCopyright.classList.remove('hidden');
            } else {
                elApodCopyright.classList.add('hidden');
            }
        }
    }

    function setApodLoading(isLoading) {
        if (!elApodLoading || !elApodImage) return;

        if (isLoading) {
            elApodLoading.classList.remove('hidden');
            elApodImage.classList.add('opacity-50');
        } else {
            elApodLoading.classList.add('hidden');
            elApodImage.classList.remove('opacity-50');
        }
    }

    // --- Launches Functionality ---
    async function fetchLaunches() {
        try {
            const response = await fetch(API_SPACEDEVS);
            const data = await response.json();

            if (data.results) {
                stateLaunches = data.results;
                updateLaunchesUI(data.results);
            }
        } catch (error) {
            console.error('Error fetching Launches:', error);
        }
    }

    function updateLaunchesUI(launches) {
        // Update Count
        const count = launches.length;
        if (elLaunchesCount) elLaunchesCount.textContent = `${count} Launches`;
        if (elLaunchesCountMobile) elLaunchesCountMobile.textContent = count;

        // Clear existing static content if we have data
        if (launches.length > 0) {
            // Setup Featured Launch (First one)
            const featured = launches[0];
            updateFeaturedLaunch(featured);

            // Setup Grid (Remaining launches)
            const remainingLaunches = launches.slice(1);
            if (elLaunchesGrid) {
                elLaunchesGrid.innerHTML = remainingLaunches.map(launch => createLaunchCard(launch)).join('');
            }
        }
    }

    function updateFeaturedLaunch(launch) {
        if (!elFeaturedLaunch) return;

        const launchDate = new Date(launch.net);
        const now = new Date();
        const diffTime = Math.abs(launchDate - now);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        const html = `
            <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
                <div class="absolute inset-0 bg-linear-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
                    <div class="flex flex-col justify-between">
                        <div>
                            <div class="flex items-center gap-3 mb-4">
                                <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                                    <i class="fas fa-star"></i> Featured Launch
                                </span>
                                <span class="px-4 py-1.5 bg-green-500/20 text-green-400 rounded-full text-sm font-semibold">
                                    ${launch.status?.abbrev || 'Go'}
                                </span>
                            </div>
                            <h3 class="text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
                            <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
                                <div class="flex items-center gap-2">
                                    <i class="fas fa-building"></i>
                                    <span>${launch.launch_service_provider?.name || 'Unknown Provider'}</span>
                                </div>
                                <div class="flex items-center gap-2">
                                    <i class="fas fa-rocket"></i>
                                    <span>${launch.rocket?.configuration?.name || 'Rocket'}</span>
                                </div>
                            </div>
                            <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
                                <i class="fas fa-clock text-2xl text-blue-400"></i>
                                <div>
                                    <p class="text-2xl font-bold text-blue-400">${diffDays}</p>
                                    <p class="text-xs text-slate-400">Days Until Launch</p>
                                </div>
                            </div>
                            <div class="grid xl:grid-cols-2 gap-4 mb-6">
                                <div class="bg-slate-900/50 rounded-xl p-4">
                                    <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-calendar"></i> Launch Date</p>
                                    <p class="font-semibold">${launchDate.toLocaleDateString()}</p>
                                </div>
                                <div class="bg-slate-900/50 rounded-xl p-4">
                                    <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-clock"></i> Launch Time</p>
                                    <p class="font-semibold">${launchDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ${launchDate.toLocaleTimeString([], { timeZoneName: 'short' }).split(' ')[2] || ''}</p>
                                </div>
                                <div class="bg-slate-900/50 rounded-xl p-4">
                                    <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-map-marker-alt"></i> Location</p>
                                    <p class="font-semibold text-sm truncate">${launch.pad?.location?.name || 'TBD'}</p>
                                </div>
                            </div>
                            <p class="text-slate-300 leading-relaxed mb-6 line-clamp-3">
                                ${launch.mission?.description || 'No mission description available.'}
                            </p>
                        </div>
                        <div class="flex flex-col md:flex-row gap-3">
                            <a href="${launch.url || '#'}" target="_blank" class="flex-1 self-start md:self-center px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2 text-white no-underline">
                                <i class="fas fa-info-circle"></i> View Full Details
                            </a>
                        </div>
                    </div>
                    <div class="relative">
                        <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
                             ${launch.image ?
                `<img src="${launch.image}" class="w-full h-full object-cover" alt="${launch.name}">` :
                `<div class="flex items-center justify-center h-full min-h-[400px] bg-slate-800"><i class="fas fa-rocket text-9xl text-slate-700/50"></i></div>`
            }
                            <div class="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        elFeaturedLaunch.innerHTML = html;
    }

    function createLaunchCard(launch) {
        const launchDate = new Date(launch.net);
        return `
            <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer flex flex-col h-full">
                <div class="relative h-48 bg-slate-900/50 flex items-center justify-center overflow-hidden">
                    ${launch.image ?
                `<img src="${launch.image}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="${launch.name}">` :
                `<i class="fas fa-space-shuttle text-5xl text-slate-700"></i>`
            }
                    <div class="absolute top-3 right-3">
                        <span class="px-3 py-1 bg-green-500/90 text-white backdrop-blur-sm rounded-full text-xs font-semibold">
                            ${launch.status?.abbrev || 'Go'}
                        </span>
                    </div>
                </div>
                <div class="p-5 flex-1 flex flex-col">
                    <div class="mb-3">
                        <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">${launch.name}</h4>
                        <p class="text-sm text-slate-400 flex items-center gap-2">
                            <i class="fas fa-building text-xs"></i>
                            ${launch.launch_service_provider?.name || 'Unknown'}
                        </p>
                    </div>
                    <div class="space-y-2 mb-4 flex-1">
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-calendar text-slate-500 w-4"></i>
                            <span class="text-slate-300">${launchDate.toLocaleDateString()}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-clock text-slate-500 w-4"></i>
                            <span class="text-slate-300">${launchDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-rocket text-slate-500 w-4"></i>
                            <span class="text-slate-300 truncate">${launch.rocket?.configuration?.name || 'Rocket'}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm">
                            <i class="fas fa-map-marker-alt text-slate-500 w-4"></i>
                            <span class="text-slate-300 line-clamp-1">${launch.pad?.name || 'KSC'}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // --- Planets Functionality ---
    async function updatePlanetsData() {
        // Add iteractivity to existing cards
        if (elPlanetCards) {
            elPlanetCards.forEach(card => {
                card.addEventListener('click', () => {
                    // Optional: implement planet details modal
                });
            });
        }
    }

    // --- Event Listeners ---
    if (elLoadDateBtn) {
        elLoadDateBtn.addEventListener('click', () => {
            const date = elApodDateInput.value;
            if (date) fetchAPOD(date);
        });
    }

    if (elTodayApodBtn) {
        elTodayApodBtn.addEventListener('click', () => {
            const today = new Date().toISOString().split('T')[0];
            elApodDateInput.value = today;
            fetchAPOD();
        });
    }

    // Initialize
    initNavigation();
    fetchAPOD(); // Load today's APOD on start
});
