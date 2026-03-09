/**
 * admin.js - Admin Management Interfaces
 */

// ==========================================
// Admin API
// ==========================================
window.Admin = {
    getUsers: async function () {
        try { return await window.API.get('/users'); }
        catch (e) { console.error(e); return []; }
    },

    toggleSuspendUser: async function (id) {
        try { return await window.API.put(`/users/${id}/suspend`); }
        catch (e) { console.error(e); return { error: true, message: e.message }; }
    },

    getProperties: async function () {
        try { return await window.API.get('/properties'); }
        catch (e) { console.error(e); return []; }
    },

    deleteProperty: async function (id) {
        try {
            await window.API.delete(`/properties/${id}`);
            return true;
        } catch (e) {
            console.error(e);
            window.Toast.show(e.message || 'Failed to delete property.', 'error');
            return false;
        }
    },

    getAuctions: async function () {
        try { return await window.API.get('/auctions'); }
        catch (e) { console.error(e); return []; }
    },

    closeAuction: async function (id) {
        try {
            await window.API.put(`/auctions/${id}/close`);
            return true;
        } catch (e) {
            console.error(e);
            window.Toast.show(e.message || 'Failed to close auction.', 'error');
            return false;
        }
    }
};

// ==========================================
// Helper Utilities
// ==========================================
function getAvatarColor(name) {
    const colors = ['#1f4e79', '#6a1b9a', '#00695c', '#bf360c', '#33691e', '#1565c0', '#4a148c'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
}

function getInitials(name) {
    return (name || '?').split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
}

function formatCurrency(val) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);
}

