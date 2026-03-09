/**
 * properties.js - Marketplace and Property Management
 */

window.Properties = {
    add: async function (data) {
        try {
            const property = await window.API.post('/properties', data);

            // If it's an auction, also create the auction immediately
            if (data.type === 'Auction') {
                await window.API.post('/auctions', {
                    propertyId: property.id,
                    startTime: data.auctionStartDate,
                    endTime: data.auctionEndDate,
                    reservePrice: data.reservePrice,
                    minIncrement: data.minimumIncrement
                });
            }

            return { success: true, id: property.id };
        } catch (error) {
            return { success: false, message: error.message || 'Failed to list property.' };
        }
    },

    getLiveProperties: async function (filters = {}) {
        try {
            let props = await window.API.get('/properties');

            props = props.filter(p => p.status === 'Live' || p.status === 'Upcoming');

            if (filters.type && filters.type !== 'All') {
                props = props.filter(p => p.type === filters.type);
            }
            if (filters.city) {
                props = props.filter(p => p.city.toLowerCase().includes(filters.city.toLowerCase()));
            }

            if (filters.sort) {
                switch (filters.sort) {
                    case 'price-asc':
                        props.sort((a, b) => a.basePrice - b.basePrice);
                        break;
                    case 'price-desc':
                        props.sort((a, b) => b.basePrice - a.basePrice);
                        break;
                    case 'recent':
                        props.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                        break;
                }
            } else {
                props.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            }

            return props;
        } catch (e) {
            console.error(e);
            return [];
        }
    }
};

// ==========================================
// Views
// ==========================================

