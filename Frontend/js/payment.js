window.Payment = {
    processPayment: async function (propertyId, amount, details = {}) {
        if (!details.cardNumber || details.cardNumber.length < 15) {
            return { success: false, message: 'Invalid card number.' };
        }
        try {
            const payment = await window.API.post('/payments/process', { propertyId, amount });
            return { success: true, transactionId: payment.id };
        } catch (error) {
            return { success: false, message: error.message || 'Payment failed.' };
        }
    },

    getUserActivity: async function () {
        const user = window.AppState ? window.AppState.get('currentUser') : JSON.parse(localStorage.getItem('currentUser'));
        if (!user) return null;

        try {
            const [payments, properties] = await Promise.all([
                window.API.get('/payments'),
                window.API.get('/properties')
            ]);

            const myListings = properties.filter(p => p.ownerId === user.id);

            const myPurchases = payments.map(pay => {
                const prop = properties.find(p => p.id === pay.propertyId);
                return {
                    title: prop ? prop.title : 'Unknown Property',
                    soldPrice: pay.amount,
                    status: pay.status
                };
            });

            return {
                myListings: myListings,
                myBids: [],
                myPurchases: myPurchases,
                myPayments: payments
            };
        } catch (e) {
            console.error(e);
            return { myListings: [], myBids: [], myPurchases: [], myPayments: [] };
        }
    }
};

