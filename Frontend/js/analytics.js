/**
 * analytics.js - Analytics & Dashboard Views
 */

// ==========================================
// Toast Notification Utility
// ==========================================
window.Toast = {
    show: function (message, type = 'info', duration = 3500) {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 320);
        }, duration);
    }
};

// ==========================================
// Analytics API
// ==========================================
window.Analytics = {
    getUserSummary: async function () {
        try {
            return await window.API.get('/analytics/user');
        } catch (e) {
            console.error(e);
            return { listedProperties: 0, totalBidsPlaced: 0, totalSpent: 0 };
        }
    },

    getAdminSummary: async function () {
        try {
            const data = await window.API.get('/analytics/admin');
            // Normalize PascalCase from backend to camelCase
            return {
                totalUsers: data.TotalUsers ?? data.totalUsers ?? 0,
                activeAuctions: data.ActiveAuctions ?? data.activeAuctions ?? data.ClosedAuctions ?? data.closedAuctions ?? 0,
                totalProperties: data.TotalProperties ?? data.totalProperties ?? data.ActiveProperties ?? data.activeProperties ?? 0,
                totalRevenue: data.TotalRevenue ?? data.totalRevenue ?? 0,
                totalFees: data.TotalFees ?? data.totalFees ?? 0
            };
        } catch (e) {
            console.error(e);
            return { totalUsers: 0, totalProperties: 0, activeAuctions: 0, totalRevenue: 0, totalFees: 0 };
        }
    }
};

