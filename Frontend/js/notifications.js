window.Notifications = {
    getForCurrentUser: async function () {
        try {
            return await window.API.get('/notifications');
        } catch (e) {
            console.error(e);
            return [];
        }
    },

    markRead: async function (id) {
        try {
            await window.API.put(`/notifications/${id}/read`);
            window.AppEvents.emit('notificationsUpdated');
        } catch (e) {
            console.error(e);
        }
    },

    markAllRead: async function () {
        const notifs = await this.getForCurrentUser();
        for (let n of notifs.filter(notif => !notif.isRead)) {
            await this.markRead(n.id);
        }
    }
};

window.NotificationViews = {
    init: function () {
        this.bindEvents();
        setTimeout(() => this.updateBadge(), 500);

        if (!document.getElementById('notif-dropdown')) {
            const dropdown = document.createElement('div');
            dropdown.id = 'notif-dropdown';
            dropdown.style.cssText = `
                display: none; position: absolute; top: 60px; right: 2rem; width: 350px; 
                background: var(--bg-surface); border: 1px solid var(--border-color); 
                border-radius: var(--radius-md); box-shadow: var(--shadow-hover); z-index: 100;
                max-height: 400px; display: flex; flex-direction: column;
            `;
            dropdown.style.display = 'none';
            document.body.appendChild(dropdown);

            const bellBtn = document.getElementById('btn-notifications');
            if (bellBtn) {
                bellBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.toggleDropdown();
                });
            }

            document.addEventListener('click', (e) => {
                if (!dropdown.contains(e.target) && e.target.closest('#btn-notifications') === null) {
                    dropdown.style.display = 'none';
                }
            });
        }
    },

    bindEvents: function () {
        window.AppEvents.on('notificationReceived', () => {
            this.updateBadge();
        });

        window.AppEvents.on('notificationsUpdated', () => {
            this.updateBadge();
            if (document.getElementById('notif-dropdown')?.style.display === 'flex') {
                this.renderDropdownContent();
            }
        });

        window.AppEvents.on('routeChanged', () => {
            this.updateBadge();
        });
    },

    updateBadge: async function () {
        const bdg = document.getElementById('notification-count');
        if (!bdg) return;

        const notifs = await window.Notifications.getForCurrentUser();
        const unread = notifs.filter(n => !n.isRead).length;

        if (unread > 0) {
            bdg.style.display = 'block';
            bdg.innerText = unread > 9 ? '9+' : unread;
        } else {
            bdg.style.display = 'none';
        }
    },

    toggleDropdown: function () {
        const dd = document.getElementById('notif-dropdown');
        if (dd.style.display === 'none') {
            this.renderDropdownContent();
            dd.style.display = 'flex';
        } else {
            dd.style.display = 'none';
        }
    },

    renderDropdownContent: async function () {
        const dd = document.getElementById('notif-dropdown');
        const notifs = await window.Notifications.getForCurrentUser();

        let header = `
            <div style="padding: 1rem; border-bottom: 1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
                <h4 style="margin:0;">Notifications</h4>
                ${notifs.filter(n => !n.isRead).length > 0 ? `<button class="btn btn-outline" style="padding: 0.2rem 0.5rem; font-size:0.75rem;" onclick="window.Notifications.markAllRead()">Mark all read</button>` : ''}
            </div>
        `;

        let list = '';
        if (notifs.length === 0) {
            list = `<div style="padding: 2rem; text-align:center; color: var(--text-secondary);">No notifications.</div>`;
        } else {
            list = `<div style="overflow-y:auto; flex:1; max-height: 300px;">
                ${notifs.map(n => `
                    <div style="padding: 1rem; border-bottom: 1px solid var(--border-color); cursor:pointer; background: ${n.isRead ? 'transparent' : 'rgba(196, 155, 63, 0.05)'};" onclick="window.Notifications.markRead('${n.id}')">
                        <div style="color: var(--text-secondary); font-size:0.8rem; margin-bottom: 0.5rem;">${n.message}</div>
                        <div style="color: var(--text-muted); font-size:0.75rem;">${new Date(n.createdAt).toLocaleString()}</div>
                    </div>
                `).join('')}
            </div>`;
        }

        dd.innerHTML = header + list;
    }
};

window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        const user = window.AppState ? window.AppState.get('currentUser') : JSON.parse(localStorage.getItem('currentUser'));
        if (user) window.NotificationViews.init();
    }, 500);
});