function formatDate(str) {
    if (!str) return '—';
    return new Date(str).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDateTime(str) {
    if (!str) return '—';
    return new Date(str).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getStatusBadge(status) {
    const map = {
        'Live': 'live', 'Active': 'live',
        'Sold': 'sold',
        'Closed': 'closed',
        'Pending': 'pending',
        'Auction': 'auction'
    };
    const cls = map[status] || 'closed';
    return `<span class="status-badge ${cls}">${status}</span>`;
}

// ==========================================
// Admin Views
// ==========================================
window.AdminViews = {

    // ---- USERS ----
    renderUsers: async function (container) {
        container.innerHTML = `<div class="temp-view">Loading Users...</div>`;
        const users = await window.Admin.getUsers();

        container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
                <h2>Manage Users <span class="status-badge live" style="font-size:0.75rem; margin-left:0.5rem;">${users.length} Total</span></h2>
            </div>

            <div class="card">
                <div class="search-bar-wrapper">
                    <input type="text" id="user-search" class="search-bar" placeholder="Search by name or email…" oninput="window.AdminViews._filterUsers(this.value)">
                </div>

                <table class="admin-table" id="users-table">
                    <thead>
                        <tr>
                            <th>User</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Joined</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="users-tbody">
                        ${users.map(u => this._userRow(u)).join('')}
                    </tbody>
                </table>
                <div id="users-empty" style="display:none; text-align:center; padding:2rem 0; color:var(--text-muted); font-size:0.9rem;">No users match your search.</div>
            </div>
        `;

        // Store users for filtering
        window._adminUsers = users;
    },

    _userRow: function (u) {
        const initials = getInitials(u.name);
        const avatarColor = getAvatarColor(u.name);
        const isSuspended = u.isSuspended ?? u.IsSuspended ?? false;
        const role = u.role ?? u.Role ?? 'User';
        return `
            <tr data-user-name="${(u.name || '').toLowerCase()}" data-user-email="${(u.email || '').toLowerCase()}">
                <td>
                    <div style="display:flex; align-items:center;">
                        <div class="user-avatar-initials" style="background:${avatarColor};">${initials}</div>
                        <span style="font-weight:500;">${u.name}</span>
                    </div>
                </td>
                <td class="text-secondary">${u.email}</td>
                <td>
                    <span class="status-badge ${role === 'Admin' ? 'suspended' : 'sold'}">${role}</span>
                </td>
                <td class="text-secondary">${formatDate(u.createdAt ?? u.CreatedAt)}</td>
                <td>
                    <span class="status-badge ${isSuspended ? 'suspended' : 'live'}">${isSuspended ? 'Suspended' : 'Active'}</span>
                </td>
                <td>
                    ${role !== 'Admin'
                ? `<button class="btn btn-outline" style="padding:0.3rem 0.9rem; font-size:0.8rem;" onclick="window.AdminViews.handleSuspend('${u.id ?? u.Id}')">${isSuspended ? 'Restore' : 'Suspend'}</button>`
                : `<span style="font-size:0.8rem; color:var(--text-muted);">Protected</span>`
            }
                </td>
            </tr>
        `;
    },

    _filterUsers: function (query) {
        const q = query.toLowerCase();
        const rows = document.querySelectorAll('#users-tbody tr');
        let visible = 0;
        rows.forEach(row => {
            const name = row.dataset.userName || '';
            const email = row.dataset.UserEmail || row.dataset.userEmail || '';
            const match = name.includes(q) || email.includes(q);
            row.style.display = match ? '' : 'none';
            if (match) visible++;
        });
        const empty = document.getElementById('users-empty');
        if (empty) empty.style.display = visible === 0 ? 'block' : 'none';
    },

    handleSuspend: async function (id) {
        const result = await window.Admin.toggleSuspendUser(id);
        if (result && !result.error) {
            const isSuspended = result.isSuspended ?? result.IsSuspended;
            window.Toast.show(
                isSuspended ? 'User has been suspended.' : 'User has been restored.',
                isSuspended ? 'warning' : 'success'
            );
        } else if (result && result.error) {
            window.Toast.show(result.message || 'Action failed.', 'error');
        }
        // Re-render
        window.AdminViews.renderUsers(document.getElementById('main-content'));
    },

    // ---- PROPERTIES ----
    renderProperties: async function (container) {
        container.innerHTML = `<div class="temp-view">Loading Properties...</div>`;
        const properties = await window.Admin.getProperties();

        container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
                <h2>Moderate Properties <span class="status-badge live" style="font-size:0.75rem; margin-left:0.5rem;">${properties.length} Total</span></h2>
            </div>

            <div class="card">
                <div class="search-bar-wrapper">
                    <input type="text" id="prop-search" class="search-bar" placeholder="Search by title or city…" oninput="window.AdminViews._filterProperties(this.value)">
                </div>

                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>Property</th>
                            <th>Owner</th>
                            <th>Type</th>
                            <th>Base Price</th>
                            <th>Status</th>
                            <th>Listed</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="props-tbody">
                        ${properties.length === 0
                ? `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted);">No properties in the database.</td></tr>`
                : properties.map(p => this._propertyRow(p)).join('')
            }
                    </tbody>
                </table>
                <div id="props-empty" style="display:none; text-align:center; padding:2rem 0; color:var(--text-muted); font-size:0.9rem;">No properties match your search.</div>
            </div>
        `;
    },

    _propertyRow: function (p) {
        const title = p.title ?? p.Title ?? 'Untitled';
        const address = p.address ?? p.Address ?? '';
        const city = p.city ?? p.City ?? '';
        const ownerName = p.ownerName ?? p.OwnerName ?? '—';
        const type = p.type ?? p.Type ?? '—';
        const basePrice = p.basePrice ?? p.BasePrice ?? 0;
        const status = p.status ?? p.Status ?? '—';
        const createdAt = p.createdAt ?? p.CreatedAt;
        const id = p.id ?? p.Id;

        return `
            <tr data-prop-title="${title.toLowerCase()}" data-prop-city="${city.toLowerCase()}">
                <td>
                    <div style="font-weight:500; margin-bottom:0.2rem;">${title}</div>
                    <div class="text-secondary" style="font-size:0.78rem;">${address}${city ? ', ' + city : ''}</div>
                </td>
                <td class="text-secondary">${ownerName}</td>
                <td class="text-secondary">${type}</td>
                <td style="font-weight:500;">${formatCurrency(basePrice)}</td>
                <td>${getStatusBadge(status)}</td>
                <td class="text-secondary" style="font-size:0.83rem;">${formatDate(createdAt)}</td>
                <td>
                    <button class="btn-danger" onclick="window.AdminViews.handleDeleteProperty('${id}', this)">Delete</button>
                </td>
            </tr>
        `;
    },

    _filterProperties: function (query) {
        const q = query.toLowerCase();
        const rows = document.querySelectorAll('#props-tbody tr');
        let visible = 0;
        rows.forEach(row => {
            const title = row.dataset.propTitle || '';
            const city = row.dataset.propCity || '';
            const match = title.includes(q) || city.includes(q);
            row.style.display = match ? '' : 'none';
            if (match) visible++;
        });
        const empty = document.getElementById('props-empty');
        if (empty) empty.style.display = visible === 0 ? 'block' : 'none';
    },

    handleDeleteProperty: async function (id, btn) {
        if (!confirm('Are you sure you want to permanently delete this property? This cannot be undone.')) return;
        if (btn) { btn.disabled = true; btn.textContent = '...'; }
        const success = await window.Admin.deleteProperty(id);
        if (success) {
            window.Toast.show('Property deleted successfully.', 'success');
            window.AdminViews.renderProperties(document.getElementById('main-content'));
        } else {
            if (btn) { btn.disabled = false; btn.textContent = 'Delete'; }
        }
    },

    // ---- AUCTIONS ----
    renderAuctions: async function (container) {
        container.innerHTML = `<div class="temp-view">Loading Auctions...</div>`;
        const auctions = await window.Admin.getAuctions();

        container.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
                <h2>Manage Auctions <span class="status-badge live" style="font-size:0.75rem; margin-left:0.5rem;">${auctions.length} Total</span></h2>
            </div>

            <div class="card">
                <div class="search-bar-wrapper">
                    <input type="text" id="auction-search" class="search-bar" placeholder="Search auctions…" oninput="window.AdminViews._filterAuctions(this.value)">
                </div>

                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>Property</th>
                            <th>Start Time</th>
                            <th>End Time</th>
                            <th>Current Bid</th>
                            <th>Reserve</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="auctions-tbody">
                        ${auctions.length === 0
                ? `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted);">No auctions found.</td></tr>`
                : auctions.map(a => this._auctionRow(a)).join('')
            }
                    </tbody>
                </table>
                <div id="auctions-empty" style="display:none; text-align:center; padding:2rem 0; color:var(--text-muted); font-size:0.9rem;">No auctions match your search.</div>
            </div>
        `;
    },

    _auctionRow: function (a) {
        const id = a.id ?? a.Id;
        const propertyTitle = a.propertyTitle ?? a.PropertyTitle ?? a.property?.title ?? a.Property?.Title ?? 'Unknown Property';
        const startTime = a.startTime ?? a.StartTime;
        const endTime = a.endTime ?? a.EndTime;
        const currentBid = a.currentHighestBid ?? a.CurrentHighestBid ?? a.currentBid ?? 0;
        const reservePrice = a.reservePrice ?? a.ReservePrice ?? 0;
        const isClosed = a.isClosed ?? a.IsClosed ?? false;
        const isPast = endTime && new Date(endTime) < new Date();
        const statusLabel = isClosed ? 'Closed' : (isPast ? 'Expired' : 'Active');
        const statusBadge = isClosed || isPast ? 'closed' : 'active-auction';

        return `
            <tr data-auction-title="${propertyTitle.toLowerCase()}">
                <td style="font-weight:500;">${propertyTitle}</td>
                <td class="text-secondary" style="font-size:0.83rem;">${formatDateTime(startTime)}</td>
                <td class="text-secondary" style="font-size:0.83rem;">${formatDateTime(endTime)}</td>
                <td style="font-weight:600; color:var(--accent-gold);">${formatCurrency(currentBid)}</td>
                <td class="text-secondary">${formatCurrency(reservePrice)}</td>
                <td><span class="status-badge ${statusBadge}">${statusLabel}</span></td>
                <td>
                    ${!isClosed
                ? `<button class="btn-danger" onclick="window.AdminViews.handleCloseAuction('${id}', this)">Force Close</button>`
                : `<span style="font-size:0.8rem; color:var(--text-muted);">Closed</span>`
            }
                </td>
            </tr>
        `;
    },

    _filterAuctions: function (query) {
        const q = query.toLowerCase();
        const rows = document.querySelectorAll('#auctions-tbody tr');
        let visible = 0;
        rows.forEach(row => {
            const title = row.dataset.auctionTitle || '';
            const match = title.includes(q);
            row.style.display = match ? '' : 'none';
            if (match) visible++;
        });
        const empty = document.getElementById('auctions-empty');
        if (empty) empty.style.display = visible === 0 ? 'block' : 'none';
    },

    handleCloseAuction: async function (id, btn) {
        if (!confirm('Force-close this auction? This will finalize bids and mark it as closed.')) return;
        if (btn) { btn.disabled = true; btn.textContent = 'Closing...'; }
        const success = await window.Admin.closeAuction(id);
        if (success) {
            window.Toast.show('Auction closed successfully.', 'success');
            window.AdminViews.renderAuctions(document.getElementById('main-content'));
        } else {
            if (btn) { btn.disabled = false; btn.textContent = 'Force Close'; }
        }
    }
};

// ==========================================
// Routes
// ==========================================
window.Router.add('admin-users', {
    requiresAuth: true,
    requiresRole: 'Admin',
    render: function () {
        window.AdminViews.renderUsers(document.getElementById('main-content'));
    }
});

window.Router.add('admin-properties', {
    requiresAuth: true,
    requiresRole: 'Admin',
    render: function () {
        window.AdminViews.renderProperties(document.getElementById('main-content'));
    }
});

window.Router.add('admin-auctions', {
    requiresAuth: true,
    requiresRole: 'Admin',
    render: function () {
        window.AdminViews.renderAuctions(document.getElementById('main-content'));
    }
});