window.PropertyViews = {
    renderSellForm: function (container) {
        container.innerHTML = `
            <div>
                <h2 style="margin-bottom:1.5rem; color:var(--accent-gold);">List a Property</h2>
                <div class="card">
                    <form id="sell-property-form">
                        <div id="sell-msg" style="margin-bottom: 1rem; display: none; font-size: 0.9rem;"></div>
                        
                        <!-- Basic Info -->
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label>Property Title</label>
                                <input type="text" id="prop-title" class="form-control" required placeholder="Luxury Estate in Foreclosure">
                            </div>

                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label>Description</label>
                                <textarea id="prop-desc" class="form-control" rows="4" required placeholder="Detailed description of the property..."></textarea>
                            </div>

                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label>Street Address</label>
                                <input type="text" id="prop-address" class="form-control" required>
                            </div>

                            <div class="form-group">
                                <label>City</label>
                                <input type="text" id="prop-city" class="form-control" required>
                            </div>

                            <div class="form-group">
                                <label>State</label>
                                <input type="text" id="prop-state" class="form-control" required>
                            </div>
                        </div>

                        <hr style="border:0; border-top:1px solid var(--border-color); margin: 2rem 0;">

                        <!-- Sale Type -->
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                            <div class="form-group">
                                <label>Sale Type</label>
                                <select id="prop-type" class="form-control" required>
                                    <option value="Fixed Price">Fixed Price</option>
                                    <option value="Auction">Auction</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label id="price-label">Price / Starting Bid ($)</label>
                                <input type="number" id="prop-base-price" class="form-control" required min="1">
                            </div>
                        </div>

                        <!-- Auction Specific Fields (Hidden by default) -->
                        <div id="auction-fields" style="display:none; background: rgba(0,0,0,0.2); padding: 1.5rem; border-radius: var(--radius-md); margin-bottom: 1.5rem; border: 1px solid var(--border-color);">
                            <h4 style="margin-bottom: 1rem; color: var(--accent-blue);">Auction Configuration</h4>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                                <div class="form-group">
                                    <label>Start Date/Time</label>
                                    <input type="datetime-local" id="auction-start" class="form-control">
                                </div>
                                <div class="form-group">
                                    <label>End Date/Time</label>
                                    <input type="datetime-local" id="auction-end" class="form-control">
                                </div>
                                <div class="form-group">
                                    <label>Reserve Price ($)</label>
                                    <input type="number" id="auction-reserve" class="form-control" min="0">
                                </div>
                                <div class="form-group">
                                    <label>Min Increment ($)</label>
                                    <input type="number" id="auction-inc" class="form-control" min="1" value="100">
                                </div>
                            </div>
                        </div>

                        <!-- Temporary Image Upload Mock -->
                        <div class="form-group">
                            <label>Property Images</label>
                            <div style="padding: 2rem; border: 2px dashed var(--border-color); border-radius: var(--radius-md); text-align: center; color: var(--text-secondary);">
                                <input type="file" id="prop-images" multiple accept="image/*" style="display:none;" onchange="document.getElementById('img-count').innerText = this.files.length + ' files selected'">
                                <button type="button" class="btn btn-outline" onclick="document.getElementById('prop-images').click()">Select Images</button>
                                <div id="img-count" style="margin-top: 0.5rem; font-size:0.8rem;">No images selected</div>
                            </div>
                        </div>

                        <button type="submit" class="btn btn-primary" style="margin-top: 1rem;">List Property</button>
                    </form>
                </div>
            </div>
        `;

        // Type toggle logic
        document.getElementById('prop-type').addEventListener('change', (e) => {
            const auctionFields = document.getElementById('auction-fields');
            const priceLabel = document.getElementById('price-label');

            if (e.target.value === 'Auction') {
                auctionFields.style.display = 'block';
                priceLabel.innerText = "Starting Bid ($)";
                // Make auction fields required
                document.getElementById('auction-start').required = true;
                document.getElementById('auction-end').required = true;
                document.getElementById('auction-inc').required = true;
            } else {
                auctionFields.style.display = 'none';
                priceLabel.innerText = "Fixed Price ($)";
                document.getElementById('auction-start').required = false;
                document.getElementById('auction-end').required = false;
                document.getElementById('auction-inc').required = false;
            }
        });

        // Submit Logic
        document.getElementById('sell-property-form').addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = e.target.querySelector('button[type="submit"]');
            btn.innerText = 'Listing...';
            btn.disabled = true;

            const type = document.getElementById('prop-type').value;

            let start = null, end = null;
            if (type === 'Auction') {
                start = new Date(document.getElementById('auction-start').value);
                end = new Date(document.getElementById('auction-end').value);

                if (start < new Date()) {
                    alert("Auction cannot start in the past.");
                    btn.innerText = 'List Property';
                    btn.disabled = false;
                    return;
                }
                if (end <= start) {
                    alert("End time must be after start time.");
                    btn.innerText = 'List Property';
                    btn.disabled = false;
                    return;
                }
            }

            const data = {
                title: document.getElementById('prop-title').value,
                description: document.getElementById('prop-desc').value,
                address: document.getElementById('prop-address').value,
                city: document.getElementById('prop-city').value,
                state: document.getElementById('prop-state').value,
                propertyType: "Residential", // Default logic for V1
                type: type,
                basePrice: document.getElementById('prop-base-price').value,
                auctionStartDate: type === 'Auction' ? document.getElementById('auction-start').value : null,
                auctionEndDate: type === 'Auction' ? document.getElementById('auction-end').value : null,
                reservePrice: type === 'Auction' ? document.getElementById('auction-reserve').value : null,
                minimumIncrement: type === 'Auction' ? document.getElementById('auction-inc').value : null
            };

            const result = await window.Properties.add(data);
            const msgDiv = document.getElementById('sell-msg');

            if (result.success) {
                msgDiv.textContent = "Property listed successfully!";
                msgDiv.style.color = 'var(--success)';
                msgDiv.style.display = 'block';
                e.target.reset();
                setTimeout(() => window.Router.navigate('marketplace'), 1500);
            } else {
                msgDiv.textContent = result.message;
                msgDiv.style.color = 'var(--danger)';
                msgDiv.style.display = 'block';
                btn.innerText = 'List Property';
                btn.disabled = false;
            }
        });
    },

    renderMarketplace: function (container) {
        // Build Filters
        const filtersHTML = `
            <div class="card" style="margin-bottom: 1.5rem; display:flex; gap: 1rem; align-items: flex-end; flex-wrap: wrap;">
                <div class="form-group" style="margin-bottom:0;">
                    <label>Filter by Type</label>
                    <select id="filter-type" class="form-control">
                        <option value="All">All Properties</option>
                        <option value="Fixed Price">Fixed Price</option>
                        <option value="Auction">Auctions</option>
                    </select>
                </div>
                <div class="form-group" style="margin-bottom:0;">
                    <label>Search City</label>
                    <input type="text" id="filter-city" class="form-control" placeholder="e.g. New York">
                </div>
                <div class="form-group" style="margin-bottom:0;">
                    <label>Sort By</label>
                    <select id="sort-by" class="form-control">
                        <option value="recent">Recently Added</option>
                        <option value="price-asc">Price: Low to High</option>
                        <option value="price-desc">Price: High to Low</option>
                    </select>
                </div>
                <button id="apply-filters" class="btn btn-secondary">Apply Filters</button>
            </div>
        `;

        // Render initial structure
        container.innerHTML = `
            <div>
                <h2 style="margin-bottom:1.5rem;">Marketplace</h2>
                ${filtersHTML}
                <div id="property-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem;">
                </div>
            </div>
        `;

        const renderGrid = async (filters) => {
            const grid = document.getElementById('property-grid');
            grid.innerHTML = `<div class="temp-view" style="grid-column: 1/-1;">Loading properties...</div>`;

            const props = await window.Properties.getLiveProperties(filters);

            if (props.length === 0) {
                grid.innerHTML = `<div class="temp-view" style="grid-column: 1/-1;">No properties found matching your criteria.</div>`;
                return;
            }

            grid.innerHTML = props.map(p => this._buildPropertyCard(p)).join('');
        };

        // Initial render
        renderGrid({ type: 'All', sort: 'recent' });

        // Bind filters
        document.getElementById('apply-filters').addEventListener('click', () => {
            renderGrid({
                type: document.getElementById('filter-type').value,
                city: document.getElementById('filter-city').value,
                sort: document.getElementById('sort-by').value
            });
        });
    },

    _buildPropertyCard: function (prop) {
        const formatPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(prop.basePrice);
        const placeholderImg = "https://via.placeholder.com/400x250/1e1e1e/c49b3f?text=Property+Image";

        let typeBadge = prop.type === 'Auction'
            ? `<span style="background:var(--accent-blue); color:white; padding: 2px 8px; border-radius:10px; font-size:0.75rem;">Auction</span>`
            : `<span style="background:var(--success); color:white; padding: 2px 8px; border-radius:10px; font-size:0.75rem;">Fixed Price</span>`;

        let actionBtn = prop.type === 'Auction'
            ? `<button class="btn btn-primary" style="width:100%" onclick="window.Router.navigate('auction-detail/${prop.id}')">View Auction</button>`
            : `<button class="btn btn-primary" style="width:100%" onclick="window.Router.navigate('checkout/${prop.id}')">Buy Now</button>`;

        return `
            <div class="card" style="padding: 0; overflow: hidden; display: flex; flex-direction: column;">
                <div style="height: 200px; background-image: url('${placeholderImg}'); background-size: cover; background-position: center; position:relative;">
                    <div style="position: absolute; top:10px; right:10px;">${typeBadge}</div>
                </div>
                <div style="padding: 1.5rem; flex:1; display:flex; flex-direction: column;">
                    <h3 style="font-size: 1.1rem; margin-bottom: 0.5rem; text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">${prop.title}</h3>
                    <p class="text-secondary" style="font-size: 0.85rem; margin-bottom: 1rem;"><i class="icon">📍</i> ${prop.city}, ${prop.state}</p>
                    <div style="margin-top: auto; padding-top: 1rem; border-top: 1px solid var(--border-color);">
                        <div style="font-size: 1.25rem; font-weight: 700; color: var(--accent-gold); margin-bottom: 1rem;">${formatPrice}</div>
                        ${actionBtn}
                    </div>
                </div>
            </div>
        `;
    }
};

// Bind Routes
window.Router.add('sell-property', {
    requiresAuth: true,
    requiresRole: 'User',
    render: function () {
        window.PropertyViews.renderSellForm(document.getElementById('main-content'));
    }
});

window.Router.add('marketplace', {
    requiresAuth: true,
    requiresRole: 'User',
    render: function () {
        window.PropertyViews.renderMarketplace(document.getElementById('main-content'));
    }
});
