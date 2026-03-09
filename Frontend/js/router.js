/**
 * router.js - Hash-based Routing System for SPA
 */

window.Router = {
    routes: {},
    currentRoute: null,

    // Register a route
    // path: string (e.g. 'dashboard')
    // config: { render: function(), requiresAuth: boolean, requiresRole: string|null }
    add: function (path, config) {
        this.routes[path] = config;
    },

    // Check auth rules for a route
    _checkAuth: function (config) {
        const user = window.AppState.get('currentUser');

        // Route requires authentication but user is not logged in
        if (config.requiresAuth && !user) {
            return { allowed: false, redirect: 'login' };
        }

        // Route requires a specific role but user doesn't have it
        if (config.requiresRole && user && user.role !== config.requiresRole) {
            // Redirect based on role attempting unauthorized access
            return { allowed: false, redirect: user.role === 'Admin' ? 'admin-dashboard' : 'dashboard' };
        }

        // Prevent logged-in users from seeing the login/register pages
        if (!config.requiresAuth && user && (this.currentRoute === 'login' || this.currentRoute === 'register')) {
            return { allowed: false, redirect: user.role === 'Admin' ? 'admin-dashboard' : 'dashboard' };
        }

        return { allowed: true };
    },

    // Navigate to a specific path programmatically
    navigate: function (path) {
        window.location.hash = path;
    },

    // Handle URL hash changes
    handleRouting: function () {
        // Get the hash without the '#' and default to 'login' or 'dashboard' based on auth
        let hash = window.location.hash.substring(1) || '';

        const user = window.AppState.get('currentUser');
        if (!hash) {
            hash = user ? (user.role === 'Admin' ? 'admin-dashboard' : 'dashboard') : 'login';
            // Setting hash will trigger onhashchange, so we return here
            this.navigate(hash);
            return;
        }

        this.currentRoute = hash;
        const routeConfig = this.routes[hash] || this.routes['404'];

        if (!routeConfig) {
            console.error(`Route not found and no 404 handler: ${hash}`);
            return;
        }

        // Check Guard rules
        const authCheck = this._checkAuth(routeConfig);
        if (!authCheck.allowed) {
            console.warn(`Access denied to ${hash}. Redirecting to ${authCheck.redirect}`);
            this.navigate(authCheck.redirect);
            return;
        }

        // Clean up current view
        const mainContainer = document.getElementById('main-content');
        if (mainContainer) {
            mainContainer.innerHTML = ''; // Clear previous content
        }

        // Call the route's render function
        console.log(`Routing to: ${hash}`);
        routeConfig.render();

        // Emit routing event for UI updates (like active sidebar links)
        window.AppEvents.emit('routeChanged', hash);
    },

    // Initialize router bindings
    init: function () {
        // Listen for hash changes
        window.addEventListener('hashchange', this.handleRouting.bind(this));

        // Initial routing call on page load
        window.addEventListener('load', this.handleRouting.bind(this));
    }
};

// --- Define App Routes ---
// These render functions will be populated by specific module scripts later.
// For now, they act as placeholders throwing events or setting basic innerHTML.

// Public Routes
window.Router.add('login', {
    requiresAuth: false,
    render: function () {
        const container = document.getElementById('main-content');
        if (container) container.innerHTML = '<div class="temp-view"><h2>Login</h2><p>Login form will go here.</p></div>';
        // Ideally calls: window.AuthView.renderLogin(container)
    }
});

window.Router.add('register', {
    requiresAuth: false,
    render: function () {
        const container = document.getElementById('main-content');
        if (container) container.innerHTML = '<div class="temp-view"><h2>Register</h2><p>Registration form will go here.</p></div>';
        // Ideally calls: window.AuthView.renderRegister(container)
    }
});

// User Routes
window.Router.add('dashboard', {
    requiresAuth: true,
    requiresRole: 'User',
    render: function () {
        const container = document.getElementById('main-content');
        if (container) container.innerHTML = '<div class="temp-view"><h2>User Dashboard</h2><p>Dashboard stats and quick links.</p></div>';
    }
});

window.Router.add('marketplace', {
    requiresAuth: true,
    requiresRole: 'User',
    render: function () {
        const container = document.getElementById('main-content');
        if (container) container.innerHTML = '<div class="temp-view"><h2>Marketplace</h2><p>List of properties.</p></div>';
    }
});

window.Router.add('auction-house', {
    requiresAuth: true,
    requiresRole: 'User',
    render: function () {
        const container = document.getElementById('main-content');
        if (container) container.innerHTML = '<div class="temp-view"><h2>Auction House</h2><p>Live auctions.</p></div>';
    }
});

// Admin Routes
window.Router.add('admin-dashboard', {
    requiresAuth: true,
    requiresRole: 'Admin',
    render: function () {
        const container = document.getElementById('main-content');
        if (container) container.innerHTML = '<div class="temp-view"><h2>Admin Dashboard</h2><p>Platform overview.</p></div>';
    }
});

// 404
window.Router.add('404', {
    requiresAuth: false,
    render: function () {
        const container = document.getElementById('main-content');
        if (container) container.innerHTML = '<div class="temp-view"><h2>404 Not Found</h2><p>Page does not exist.</p></div>';
    }
});
