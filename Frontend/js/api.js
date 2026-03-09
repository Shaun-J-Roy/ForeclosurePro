const API_BASE_URL = 'http://localhost:5035/api';

window.API = {
    // Basic Fetch Wrapper
    async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;

        let headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        // Get token from AppState or localStorage fallback
        const appStateToken = window.AppState ? window.AppState.get('authToken') : null;
        const token = appStateToken || localStorage.getItem('authToken');

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const config = {
            ...options,
            headers
        };

        try {
            const response = await fetch(url, config);

            // Handle 401 Unauthorized
            if (response.status === 401) {
                if (window.Auth) window.Auth.logout();
                throw new Error('Unauthorized');
            }

            // Status 204 No Content
            if (response.status === 204) {
                return null;
            }

            const isJson = response.headers.get('content-type')?.includes('application/json');
            const data = isJson ? await response.json() : await response.text();

            if (!response.ok) {
                throw new Error(data.message || data || response.statusText);
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    },

    post(endpoint, body) {
        return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) });
    },

    put(endpoint, body) {
        return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) });
    },

    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
};
