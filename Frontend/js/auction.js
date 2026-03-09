/**
 * auction.js - Core Auction Engine and Views connected to API
 */

window.AuctionEngine = {
    getBidsForAuction: async function (auctionId) {
        try {
            return await window.API.get(`/auctions/${auctionId}/bids`);
        } catch (e) { console.error(e); return []; }
    },

    placeBid: async function (auctionId, amount) {
        try {
            await window.API.post('/auctions/bid', { auctionId, amount });
            return { success: true, message: 'Bid placed successfully!' };
        } catch (error) {
            return { success: false, message: error.message || 'Bid failed.' };
        }
    },

    getTimeRemaining: function (endtime) {
        const total = Date.parse(endtime) - Date.parse(new Date());
        if (total <= 0) {
            return { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
        }
        const seconds = Math.floor((total / 1000) % 60);
        const minutes = Math.floor((total / 1000 / 60) % 60);
        const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
        const days = Math.floor(total / (1000 * 60 * 60 * 24));

        return { total, days, hours, minutes, seconds };
    }
};

window.AuctionViews = {
    timerIntervals: {}, // Keep track of active timers to clear them

    clearTimers: function () {
        Object.values(this.timerIntervals).forEach(clearInterval);
        this.timerIntervals = {};
    },

    renderAuctionList: async function (container) {
        this.clearTimers();

        container.innerHTML = `
            <div>
                <h2 style="margin-bottom:1.5rem; color:var(--accent-gold);">Live Auction House</h2>
                <div id="auction-grid"><div class="temp-view">Loading auctions...</div></div>
            </div>
        `;

        try {
            const [auctions, properties] = await Promise.all([
                window.API.get('/auctions'),
                window.API.get('/properties')
            ]);

            const activeAuctions = auctions.filter(a => !a.isClosed && new Date(a.endTime) > new Date());

            // Map property details
            const displayData = activeAuctions.map(a => {
                const p = properties.find(prop => prop.id === a.propertyId) || {};
                return {
                    ...a,
                    city: p.city || 'Unknown',
                    state: p.state || ''
                };
            });

            const grid = document.getElementById('auction-grid');
            if (displayData.length === 0) {
                grid.innerHTML = `<div class="temp-view" style="width: 100%;">No active auctions found at the moment.</div>`;
            } else {
                grid.innerHTML = `<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 1.5rem;">
                    ${displayData.map(d => this._buildAuctionCard(d)).join('')}
                </div>`;

                displayData.forEach(d => {
                    this._startCountdown(d.id, d.endTime, `timer-${d.id}`);
                });
            }
        } catch (e) {
            console.error(e);
            document.getElementById('auction-grid').innerHTML = `<div class="temp-view">Error loading auctions.</div>`;
        }
    },

    _buildAuctionCard: function (auction) {
        const displayPrice = auction.currentHighestBid > 0 ? auction.currentHighestBid : auction.reservePrice;
        const formatPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(displayPrice);
        const placeholderImg = "https://via.placeholder.com/400x250/1e1e1e/c49b3f?text=Auction";

        return `
            <div class="card" style="padding: 0; overflow: hidden; display: flex; flex-direction: column;">
                <div style="height: 200px; background-image: url('${placeholderImg}'); background-size: cover; background-position: center; position:relative;">
                    <div id="timer-${auction.id}" style="position: absolute; bottom:0; left:0; width:100%; background: rgba(0,0,0,0.75); color:var(--accent-gold); text-align:center; padding: 0.5rem; font-family: monospace; font-size: 1.2rem; font-weight:700;">
                        Loading...
                    </div>
                </div>
                <div style="padding: 1.5rem; flex:1; display:flex; flex-direction: column;">
                    <h3 style="font-size: 1.1rem; margin-bottom: 0.5rem;">${auction.propertyTitle}</h3>
                    <p class="text-secondary" style="font-size: 0.85rem; margin-bottom: 1rem;"><i class="icon">📍</i> ${auction.city}, ${auction.state}</p>
                    <div style="margin-top: auto; padding-top: 1rem; border-top: 1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <div style="font-size: 0.8rem; color:var(--text-secondary);">Current Bid</div>
                            <div style="font-size: 1.25rem; font-weight: 700; color: white;">${formatPrice}</div>
                        </div>
                        <button class="btn btn-primary" onclick="window.Router.navigate('auction-detail/${auction.id}')">View Details</button>
                    </div>
                </div>
            </div>
        `;
    },

    renderAuctionDetail: async function (container, propertyOrAuctionId) {
        this.clearTimers();

        container.innerHTML = `<div class="temp-view">Loading auction details...</div>`;

        try {
            const auctions = await window.API.get('/auctions');
            const auction = auctions.find(a => a.id === propertyOrAuctionId || a.propertyId === propertyOrAuctionId);

            if (!auction) {
                container.innerHTML = `<div class="temp-view">Auction not found.</div>`;
                return;
            }

            const property = await window.API.get(`/properties/${auction.propertyId}`);
            const bids = await window.AuctionEngine.getBidsForAuction(auction.id);

            const highestBid = auction.currentHighestBid;
            const requiredAmount = highestBid === 0 ? auction.reservePrice : highestBid + auction.minIncrement;
            const isEnded = new Date() > new Date(auction.endTime) || auction.isClosed;

            const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

            container.innerHTML = `
                <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 2rem;">
                    <!-- Left: Details -->
                    <div>
                        <div class="card" style="margin-bottom: 1.5rem;">
                            <h2 style="color:var(--accent-gold); margin-bottom: 0.5rem;">${property.title}</h2>
                            <p class="text-secondary" style="margin-bottom: 1rem;">${property.address}, ${property.city}, ${property.state}</p>
                            <hr style="border:0; border-top:1px solid var(--border-color); margin: 1.5rem 0;">
                            <h4>Description</h4>
                            <p style="color: var(--text-secondary); line-height: 1.6; margin-top:0.5rem;">${property.description}</p>
                        </div>

                        <div class="card">
                            <h4 style="margin-bottom: 1rem;">Bid History (${bids.length} bids)</h4>
                            <div style="max-height: 300px; overflow-y: auto;">
                                ${bids.length === 0 ? '<p class="text-secondary">No bids placed yet.</p>' : ''}
                                <ul style="border: 1px solid var(--border-color); border-radius: var(--radius-md); border-bottom: none;">
                                    ${bids.map((b, i) => `
                                        <li style="padding: 1rem; border-bottom: 1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
                                            <div>
                                                <span style="font-weight:600;">${b.userName}</span>
                                                <div style="font-size:0.8rem; color:var(--text-secondary);">${new Date(b.timestamp).toLocaleString()}</div>
                                            </div>
                                            <div style="font-size:1.1rem; font-weight:700; color: ${i === 0 ? 'var(--success)' : 'white'};">
                                                ${formatCurrency(b.amount)}
                                            </div>
                                        </li>
                                    `).join('')}
                                </ul>
                            </div>
                        </div>
                    </div>

                    <!-- Right: Bidding Console -->
                    <div>
                        <div class="card" style="position: sticky; top: 2rem; border-top: 4px solid var(--accent-gold);">
                            <div style="text-align:center; padding-bottom: 1.5rem; border-bottom: 1px solid var(--border-color); margin-bottom:1.5rem;">
                                <div style="font-size: 0.9rem; color: var(--text-secondary); text-transform:uppercase; letter-spacing:1px; margin-bottom:0.5rem;">Time Remaining</div>
                                <div id="detail-timer-${auction.id}" style="font-family: monospace; font-size: 2rem; font-weight: 700; color: var(--accent-gold);">
                                    --:--:--
                                </div>
                            </div>

                            <div style="display:flex; justify-content:space-between; margin-bottom: 1rem;">
                                <span class="text-secondary">Current Bid:</span>
                                <span style="font-size: 1.25rem; font-weight:700;">${formatCurrency(highestBid > 0 ? highestBid : auction.reservePrice)}</span>
                            </div>
                            <div style="display:flex; justify-content:space-between; margin-bottom: 2rem; font-size:0.9rem;">
                                <span class="text-secondary">Min Increment:</span>
                                <span>${formatCurrency(auction.minIncrement)}</span>
                            </div>

                            <form id="bid-form">
                                <div id="bid-msg" style="margin-bottom: 1rem; display: none; font-size: 0.9rem;"></div>
                                
                                <div class="form-group">
                                    <label>Your Bid Amount ($)</label>
                                    <input type="number" id="bid-amount" class="form-control" style="font-size: 1.25rem; font-family:monospace;" required min="${requiredAmount}" value="${requiredAmount}" ${isEnded ? 'disabled' : ''}>
                                </div>
                                
                                <button type="submit" class="btn btn-primary" style="width: 100%; font-size:1.1rem;" ${isEnded ? 'disabled' : ''}>
                                    ${isEnded ? 'Auction Ended' : 'Place Bid'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            `;

            this._startCountdown(auction.id, auction.endTime, `detail-timer-${auction.id}`);

            const form = document.getElementById('bid-form');
            if (form) {
                form.addEventListener('submit', async (e) => {
                    e.preventDefault();

                    const btn = document.querySelector('#bid-form button[type="submit"]');
                    btn.disabled = true;
                    btn.innerText = "Placing Bid...";

                    const amt = parseFloat(document.getElementById('bid-amount').value);
                    const msgDiv = document.getElementById('bid-msg');

                    const result = await window.AuctionEngine.placeBid(auction.id, amt);

                    if (result.success) {
                        msgDiv.textContent = result.message;
                        msgDiv.style.color = 'var(--success)';
                        msgDiv.style.display = 'block';
                        // Re-render
                        setTimeout(() => this.renderAuctionDetail(container, auction.id), 1000);
                    } else {
                        msgDiv.textContent = result.message;
                        msgDiv.style.color = 'var(--danger)';
                        msgDiv.style.display = 'block';
                        btn.disabled = false;
                        btn.innerText = "Place Bid";
                    }
                });
            }
        } catch (e) {
            console.error(e);
            container.innerHTML = `<div class="temp-view">Error loading auction details.</div>`;
        }
    },

    _startCountdown: function (auctionId, endDateStr, elementId) {
        const updateTimer = () => {
            const el = document.getElementById(elementId);
            if (!el) return; // element removed from DOM

            const t = window.AuctionEngine.getTimeRemaining(endDateStr);
            if (t.total <= 0) {
                el.innerHTML = "ENDED";
                clearInterval(this.timerIntervals[elementId]);
            } else {
                el.innerHTML = `${t.days}d ${('0' + t.hours).slice(-2)}h ${('0' + t.minutes).slice(-2)}m ${('0' + t.seconds).slice(-2)}s`;
            }
        };

        updateTimer();
        this.timerIntervals[elementId] = setInterval(updateTimer, 1000);
    }
};

window.Router.add('auction-house', {
    requiresAuth: true,
    requiresRole: 'User',
    render: function () {
        window.AuctionViews.renderAuctionList(document.getElementById('main-content'));
    }
});

const originalRouteHandler = window.Router.handleRouting.bind(window.Router);
window.Router.handleRouting = function () {
    let hash = window.location.hash.substring(1);
    if (hash.startsWith('auction-detail/')) {
        const parts = hash.split('/');
        const id = parts[1];

        // Authorization check logic copied from router internally since we're hijacking
        const user = window.AppState ? window.AppState.get('currentUser') : JSON.parse(localStorage.getItem('currentUser'));
        if (!user || user.role !== 'User') {
            window.Router.navigate(user && user.role === 'Admin' ? 'admin-dashboard' : 'login');
            return;
        }

        const container = document.getElementById('main-content');
        if (container) container.innerHTML = '';
        console.log(`Routing to dynamic: ${hash}`);
        window.AuctionViews.renderAuctionDetail(container, id);

        window.AppEvents.emit('routeChanged', hash);
    } else {
        originalRouteHandler();
    }
};
