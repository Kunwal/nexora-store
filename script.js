/* ================================================================
   TABLE OF CONTENTS
   ================================================================
   1.  CONFIGURATION
   2.  DOM CACHE
   3.  UTILITY FUNCTIONS
   4.  THEME MANAGEMENT
   5.  NAVBAR
   6.  AUTHENTICATION (Login/Signup)
   7.  CART SYSTEM
   8.  CHECKOUT SYSTEM
   9.  PRODUCTS
   10. FILTER & SEARCH
   11. WISHLIST
   12. NEWSLETTER
   13. MODALS
   14. INITIALIZATION
   ================================================================ */

/* ================================================================
   1. CONFIGURATION
   ================================================================ */
const CONFIG = {
    APP_NAME: 'Nexora Store',
    STORAGE_KEYS: {
        THEME: 'nexora_theme',
        USER: 'nexora_user',
        CART: 'nexora_cart',
        ORDERS: 'nexora_orders',
        PRODUCTS: 'nexora_products'
    },
    SELECTORS: {
        CARD: '.card',
        PRODUCT_GRID: '#productGrid',
        CART_ITEMS: '#cartItems',
        CART_TOTAL: '#cartTotal',
        CART_COUNT: '#cart-count'
    },
    ANIMATION_DURATION: 300
};

/* ================================================================
   2. DOM CACHE
   ================================================================ */
const DOM = {
    // Navigation
    navbar: document.querySelector('.navbar'),
    menu: document.getElementById('menu'),
    hamburger: document.getElementById('hamburger'),
    themeIcon: document.getElementById('themeIcon'),

    // Buttons
    shopBtn: document.getElementById('shopBtn'),
    exploreBtn: document.getElementById('exploreBtn'),

    // Search
    searchInput: document.getElementById('search'),

    // Cart
    cartSidebar: document.getElementById('cartSidebar'),
    cartItems: document.getElementById('cartItems'),
    cartTotal: document.getElementById('cartTotal'),
    cartCount: document.getElementById('cart-count'),
    openCart: document.getElementById('openCart'),
    closeCart: document.getElementById('closeCart'),

    // Modals
    loginModal: document.getElementById('loginModal'),
    loginBtn: document.getElementById('loginBtn'),
    closeLogin: document.getElementById('closeLogin'),
    loginForm: document.getElementById('loginForm'),
    signupForm: document.getElementById('signupForm'),
    showSignup: document.getElementById('showSignup'),
    showLogin: document.getElementById('showLogin'),

    // Auth Inputs
    loginEmail: document.getElementById('loginEmail'),
    loginPassword: document.getElementById('loginPassword'),
    signupName: document.getElementById('signupName'),
    signupEmail: document.getElementById('signupEmail'),
    signupPassword: document.getElementById('signupPassword'),

    // Auth Buttons
    loginUser: document.getElementById('loginUser'),
    signupUser: document.getElementById('signupUser'),

    // Checkout
    checkoutModal: document.getElementById('checkoutModal'),
    checkoutBtn: document.getElementById('checkoutBtn'),
    closeCheckout: document.getElementById('closeCheckout'),
    placeOrder: document.getElementById('placeOrder'),
    customerName: document.getElementById('customerName'),
    customerPhone: document.getElementById('customerPhone'),
    customerAddress: document.getElementById('customerAddress'),

    // Newsletter
    newsletterForm: document.getElementById('newsletterForm'),

    // Contact
    contactName: document.getElementById('contactName'),
    contactEmail: document.getElementById('contactEmail'),
    contactMessage: document.getElementById('contactMessage'),
    sendMessage: document.getElementById('sendMessage'),

    // Product Grid
    productGrid: document.getElementById('productGrid'),
    filterButtons: document.querySelectorAll('.filter-btn'),

    // Toast
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toastMessage')
};

/* ================================================================
   3. UTILITY FUNCTIONS
   ================================================================ */

/**
 * Show toast notification
 * @param {string} message - Message to display
 * @param {string} type - 'success', 'error', 'info'
 */
function showToast(message, type = 'success') {
    const { toast, toastMessage } = DOM;

    if (!toast) return;

    const iconMap = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        info: 'fa-info-circle'
    };

    const icon = iconMap[type] || iconMap.success;
    toastMessage.innerHTML = `<i class="fas ${icon}"></i> ${message}`;

    toast.classList.add('show');
    toast.style.borderColor = type === 'error' ? '#ff6b6b' : '#6c63ff';

    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