// ==========================================
// Dashboard Views
// ==========================================
window.DashboardViews = {
    renderUserDashboard: async function (container) {
        const user = window.AppState ? window.AppState.get('currentUser') : JSON.parse(localStorage.getItem('currentUser'));
        container.innerHTML = `<div class="temp-view">Loading Dashboard...</div>`;
        const summary = await window.Analytics.getUserSummary();
        const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);

        container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 2rem;">
                <div>
                    <h2 style="color:var(--accent-gold); margin-bottom: 0.25rem;">Welcome back, ${user.name}</h2>
                    <div class="text-secondary" style="font-size:0.85rem;">${new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
                </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; margin-bottom: 2rem;">
                <div class="stat-card gold">
                    <div class="stat-label">Total Spent</div>
                    <div class="stat-value">${formatCurrency(summary.totalSpent)}</div>
                    <div class="stat-sub">Across won auctions</div>
                    <div class="stat-icon">💸</div>
                </div>
                <div class="stat-card orange">
                    <div class="stat-label">Total Bids</div>
                    <div class="stat-value">${summary.totalBidsPlaced ?? 0}</div>
                    <div class="stat-sub">Bids placed</div>
                    <div class="stat-icon">⚖️</div>
                </div>
                <div class="stat-card green">
                    <div class="stat-label">Live Listings</div>
                    <div class="stat-value">${summary.listedProperties ?? 0}</div>
                    <div class="stat-sub">Properties listed</div>
                    <div class="stat-icon">🏠</div>
                </div>
            </div>

            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 2rem;">
                <div class="card">
                    <h3 style="margin-bottom: 1.25rem;">Quick Actions</h3>
                    <div class="admin-actions-grid">
                        <button class="admin-action-btn" onclick="window.Router.navigate('marketplace')">
                            <span class="action-icon">🔍</span><span>Browse Marketplace</span>
                        </button>
                        <button class="admin-action-btn" onclick="window.Router.navigate('auction-house')">
                            <span class="action-icon">⚖️</span><span>Live Auctions</span>
                        </button>
                        <button class="admin-action-btn" onclick="window.Router.navigate('sell-property')">
                            <span class="action-icon">🏠</span><span>List Property</span>
                        </button>
                        <button class="admin-action-btn" onclick="window.Router.navigate('activity')">
                            <span class="action-icon">📊</span><span>My Activity</span>
                        </button>
                    </div>
                </div>

                <div class="card" style="background: linear-gradient(135deg, var(--bg-surface) 0%, #1a1a24 100%);">
                    <h3 style="margin-bottom: 0.75rem; color:var(--accent-gold);">💡 Pro Tip</h3>
                    <p style="color:var(--text-secondary); line-height: 1.65; font-size:0.88rem;">
                        When bidding in foreclosures, set strict limits based on comparative market analyses to avoid over-leveraging on distressed properties.
                    </p>
                </div>
            </div>
        `;
    },

    renderAdminDashboard: async function (container) {
        container.innerHTML = `<div class="temp-view">Loading Admin Console...</div>`;
        const summary = await window.Analytics.getAdminSummary();
        const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);
        const now = new Date();

        container.innerHTML = `
            <!-- Header -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 2rem;">
                <div>
                    <h2 style="color:var(--danger); margin-bottom:0.25rem;">Admin Console</h2>
                    <div class="text-secondary" style="font-size:0.85rem;">
                        ${now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} &mdash; ${now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                    </div>
                </div>
                <div class="admin-badge">SUPERUSER</div>
            </div>

            <!-- KPI Stat Cards -->
            <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 1rem; margin-bottom: 2rem;">
                <div class="stat-card gold">
                    <div class="stat-label">Total Volume</div>
                    <div class="stat-value" style="font-size:1.5rem;">${formatCurrency(summary.totalRevenue)}</div>
                    <div class="stat-sub">Completed</div>
                    <div class="stat-icon">💰</div>
                </div>
                <div class="stat-card red">
                    <div class="stat-label">Platform Fees</div>
                    <div class="stat-value" style="font-size:1.5rem;">${formatCurrency(summary.totalFees)}</div>
                    <div class="stat-sub">via Cursor Proc</div>
                    <div class="stat-icon">📈</div>
                </div>
                <div class="stat-card blue">
                    <div class="stat-label">Users</div>
                    <div class="stat-value" style="font-size:1.5rem;">${summary.totalUsers}</div>
                    <div class="stat-sub">Total registered</div>
                    <div class="stat-icon">👥</div>
                </div>
                <div class="stat-card orange">
                    <div class="stat-label">Properties</div>
                    <div class="stat-value" style="font-size:1.5rem;">${summary.totalProperties}</div>
                    <div class="stat-sub">Active & Sold</div>
                    <div class="stat-icon">🏡</div>
                </div>
                <div class="stat-card green">
                    <div class="stat-label">Closed</div>
                    <div class="stat-value" style="font-size:1.5rem;">${summary.activeAuctions}</div>
                    <div class="stat-sub">Auctions</div>
                    <div class="stat-icon">⚖️</div>
                </div>
            </div>

            <!-- Quick Actions + Platform Health -->
            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 2rem;">
                <!-- Quick Actions -->
                <div class="card">
                    <h3 style="margin-bottom: 1.25rem;">Quick Actions</h3>
                    <div class="admin-actions-grid">
                        <button class="admin-action-btn" onclick="window.Router.navigate('admin-users')">
                            <span class="action-icon">👥</span><span>Manage Users</span>
                        </button>
                        <button class="admin-action-btn" onclick="window.Router.navigate('admin-properties')">
                            <span class="action-icon">🏡</span><span>Moderate Properties</span>
                        </button>
                        <button class="admin-action-btn" onclick="window.Router.navigate('admin-auctions')">
                            <span class="action-icon">⚖️</span><span>Manage Auctions</span>
                        </button>
                        <button class="admin-action-btn" onclick="window.Router.navigate('marketplace')">
                            <span class="action-icon">🔍</span><span>View Marketplace</span>
                        </button>
                    </div>
                </div>

                <!-- Platform Health -->
                <div class="card">
                    <h3 style="margin-bottom: 1.25rem;">Platform Health</h3>
                    <div class="health-indicator">
                        <div class="health-dot green"></div>
                        <div>
                            <div style="font-size:0.88rem; font-weight:500;">API Server</div>
                            <div style="font-size:0.78rem; color:var(--text-muted);">Operational</div>
                        </div>
                    </div>
                    <div class="health-indicator">
                        <div class="health-dot green"></div>
                        <div>
                            <div style="font-size:0.88rem; font-weight:500;">Database</div>
                            <div style="font-size:0.78rem; color:var(--text-muted);">Connected</div>
                        </div>
                    </div>
                    <div class="health-indicator">
                        <div class="health-dot green"></div>
                        <div>
                            <div style="font-size:0.88rem; font-weight:500;">Auction Service</div>
                            <div style="font-size:0.78rem; color:var(--text-muted);">Running</div>
                        </div>
                    </div>
                    <div class="health-indicator">
                        <div class="health-dot green"></div>
                        <div>
                            <div style="font-size:0.88rem; font-weight:500;">Auth / JWT</div>
                            <div style="font-size:0.78rem; color:var(--text-muted);">Active</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
};

// ==========================================
// Routes
// ==========================================
window.Router.add('dashboard', {
    requiresAuth: true,
    requiresRole: 'User',
    render: function () {
        window.DashboardViews.renderUserDashboard(document.getElementById('main-content'));
    }
});

window.Router.add('admin-dashboard', {
    requiresAuth: true,
    requiresRole: 'Admin',
    render: function () {
        window.DashboardViews.renderAdminDashboard(document.getElementById('main-content'));
    }
});
