// navbar.js

document.addEventListener('DOMContentLoaded', function() {

    // NAVBAR INJECTION & SIDENAV INIT
    function loadNavbar() {
        const isPagesFolder = window.location.pathname.includes('/pages/');
        // Set relative path
        const basePath = isPagesFolder ? '../' : './';

        // Navbar HTML 
        const navHTML = `
            <nav class="teal">
                <div class="nav-wrapper container">
                    <!-- Logo -->
                    <a href="${basePath}index.html" class="brand-logo">Recipe Planner</a>

                    <!-- Online/offline status badge (desktop) -->
                    <span id="network-status-desktop"
                          style="margin-left: 1rem; font-size: 0.9rem; font-weight: 500;">
                        ${navigator.onLine ? 'Online' : 'Offline'}
                    </span>

                    <!-- Mobile menu trigger -->
                    <a href="#" data-target="mobile-demo" class="sidenav-trigger">
                        <i class="material-icons">menu</i>
                    </a>

                    <!-- Desktop navbar links -->
                    <ul class="right hide-on-med-and-down">
                        <li><a href="${basePath}index.html">Home</a></li>
                        <li><a href="${basePath}pages/all-recipes.html">All Recipes</a></li>
                        <li><a href="${basePath}pages/buy-list.html">Buy List</a></li>
                        <li><a href="${basePath}pages/about.html">About</a></li>
                    </ul>
                </div>
            </nav>

            <!-- Mobile sidenav links -->
            <ul class="sidenav" id="mobile-demo">
                <!-- Online/offline status badge (mobile) -->
                <li style="padding: 0.5rem 1rem; font-weight: 500; color: ${navigator.onLine ? 'lime' : 'red'};" id="network-status-mobile">
                    ${navigator.onLine ? 'Online' : 'Offline'}
                </li>
                <li><a href="${basePath}index.html">Home</a></li>
                <li><a href="${basePath}pages/all-recipes.html">All Recipes</a></li>
                <li><a href="${basePath}pages/buy-list.html">Buy List</a></li>
                <li><a href="${basePath}pages/about.html">About</a></li>
            </ul>
        `;

        // Insert Navbar into DOM
        const navbarContainer = document.createElement('div');
        navbarContainer.innerHTML = navHTML;
        document.body.prepend(navbarContainer);

        // Initialize Materialize Sidenav
        const elems = document.querySelectorAll('.sidenav');
        M.Sidenav.init(elems);

        // Highlight Active Page Link
        const currentPath = window.location.pathname.split("/").pop();
        document.querySelectorAll('.nav-wrapper ul li a, .sidenav li a').forEach(link => {
            const linkHref = link.getAttribute('href')?.split("/").pop();
            if (linkHref === currentPath) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });

        // Online/Offline Status Updates
        const networkStatusDesktop = document.getElementById('network-status-desktop');
        const networkStatusMobile = document.getElementById('network-status-mobile');

        function updateNetworkStatus() {
            const statusText = navigator.onLine ? 'Online' : 'Offline';
            const statusColor = navigator.onLine ? 'lime' : 'red';
            if (networkStatusDesktop) {
                networkStatusDesktop.textContent = statusText;
                networkStatusDesktop.style.color = statusColor;
            }
            if (networkStatusMobile) {
                networkStatusMobile.textContent = statusText;
                networkStatusMobile.style.color = statusColor;
            }
        }

        // Listen for online/offline events
        window.addEventListener('online', updateNetworkStatus);
        window.addEventListener('offline', updateNetworkStatus);
    }

    // Load the navbar when the DOM is ready
    loadNavbar();

    // SERVICE WORKER REGISTRATION
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            const swPath = window.location.pathname.includes('/pages/') ? '../service-worker.js' : './service-worker.js';
            navigator.serviceWorker.register(swPath)
                .then(reg => console.log('Service Worker registered:', reg.scope))
                .catch(err => console.error('Service Worker registration failed:', err));
        });
    }

});