/**
 * Scroll to element smoothly
 * @param {string|HTMLElement} target - Element or selector
 */
function scrollToElement(target) {
    const element = typeof target === 'string' ? document.querySelector(target) : target;

    if (element) {
        element.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean}
 */
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Get data from localStorage
 * @param {string} key - Storage key
 * @param {*} defaultValue - Default value if not found
 * @returns {*}
 */
function getStorageData(key, defaultValue = null) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : defaultValue;
    } catch (error) {
        console.error(`Error reading ${key}:`, error);
        return defaultValue;
    }
}

/**
 * Save data to localStorage
 * @param {string} key - Storage key
 * @param {*} data - Data to save
 */
function setStorageData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
        console.error(`Error saving ${key}:`, error);
    }
}

/**
 * Generate unique ID
 * @returns {string}
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

/* ================================================================
   4. THEME MANAGEMENT
   ================================================================ */
const ThemeManager = {
    init() {
        const savedTheme = getStorageData(CONFIG.STORAGE_KEYS.THEME, 'light');
        this.setTheme(savedTheme);
        this.bindEvents();
    },

    setTheme(theme) {
        const isDark = theme === 'dark';
        document.body.classList.toggle('dark', isDark);

        if (DOM.themeIcon) {
            DOM.themeIcon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
        }

        setStorageData(CONFIG.STORAGE_KEYS.THEME, theme);
    },

    toggleTheme() {
        const isDark = document.body.classList.contains('dark');
        this.setTheme(isDark ? 'light' : 'dark');
    },

    bindEvents() {
        if (DOM.themeIcon) {
            DOM.themeIcon.addEventListener('click', () => this.toggleTheme());
        }
    }
};

/* ================================================================
   5. NAVBAR
   ================================================================ */
const NavbarManager = {
    init() {
        this.bindScrollShadow();
        this.bindHamburger();
        this.bindSmoothScroll();
        this.updateNavbarUser();
    },

    bindScrollShadow() {
        if (!DOM.navbar) return;

        window.addEventListener('scroll', () => {
            const isScrolled = window.scrollY > 50;
            DOM.navbar.style.boxShadow = isScrolled
                ? '0 10px 30px rgba(0, 0, 0, 0.15)'
                : '0 2px 20px rgba(0, 0, 0, 0.06)';
        });
    },

    bindHamburger() {
        if (!DOM.hamburger || !DOM.menu) return;

        DOM.hamburger.addEventListener('click', () => {
            DOM.menu.classList.toggle('active');
        });

        // Close menu on link click (mobile)
        DOM.menu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                DOM.menu.classList.remove('active');
            });
        });
    },

    bindSmoothScroll() {
        document.querySelectorAll('.menu a, .hero a[href^="#"]').forEach(link => {
            link.addEventListener('click', (e) => {
                const href = link.getAttribute('href');
                if (href && href.startsWith('#')) {
                    e.preventDefault();
                    scrollToElement(href);
                }
            });
        });
    },

    updateNavbarUser() {
        const user = AuthManager.getCurrentUser();
        const loginBtn = DOM.loginBtn;

        if (loginBtn && user) {
            loginBtn.innerHTML = `<i class="fas fa-user-check"></i> ${user.name}`;
        }
    }
};

/* ================================================================
   6. AUTHENTICATION
   ================================================================ */
