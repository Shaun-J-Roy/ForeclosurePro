/**
 * auth.js - Authentication & User Registration Module
 */

window.Auth = {
    register: async function (name, email, password) {
        if (!name || !email || !password) {
            return { success: false, message: 'All fields are required.' };
        }

        if (!email.includes('@') || !email.includes('.')) {
            return { success: false, message: 'Invalid email format.' };
        }

        if (password.length < 6) {
            return { success: false, message: 'Password must be at least 6 characters.' };
        }

        try {
            await window.API.post('/auth/register', { name, email, password });
            return { success: true, message: 'Registration successful. You can now login.' };
        } catch (error) {
            return { success: false, message: error.message || 'Registration failed.' };
        }
    },

    login: async function (email, password) {
        try {
            const data = await window.API.post('/auth/login', { email, password });

            window.AppState.set('authToken', data.token);
            window.AppState.set('currentUser', data.user);

            localStorage.setItem('authToken', data.token);
            localStorage.setItem('currentUser', JSON.stringify(data.user));

            window.AppEvents.emit('routeChanged', window.location.hash.substring(1));
            const nextRoute = data.user.role === 'Admin' ? 'admin-dashboard' : 'dashboard';
            window.Router.navigate(nextRoute);

            return { success: true };
        } catch (error) {
            return { success: false, message: error.message || 'Invalid email or password.' };
        }
    },

    logout: function () {
        window.AppState.set('currentUser', null);
        window.AppState.set('authToken', null);
        localStorage.removeItem('authToken');
        localStorage.removeItem('currentUser');
        window.Router.navigate('login');
    }
};

// ==========================================
// Auth UI Rendering & Event Bindings
// ==========================================

window.AuthViews = {
    renderLogin: function (container) {
        container.innerHTML = `
            <div class="auth-wrapper">
                <div class="card auth-card">
                    <div class="auth-header">
                        <h1>ForeclosurePro</h1>
                        <p>Welcome back! Please login to your account.</p>
                    </div>
                    <form id="login-form">
                        <div id="login-error" class="text-danger" style="margin-bottom: 1rem; display: none; color: var(--danger); font-size: 0.9rem;"></div>
                        
                        <div class="form-group">
                            <label for="login-email">Email Address</label>
                            <input type="email" id="login-email" class="form-control" placeholder="Enter your email" required autofocus>
                        </div>
                        
                        <div class="form-group">
                            <label for="login-password">Password</label>
                            <input type="password" id="login-password" class="form-control" placeholder="Enter your password" required>
                        </div>
                        
                        <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">Sign In</button>
                    </form>
                    
                    <div style="text-align: center; margin-top: 1.5rem; font-size: 0.9rem; color: var(--text-secondary);">
                        Don't have an account? <a href="#register" style="color: var(--accent-gold);">Register here</a>
                    </div>
                    
                    <div style="margin-top:2rem; padding: 1rem; background: rgba(0,0,0,0.2); border-radius: 8px; font-size:0.8rem; color: var(--text-muted);">
                        <strong>Test Accounts:</strong><br>
                        Admin: admin@foreclosurepro.com / admin123<br>
                        (Register a new account to test User features)
                    </div>
                </div>
            </div>
        `;

        // Bind events
        document.getElementById('login-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const pass = document.getElementById('login-password').value;
            const errDiv = document.getElementById('login-error');

            const btn = e.target.querySelector('button[type="submit"]');
            const originalText = btn.innerText;
            btn.innerText = 'Signing In...';
            btn.disabled = true;

            const result = await window.Auth.login(email, pass);
            if (!result.success) {
                errDiv.textContent = result.message;
                errDiv.style.display = 'block';
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    },

    renderRegister: function (container) {
        container.innerHTML = `
            <div class="auth-wrapper">
                <div class="card auth-card">
                    <div class="auth-header">
                        <h1>Create Account</h1>
                        <p>Join the enterprise marketplace.</p>
                    </div>
                    <form id="register-form">
                        <div id="register-msg" style="margin-bottom: 1rem; display: none; font-size: 0.9rem;"></div>
                        
                        <div class="form-group">
                            <label for="reg-name">Full Name</label>
                            <input type="text" id="reg-name" class="form-control" placeholder="John Doe" required autofocus>
                        </div>

                        <div class="form-group">
                            <label for="reg-email">Email Address</label>
                            <input type="email" id="reg-email" class="form-control" placeholder="john@example.com" required>
                        </div>
                        
                        <div class="form-group">
                            <label for="reg-password">Password</label>
                            <input type="password" id="reg-password" class="form-control" placeholder="Minimum 6 characters" required>
                        </div>
                        
                        <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">Register</button>
                    </form>
                    
                    <div style="text-align: center; margin-top: 1.5rem; font-size: 0.9rem; color: var(--text-secondary);">
                        Already have an account? <a href="#login" style="color: var(--accent-gold);">Sign in</a>
                    </div>
                </div>
            </div>
        `;

        // Bind events
        document.getElementById('register-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('reg-name').value;
            const email = document.getElementById('reg-email').value;
            const pass = document.getElementById('reg-password').value;
            const msgDiv = document.getElementById('register-msg');

            const btn = e.target.querySelector('button[type="submit"]');
            const originalText = btn.innerText;
            btn.innerText = 'Registering...';
            btn.disabled = true;

            const result = await window.Auth.register(name, email, pass);

            if (result.success) {
                msgDiv.textContent = result.message;
                msgDiv.style.color = 'var(--success)';
                msgDiv.style.display = 'block';
                document.getElementById('register-form').reset();
                setTimeout(() => window.Router.navigate('login'), 2000);
            } else {
                msgDiv.textContent = result.message;
                msgDiv.style.color = 'var(--danger)';
                msgDiv.style.display = 'block';
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }
};

// Bind to router
window.Router.add('login', {
    requiresAuth: false,
    render: function () {
        window.AuthViews.renderLogin(document.getElementById('main-content'));
    }
});

window.Router.add('register', {
    requiresAuth: false,
    render: function () {
        window.AuthViews.renderRegister(document.getElementById('main-content'));
    }
});
