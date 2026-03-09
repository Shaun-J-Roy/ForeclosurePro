/**
 * app.js - Centralized State Management & App Initialization
 */

const STORAGE_KEY = 'ForeclosurePro_AppState';

// Initial default state
const defaultState = {
  currentUser: null, // null means not logged in
  users: [
    // Pre-populate an admin user for V1
    {
      id: 'admin_1',
      name: 'System Admin',
      email: 'admin@foreclosurepro.com',
      passwordHash: 'admin123', // Simulated hash
      role: 'Admin'
    }
  ],
  properties: [
    {
      id: 'prop_demo_1',
      sellerId: 'user_b',
      sellerName: 'Bob Seller',
      title: 'Modern Waterfront Foreclosure',
      description: 'Luxury 4-bed waterfront property.',
      address: '123 Ocean Dr',
      city: 'Miami',
      state: 'FL',
      type: 'Auction',
      basePrice: 500000,
      status: 'Live',
      createdAt: new Date().toISOString(),
      auctionStartDate: new Date().toISOString(),
      auctionEndDate: new Date(Date.now() + 86400000 * 2).toISOString(), // + 2 days
      reservePrice: 650000,
      minimumIncrement: 5000,
      images: []
    },
    {
      id: 'prop_demo_2',
      sellerId: 'user_b',
      sellerName: 'Bob Seller',
      title: 'Downtown Penthouse',
      description: 'Bank-owned penthouse in the heart of the city.',
      address: '450 Sky Tower Ln',
      city: 'New York',
      state: 'NY',
      type: 'Fixed Price',
      basePrice: 1200000,
      status: 'Live',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      images: []
    }
  ],
  bids: [],
  payments: [],
  notifications: []
};

// Global AppState object mapping to localStorage
window.AppState = {

  // Load state from localStorage on startup
  init: function () {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsedState = JSON.parse(stored);

        // Merge stored state with default state to ensure all keys exist (e.g., if we added new state keys later)
        this.data = { ...defaultState, ...parsedState };

      } catch (e) {
        console.error("Failed to parse stored AppState. Resetting to defaults.", e);
        this.data = JSON.parse(JSON.stringify(defaultState));
      }
    } else {
      this.data = JSON.parse(JSON.stringify(defaultState));
    }

    // Ensure the hardcoded admin always exists
    const adminExists = this.data.users.find(u => u.id === 'admin_1');
    if (!adminExists) {
      this.data.users.push(defaultState.users[0]);
    }

    this.save();
    console.log("AppState Initialized:", this.data);
  },

  // Save current state data to localStorage
  save: function () {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  },

  // Generic getter
  get: function (key) {
    return this.data[key];
  },

  // Generic setter
  set: function (key, value) {
    this.data[key] = value;
    this.save();
  },

  // Add item to array property
  add: function (key, item) {
    if (Array.isArray(this.data[key])) {
      this.data[key].push(item);
      this.save();
    }
  },

  // Update item in array property by ID
  update: function (key, id, updatedItem) {
    if (Array.isArray(this.data[key])) {
      const index = this.data[key].findIndex(item => item.id === id);
      if (index !== -1) {
        this.data[key][index] = { ...this.data[key][index], ...updatedItem };
        this.save();
      }
    }
  },

  // Clear state (e.g. for reset testing)
  clearAll: function () {
    localStorage.removeItem(STORAGE_KEY);
    this.data = JSON.parse(JSON.stringify(defaultState));
    this.save();
  }
};

// Initialize state immediately when script loads
window.AppState.init();

// Simple event emitter for decouple component communication
window.AppEvents = {
  events: {},
  on: function (eventName, fn) {
    this.events[eventName] = this.events[eventName] || [];
    this.events[eventName].push(fn);
  },
  off: function (eventName, fn) {
    if (this.events[eventName]) {
      for (let i = 0; i < this.events[eventName].length; i++) {
        if (this.events[eventName][i] === fn) {
          this.events[eventName].splice(i, 1);
          break;
        }
      };
    }
  },
  emit: function (eventName, data) {
    if (this.events[eventName]) {
      this.events[eventName].forEach(function (fn) {
        fn(data);
      });
    }
  }
};