const AuthManager = {
    init() {
        this.bindEvents();
        this.updateUI();
    },

    getCurrentUser() {
        return getStorageData(CONFIG.STORAGE_KEYS.USER);
    },

    setCurrentUser(user) {
        setStorageData(CONFIG.STORAGE_KEYS.USER, user);
    },

    logout() {
        localStorage.removeItem(CONFIG.STORAGE_KEYS.USER);
        this.updateUI();
        showToast('Logged out successfully!', 'info');
    },

    updateUI() {
        const user = this.getCurrentUser();
        const loginBtn = DOM.loginBtn;

        if (loginBtn) {
            if (user) {
                loginBtn.innerHTML = `<i class="fas fa-user-check"></i> ${user.name}`;
            } else {
                loginBtn.innerHTML = `<i class="far fa-user"></i>`;
            }
        }
    },

    bindEvents() {
        // Login button
        if (DOM.loginBtn) {
            DOM.loginBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const user = this.getCurrentUser();
                if (user) {
                    if (confirm('Logout?')) {
                        this.logout();
                    }
                } else {
                    ModalManager.open('login');
                }
            });
        }

        // Close login modal
        if (DOM.closeLogin) {
            DOM.closeLogin.addEventListener('click', () => {
                ModalManager.close('login');
            });
        }

        // Switch to signup
        if (DOM.showSignup) {
            DOM.showSignup.addEventListener('click', (e) => {
                e.preventDefault();
                this.showSignupForm();
            });
        }

        // Switch to login
        if (DOM.showLogin) {
            DOM.showLogin.addEventListener('click', (e) => {
                e.preventDefault();
                this.showLoginForm();
            });
        }

        // Login user
        if (DOM.loginUser) {
            DOM.loginUser.addEventListener('click', () => this.handleLogin());
        }

        // Signup user
        if (DOM.signupUser) {
            DOM.signupUser.addEventListener('click', () => this.handleSignup());
        }

        // Password toggle
        this.togglePasswordVisibility('loginPassword', 'loginEye');
        this.togglePasswordVisibility('signupPassword', 'signupEye');

        // Enter key support
        if (DOM.loginPassword) {
            DOM.loginPassword.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.handleLogin();
            });
        }

        if (DOM.signupPassword) {
            DOM.signupPassword.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.handleSignup();
            });
        }
    },

    showLoginForm() {
        if (DOM.loginForm) DOM.loginForm.style.display = 'block';
        if (DOM.signupForm) DOM.signupForm.style.display = 'none';
    },

    showSignupForm() {
        if (DOM.loginForm) DOM.loginForm.style.display = 'none';
        if (DOM.signupForm) DOM.signupForm.style.display = 'block';
    },

    handleLogin() {
        const email = DOM.loginEmail?.value.trim() || '';
        const password = DOM.loginPassword?.value.trim() || '';

        if (!email || !password) {
            showToast('Please fill all fields', 'error');
            return;
        }

        const savedUser = this.getCurrentUser();

        if (!savedUser) {
            showToast('No account found. Please sign up.', 'error');
            return;
        }

        if (email === savedUser.email && password === savedUser.password) {
            showToast(`Welcome back, ${savedUser.name}!`, 'success');
            ModalManager.close('login');
            this.updateUI();
            this.clearLoginFields();
        } else {
            showToast('Invalid email or password', 'error');
        }
    },

    handleSignup() {
        const name = DOM.signupName?.value.trim() || '';
        const email = DOM.signupEmail?.value.trim() || '';
        const password = DOM.signupPassword?.value.trim() || '';

        if (!name || !email || !password) {
            showToast('Please fill all fields', 'error');
            return;
        }

        if (!isValidEmail(email)) {
            showToast('Please enter a valid email', 'error');
            return;
        }

        if (password.length < 6) {
            showToast('Password must be at least 6 characters', 'error');
            return;
        }

        const user = { name, email, password, createdAt: new Date().toISOString() };
        this.setCurrentUser(user);

        showToast(`Account created for ${name}!`, 'success');
        ModalManager.close('login');
        this.updateUI();
        this.clearSignupFields();
    },

    clearLoginFields() {
        if (DOM.loginEmail) DOM.loginEmail.value = '';
        if (DOM.loginPassword) DOM.loginPassword.value = '';
    },

    clearSignupFields() {
        if (DOM.signupName) DOM.signupName.value = '';
        if (DOM.signupEmail) DOM.signupEmail.value = '';
        if (DOM.signupPassword) DOM.signupPassword.value = '';
    },

    togglePasswordVisibility(inputId, eyeId) {
        const input = document.getElementById(inputId);
        const eye = document.getElementById(eyeId);

        if (!input || !eye) return;

        eye.addEventListener('click', () => {
            const isPassword = input.type === 'password';
            input.type = isPassword ? 'text' : 'password';
            eye.className = isPassword ? 'fas fa-eye-slash' : 'fas fa-eye';
        });
    }
};

/* ================================================================
   7. CART SYSTEM
   ================================================================ */