window.ActivityViews = {
    renderMyActivity: async function (container) {
        container.innerHTML = `<div class="temp-view">Loading activity...</div>`;
        const activity = await window.Payment.getUserActivity();
        if (!activity) return;

        const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

        container.innerHTML = `
            <h2 style="margin-bottom: 2rem; color:var(--accent-gold);">My Activity Dashboard</h2>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem;">
                <!-- Purchases & Payments -->
                <div>
                    <div class="card" style="margin-bottom: 2rem;">
                        <h3 style="margin-bottom: 1rem;"><i class="icon">💼</i> My Purchases</h3>
                        ${activity.myPurchases.length === 0 ? '<p class="text-secondary">No properties purchased yet.</p>' : ''}
                        <ul style="list-style:none;">
                            ${activity.myPurchases.map(p => `
                                <li style="padding: 1rem; border: 1px solid var(--border-color); border-radius:var(--radius-md); margin-bottom: 0.5rem;">
                                    <strong>${p.title}</strong><br>
                                    <span class="text-secondary" style="font-size:0.85rem;">Bought for ${formatCurrency(p.soldPrice)}</span>
                                </li>
                            `).join('')}
                        </ul>
                    </div>

                    <div class="card">
                        <h3 style="margin-bottom: 1rem;"><i class="icon">💳</i> Billing History</h3>
                        ${activity.myPayments.length === 0 ? '<p class="text-secondary">No recorded payments.</p>' : ''}
                        <table style="width:100%; text-align:left; border-collapse: collapse; font-size: 0.9rem;">
                            <thead>
                                <tr style="border-bottom: 1px solid var(--border-color);">
                                    <th style="padding: 0.5rem 0;">Date</th>
                                    <th>Txn ID</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${activity.myPayments.map(p => `
                                    <tr style="border-bottom: 1px solid var(--border-color);">
                                        <td style="padding: 0.75rem 0;">${new Date(p.createdAt).toLocaleDateString()}</td>
                                        <td class="text-secondary" style="font-size:0.7rem;">${p.id}</td>
                                        <td style="font-weight:600;">${formatCurrency(p.amount)}</td>
                                        <td style="color:var(--success);">${p.status}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Listings -->
                <div>
                    <div class="card" style="margin-bottom: 2rem;">
                        <h3 style="margin-bottom: 1rem;"><i class="icon">🏠</i> My Listings</h3>
                        ${activity.myListings.length === 0 ? '<p class="text-secondary">You haven\'t listed any properties.</p>' : ''}
                        <ul style="list-style:none;">
                            ${activity.myListings.map(p => `
                                <li style="padding: 1rem; border: 1px solid var(--border-color); border-radius:var(--radius-md); margin-bottom: 0.5rem; display:flex; justify-content:space-between; align-items:center;">
                                    <div>
                                        <strong>${p.title}</strong><br>
                                        <span class="text-secondary" style="font-size:0.85rem;">Status: ${p.status}</span>
                                    </div>
                                    <div style="font-weight:600; color:var(--accent-gold);">${formatCurrency(p.basePrice)}</div>
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                </div>
            </div>
        `;
    },

    renderCheckout: async function (container, propertyId) {
        container.innerHTML = `<div class="temp-view">Loading checkout details...</div>`;

        try {
            const property = await window.API.get(`/properties/${propertyId}`);

            if (!property || property.status === 'Sold') {
                container.innerHTML = `<div class="temp-view">Property unavailable for purchase.</div>`;
                return;
            }

            const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

            container.innerHTML = `
                <div style="max-width: 600px; margin: 0 auto;">
                    <h2 style="text-align:center; margin-bottom: 2rem; color:var(--accent-gold);">Secure Checkout</h2>
                    
                    <div class="card" style="margin-bottom: 2rem; background:rgba(196, 155, 63, 0.05); border-color:var(--accent-gold);">
                        <h4 style="margin-bottom: 0.5rem;">Order Summary</h4>
                        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px dashed var(--border-color); padding-bottom: 1rem; margin-bottom: 1rem;">
                            <div>
                                <strong>${property.title}</strong><br>
                                <span class="text-secondary" style="font-size:0.9rem;">${property.address}, ${property.city}</span>
                            </div>
                        </div>
                        <div style="display:flex; justify-content:space-between; font-size: 1.25rem; font-weight:700;">
                            <span>Total:</span>
                            <span>${formatCurrency(property.basePrice)}</span>
                        </div>
                    </div>

                    <div class="card">
                        <form id="payment-form">
                            <div id="pay-msg" style="margin-bottom: 1rem; display: none; font-size: 0.9rem;"></div>
                            
                            <div class="form-group">
                                <label>Cardholder Name</label>
                                <input type="text" class="form-control" placeholder="Name on card" required>
                            </div>
                            
                            <div class="form-group">
                                <label>Card Number</label>
                                <input type="text" id="cc-num" class="form-control" placeholder="XXXX XXXX XXXX XXXX" required>
                            </div>

                            <div style="display:flex; gap:1rem;">
                                <div class="form-group" style="flex:1;">
                                    <label>Expiry Date</label>
                                    <input type="text" class="form-control" placeholder="MM/YY" required>
                                </div>
                                <div class="form-group" style="flex:1;">
                                    <label>CVC</label>
                                    <input type="text" class="form-control" placeholder="123" required>
                                </div>
                            </div>

                            <button type="submit" class="btn btn-primary" style="width:100%; margin-top:1rem; font-size:1.1rem; padding: 0.75rem;">
                                Confirm Payment
                            </button>
                        </form>
                    </div>
                </div>
            `;

            document.getElementById('payment-form').addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = e.target.querySelector('button');
                btn.disabled = true;
                btn.innerText = "Processing...";

                const msgDiv = document.getElementById('pay-msg');
                const cc = document.getElementById('cc-num').value;

                const rs = await window.Payment.processPayment(propertyId, property.basePrice, { cardNumber: cc });
                if (rs.success) {
                    msgDiv.textContent = `Payment Successful! Transaction ID: ${rs.transactionId}`;
                    msgDiv.style.color = 'var(--success)';
                    msgDiv.style.display = 'block';
                    btn.innerText = "Success";
                    setTimeout(() => window.Router.navigate('activity'), 2000);
                } else {
                    msgDiv.textContent = rs.message;
                    msgDiv.style.color = 'var(--danger)';
                    msgDiv.style.display = 'block';
                    btn.disabled = false;
                    btn.innerText = "Confirm Payment";
                }
            });
        } catch (e) {
            container.innerHTML = `<div class="temp-view">Error loading checkout details.</div>`;
        }
    }
};

window.Router.add('activity', {
    requiresAuth: true,
    requiresRole: 'User',
    render: function () {
        window.ActivityViews.renderMyActivity(document.getElementById('main-content'));
    }
});

const origPaymentRouter = window.Router.handleRouting.bind(window.Router);
window.Router.handleRouting = function () {
    let hash = window.location.hash.substring(1);

    if (hash.startsWith('checkout/')) {
        const parts = hash.split('/');
        const id = parts[1];

        const user = window.AppState ? window.AppState.get('currentUser') : JSON.parse(localStorage.getItem('currentUser'));
        if (!user || user.role !== 'User') {
            window.Router.navigate('login');
            return;
        }

        const container = document.getElementById('main-content');
        if (container) container.innerHTML = '';
        window.ActivityViews.renderCheckout(container, id);
        window.AppEvents.emit('routeChanged', hash);
        return;
    }

    origPaymentRouter();
};