const CartManager = {
    items: [],
    _isRendering: false,

    init() {
        this.loadCart();
        this.bindEvents();
        this.render();
    },

    loadCart() {
        this.items = getStorageData(CONFIG.STORAGE_KEYS.CART, []);
    },

    saveCart() {
        setStorageData(CONFIG.STORAGE_KEYS.CART, this.items);
    },

    getTotal() {
        return this.items.reduce((sum, item) => sum + (item.price * item.qty), 0);
    },

    getCount() {
        return this.items.reduce((sum, item) => sum + item.qty, 0);
    },

    addItem(name, price) {
        const existing = this.items.find(item => item.name === name);

        if (existing) {
            existing.qty++;
        } else {
            this.items.push({
                id: generateId(),
                name,
                price: parseFloat(price),
                qty: 1
            });
        }

        this.saveCart();
        this.render();
        showToast(`${name} added to cart!`, 'success');
        this.openSidebar();
    },

    updateQuantity(index, delta) {
        if (!this.items[index]) return;

        this.items[index].qty += delta;

        if (this.items[index].qty <= 0) {
            this.items.splice(index, 1);
        }

        this.saveCart();
        this.render();
    },

    removeItem(index) {
        this.items.splice(index, 1);
        this.saveCart();
        this.render();
        showToast('Item removed from cart', 'info');
    },

    clearCart() {
        this.items = [];
        this.saveCart();
        this.render();
    },

    render() {
        if (this._isRendering) return;
        this._isRendering = true;

        const { cartItems, cartTotal, cartCount } = DOM;

        if (!cartItems) {
            this._isRendering = false;
            return;
        }

        if (this.items.length === 0) {
            cartItems.innerHTML = `
                <div class="empty-cart">
                    <i class="fas fa-shopping-cart"></i>
                    <p>Your cart is empty</p>
                    <p style="font-size: 14px; color: var(--text-light);">Start shopping now!</p>
                </div>
            `;
        } else {
            cartItems.innerHTML = this.items.map((item, index) => `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <div class="cart-item-name">${this.escapeHtml(item.name)}</div>
                        <div class="cart-item-price">$${item.price.toFixed(2)} each</div>
                    </div>
                    <div class="cart-item-actions">
                        <button onclick="CartManager.updateQuantity(${index}, -1)" aria-label="Decrease quantity">−</button>
                        <span style="min-width:25px;text-align:center;font-weight:600;">${item.qty}</span>
                        <button onclick="CartManager.updateQuantity(${index}, 1)" aria-label="Increase quantity">+</button>
                        <button class="remove-btn" onclick="CartManager.removeItem(${index})" aria-label="Remove item">✕</button>
                    </div>
                </div>
            `).join('');
        }

        if (cartTotal) {
            cartTotal.textContent = '$' + this.getTotal().toFixed(2);
        }

        if (cartCount) {
            cartCount.textContent = this.getCount();
        }

        this._isRendering = false;
    },

    openSidebar() {
        if (DOM.cartSidebar) {
            DOM.cartSidebar.classList.add('open');
        }
    },

    closeSidebar() {
        if (DOM.cartSidebar) {
            DOM.cartSidebar.classList.remove('open');
        }
    },

    bindEvents() {
        // Open cart
        if (DOM.openCart) {
            DOM.openCart.addEventListener('click', (e) => {
                e.preventDefault();
                this.openSidebar();
            });
        }

        // Close cart
        if (DOM.closeCart) {
            DOM.closeCart.addEventListener('click', () => {
                this.closeSidebar();
            });
        }

        // Close on outside click
        if (DOM.cartSidebar) {
            document.addEventListener('click', (e) => {
                if (DOM.cartSidebar.classList.contains('open') &&
                    !DOM.cartSidebar.contains(e.target) &&
                    !DOM.openCart?.contains(e.target)) {
                    this.closeSidebar();
                }
            });
        }

        // Checkout button
        if (DOM.checkoutBtn) {
            DOM.checkoutBtn.addEventListener('click', () => {
                if (this.items.length === 0) {
                    showToast('Your cart is empty!', 'error');
                    return;
                }
                ModalManager.open('checkout');
                this.closeSidebar();
            });
        }

        // Bind add to cart buttons
        this.bindAddToCartButtons();
    },

    bindAddToCartButtons() {
        document.querySelectorAll('.add-cart').forEach(button => {
            button.removeEventListener('click', this._boundAddHandler);
            this._boundAddHandler = () => {
                const name = button.dataset.name;
                const price = parseFloat(button.dataset.price);
                if (name && !isNaN(price)) {
                    this.addItem(name, price);
                }
            };
            button.addEventListener('click', this._boundAddHandler);
        });
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

/* Make CartManager globally accessible for inline onclick */
window.CartManager = CartManager;

/* ================================================================
   8. CHECKOUT SYSTEM
   ================================================================ */
const CheckoutManager = {
    init() {
        this.bindEvents();
    },

    bindEvents() {
        // Close checkout
        if (DOM.closeCheckout) {
            DOM.closeCheckout.addEventListener('click', () => {
                ModalManager.close('checkout');
            });
        }

        // Place order
        if (DOM.placeOrder) {
            DOM.placeOrder.addEventListener('click', () => this.placeOrder());
        }

        // Close on outside click
        if (DOM.checkoutModal) {
            DOM.checkoutModal.addEventListener('click', (e) => {
                if (e.target === DOM.checkoutModal) {
                    ModalManager.close('checkout');
                }
            });
        }

        // Enter key support
        const fields = [DOM.customerName, DOM.customerPhone, DOM.customerAddress];
        fields.forEach(field => {
            if (field) {
                field.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        const currentIndex = fields.indexOf(field);
                        const nextField = fields[currentIndex + 1];
                        if (nextField) {
                            nextField.focus();
                        } else {
                            this.placeOrder();
                        }
                    }
                });
            }
        });
    },

    placeOrder() {
        const name = DOM.customerName?.value.trim() || '';
        const phone = DOM.customerPhone?.value.trim() || '';
        const address = DOM.customerAddress?.value.trim() || '';

        if (!name || !phone || !address) {
            showToast('Please fill all fields', 'error');
            return;
        }

        if (phone.length < 10) {
            showToast('Please enter a valid phone number', 'error');
            return;
        }

        const order = {
            id: generateId(),
            customer: { name, phone, address },
            items: CartManager.items,
            total: CartManager.getTotal(),
            date: new Date().toISOString(),
            status: 'pending'
        };

        // Save order
        const orders = getStorageData(CONFIG.STORAGE_KEYS.ORDERS, []);
        orders.push(order);
        setStorageData(CONFIG.STORAGE_KEYS.ORDERS, orders);

        // Clear cart
        CartManager.clearCart();

        // Close modal
        ModalManager.close('checkout');

        // Clear fields
        if (DOM.customerName) DOM.customerName.value = '';
        if (DOM.customerPhone) DOM.customerPhone.value = '';
        if (DOM.customerAddress) DOM.customerAddress.value = '';

        // Show success
        showToast(`Order placed successfully! Order #${order.id}`, 'success');

        // Log order
        console.log('📦 New Order:', order);
    }
};

/* ================================================================
   9. PRODUCTS
   ================================================================ */
const ProductManager = {
    currentFilter: 'all',

    init() {
        this.loadAdminProducts();
        this.bindFilterButtons();
        this.bindWishlist();
        this.bindSearch();
        this.bindProductHover();
    },

    loadAdminProducts() {
        const adminProducts = getStorageData(CONFIG.STORAGE_KEYS.PRODUCTS, []);

        if (!DOM.productGrid || adminProducts.length === 0) return;

        adminProducts.forEach(product => {
            const card = this.createProductCard(product);
            DOM.productGrid.appendChild(card);
        });

        // Re-bind events for new cards
        CartManager.bindAddToCartButtons();
        this.bindWishlist();
        this.bindProductHover();
    },

    createProductCard(product) {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.category = product.category || 'all';

        const oldPrice = Number(product.price) + 50;

        card.innerHTML = `
            <span class="sale">SALE</span>
            <span class="wishlist">
                <i class="far fa-heart heart"></i>
            </span>
            <img class="product-img" src="${this.escapeHtml(product.image)}" alt="${this.escapeHtml(product.name)}">
            <div class="rating">⭐⭐⭐⭐⭐</div>
            <h3>${this.escapeHtml(product.name)}</h3>
            <p class="price">
                <span class="old-price">$${oldPrice}</span>
                $${product.price}
            </p>
            <button class="btn1 add-cart" data-name="${this.escapeHtml(product.name)}" data-price="${product.price}">
                <i class="fas fa-cart-plus"></i> Add to Cart
            </button>
        `;

        return card;
    },

    bindFilterButtons() {
        if (!DOM.filterButtons.length) return;

        DOM.filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                DOM.filterButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');

                const filter = button.dataset.filter;
                this.currentFilter = filter;

                this.applyFilters();
            });
        });
    },

    applyFilters() {
        const searchTerm = DOM.searchInput?.value?.toLowerCase() || '';

        document.querySelectorAll(CONFIG.SELECTORS.CARD).forEach(card => {
            const category = card.dataset.category || 'all';
            const title = card.querySelector('h3')?.textContent?.toLowerCase() || '';

            const matchesFilter = this.currentFilter === 'all' || category === this.currentFilter;
            const matchesSearch = title.includes(searchTerm);

            card.style.display = (matchesFilter && matchesSearch) ? 'block' : 'none';
        });
    },

    bindSearch() {
        if (!DOM.searchInput) return;

        DOM.searchInput.addEventListener('input', () => {
            this.applyFilters();
        });
    },

    bindWishlist() {
        document.querySelectorAll('.wishlist').forEach(el => {
            el.removeEventListener('click', this._wishlistHandler);
            this._wishlistHandler = function(e) {
                e.stopPropagation();
                const icon = this.querySelector('i');
                const isLiked = icon.classList.contains('fas');

                if (isLiked) {
                    icon.className = 'far fa-heart heart';
                    showToast('Removed from wishlist', 'info');
                } else {
                    icon.className = 'fas fa-heart heart';
                    showToast('Added to wishlist ❤️', 'success');
                }
            };
            el.addEventListener('click', this._wishlistHandler);
        });
    },

    bindProductHover() {
        document.querySelectorAll(CONFIG.SELECTORS.CARD).forEach(card => {
            card.removeEventListener('mouseenter', this._hoverInHandler);
            card.removeEventListener('mouseleave', this._hoverOutHandler);

            this._hoverInHandler = () => {
                card.style.transform = 'translateY(-12px)';
            };
            this._hoverOutHandler = () => {
                card.style.transform = 'translateY(0)';
            };

            card.addEventListener('mouseenter', this._hoverInHandler);
            card.addEventListener('mouseleave', this._hoverOutHandler);
        });
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

/* ================================================================
   10. MODAL MANAGER
   ================================================================ */
const ModalManager = {
    modals: {
        login: DOM.loginModal,
        checkout: DOM.checkoutModal
    },

    open(type) {
        const modal = this.modals[type];
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    },

    close(type) {
        const modal = this.modals[type];
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    },

    init() {
        // Close modals on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                Object.keys(this.modals).forEach(key => {
                    if (this.modals[key]?.classList.contains('active')) {
                        this.close(key);
                    }
                });
                CartManager.closeSidebar();
            }
        });

        // Close modals on overlay click
        Object.entries(this.modals).forEach(([key, modal]) => {
            if (modal) {
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) {
                        this.close(key);
                    }
                });
            }
        });
    }
};

/* ================================================================
   11. NEWSLETTER
   ================================================================ */
const NewsletterManager = {
    init() {
        if (!DOM.newsletterForm) return;

        DOM.newsletterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const input = DOM.newsletterForm.querySelector('input');
            const email = input?.value?.trim() || '';

            if (!email || !isValidEmail(email)) {
                showToast('Please enter a valid email', 'error');
                return;
            }

            // Save subscription
            const subscribers = getStorageData('nexora_subscribers', []);
            if (!subscribers.includes(email)) {
                subscribers.push(email);
                setStorageData('nexora_subscribers', subscribers);
            }

            showToast(`Subscribed with ${email}! 🎉`, 'success');
            if (input) input.value = '';
        });
    }
};

/* ================================================================
   12. CONTACT FORM (EmailJS)
   ================================================================ */
const ContactManager = {
    init() {
        if (!DOM.sendMessage) return;

        DOM.sendMessage.addEventListener('click', () => this.sendMessage());
    },

    sendMessage() {
        const name = DOM.contactName?.value.trim() || '';
        const email = DOM.contactEmail?.value.trim() || '';
        const message = DOM.contactMessage?.value.trim() || '';

        if (!name || !email || !message) {
            showToast('Please fill all fields', 'error');
            return;
        }

        if (!isValidEmail(email)) {
            showToast('Please enter a valid email', 'error');
            return;
        }

        // Check if EmailJS is available
        if (typeof emailjs !== 'undefined') {
            const templateParams = {
                from_name: name,
                from_email: email,
                message: message,
                to_name: 'Nexora Team'
            };

            emailjs.send('service_gli8zmh', 'template_fjwlp7h', templateParams)
                .then(() => {
                    showToast('Message sent successfully!', 'success');
                    this.clearFields();
                })
                .catch((error) => {
                    console.error('EmailJS Error:', error);
                    // Fallback: Save locally
                    this.saveMessageLocally(name, email, message);
                });
        } else {
            // Fallback: Save locally
            this.saveMessageLocally(name, email, message);
        }
    },

    saveMessageLocally(name, email, message) {
        const messages = getStorageData('nexora_messages', []);
        messages.push({
            id: generateId(),
            name,
            email,
            message,
            date: new Date().toISOString()
        });
        setStorageData('nexora_messages', messages);
        showToast('Message saved! We\'ll get back to you.', 'success');
        this.clearFields();
    },

    clearFields() {
        if (DOM.contactName) DOM.contactName.value = '';
        if (DOM.contactEmail) DOM.contactEmail.value = '';
        if (DOM.contactMessage) DOM.contactMessage.value = '';
    }
};

/* ================================================================
   13. SHOP BUTTONS
   ================================================================ */
const ShopButtonsManager = {
    init() {
        if (DOM.shopBtn) {
            DOM.shopBtn.addEventListener('click', () => {
                scrollToElement('#shop');
            });
        }

        if (DOM.exploreBtn) {
            DOM.exploreBtn.addEventListener('click', () => {
                scrollToElement('#shop');
            });
        }
    }
};

/* ================================================================
   14. INITIALIZATION
   ================================================================ */
class App {
    constructor() {
        this.init();
    }

    init() {
        console.log(`🚀 ${CONFIG.APP_NAME} Initializing...`);

        // Initialize all modules
        ThemeManager.init();
        NavbarManager.init();
        AuthManager.init();
        CartManager.init();
        CheckoutManager.init();
        ProductManager.init();
        ModalManager.init();
        NewsletterManager.init();
        ContactManager.init();
        ShopButtonsManager.init();

        console.log(`✅ ${CONFIG.APP_NAME} Loaded Successfully`);
        console.log('📦 Cart Items:', CartManager.items.length);
        console.log('👤 User:', AuthManager.getCurrentUser()?.name || 'Guest');

        // Add logout button to navbar if logged in
        this.addLogoutButton();

        // Handle page visibility change (refresh cart)
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                CartManager.loadCart();
                CartManager.render();
            }
        });
    }

    addLogoutButton() {
        const user = AuthManager.getCurrentUser();
        if (!user) return;

        const navIcons = document.querySelector('.nav-icons');
        if (!navIcons) return;

        // Check if logout already exists
        if (document.getElementById('logoutBtn')) return;

        const logoutLink = document.createElement('a');
        logoutLink.id = 'logoutBtn';
        logoutLink.href = '#';
        logoutLink.title = 'Logout';
        logoutLink.innerHTML = '<i class="fas fa-sign-out-alt"></i>';
        logoutLink.style.marginLeft = '5px';

        logoutLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (confirm('Are you sure you want to logout?')) {
                AuthManager.logout();
                logoutLink.remove();
            }
        });

        navIcons.appendChild(logoutLink);
    }
}

/* ================================================================
   15. START APPLICATION
   ================================================================ */

// Wait for DOM to be ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new App();
    });
} else {
    new App();
}

/* ================================================================
   16. EXPOSE FOR DEBUGGING (Optional)
   ================================================================ */
window.__NEXORA = {
    CONFIG,
    DOM,
    CartManager,
    AuthManager,
    ThemeManager,
    ProductManager,
    ModalManager,
    CheckoutManager,
    showToast
};

console.log('🔧 Debug: window.__NEXORA available');

/* ================================================================
   END OF JAVASCRIPT
   ================================================================ */