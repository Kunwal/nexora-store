/* ================================================================
   NEXORA ADMIN - COMPLETE JAVASCRIPT
   ================================================================
   TABLE OF CONTENTS
   ================================================================
   1.  CONFIGURATION
   2.  STATE MANAGEMENT
   3.  DOM CACHE
   4.  UTILITY FUNCTIONS
   5.  PRODUCT MANAGER CLASS
   6.  UI MANAGER CLASS
   7.  EVENT BINDINGS
   8.  KEYBOARD SHORTCUTS
   9.  EXPOSE GLOBALS
   10. INITIALIZATION
   ================================================================ */

/* ================================================================
   1. CONFIGURATION
   ================================================================ */
const CONFIG = {
    APP_NAME: 'Nexora Admin',
    STORAGE_KEY: 'nexora_products',
    PLACEHOLDER_IMAGE: 'https://via.placeholder.com/70x70/6c63ff/fff',
    CATEGORIES: ['watch', 'headphone', 'mouse', 'other'],
    DEBOUNCE_DELAY: 300
};

/* ================================================================
   2. STATE MANAGEMENT
   ================================================================ */
class AppState {
    constructor() {
        this._products = [];
        this._editingIndex = -1;
        this._searchTerm = '';
        this._categoryFilter = 'all';
        this.load();
    }

    get products() { return this._products; }
    set products(value) {
        this._products = value;
        this.save();
    }

    get editingIndex() { return this._editingIndex; }
    set editingIndex(value) {
        this._editingIndex = value;
        this._notifyListeners('editingIndex', value);
    }

    get searchTerm() { return this._searchTerm; }
    set searchTerm(value) {
        this._searchTerm = value.toLowerCase().trim();
        this._notifyListeners('searchTerm', this._searchTerm);
    }

    get categoryFilter() { return this._categoryFilter; }
    set categoryFilter(value) {
        this._categoryFilter = value;
        this._notifyListeners('categoryFilter', value);
    }

    get filteredProducts() {
        return this._products.filter(product => {
            const matchesSearch = product.name.toLowerCase().includes(this._searchTerm);
            const matchesCategory = this._categoryFilter === 'all' ||
                product.category === this._categoryFilter;
            return matchesSearch && matchesCategory;
        });
    }

    get isEditing() { return this._editingIndex >= 0; }

    load() {
        try {
            const data = localStorage.getItem(CONFIG.STORAGE_KEY);
            this._products = data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Failed to load products:', error);
            this._products = [];
        }
    }

    save() {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this._products));
        } catch (error) {
            console.error('Failed to save products:', error);
        }
    }

    addProduct(product) {
        const newProduct = {
            id: Date.now(),
            createdAt: new Date().toISOString(),
            ...product
        };
        this._products.push(newProduct);
        this.save();
        this._notifyListeners('products', this._products);
        return newProduct;
    }

    updateProduct(index, product) {
        if (index < 0 || index >= this._products.length) return null;
        this._products[index] = {
            ...this._products[index],
            ...product
        };
        this.save();
        this._notifyListeners('products', this._products);
        return this._products[index];
    }

    deleteProduct(index) {
        if (index < 0 || index >= this._products.length) return null;
        const deleted = this._products.splice(index, 1)[0];
        this.save();
        this._notifyListeners('products', this._products);
        return deleted;
    }

    getProduct(index) {
        return this._products[index] || null;
    }

    getProductCount() {
        return this._products.length;
    }

    findDuplicate(name, excludeIndex = -1) {
        return this._products.some((p, i) =>
            p.name.toLowerCase() === name.toLowerCase() &&
            i !== excludeIndex
        );
    }

    // Observer pattern for state changes
    _listeners = {};

    on(event, callback) {
        if (!this._listeners[event]) {
            this._listeners[event] = [];
        }
        this._listeners[event].push(callback);
    }

    _notifyListeners(event, data) {
        if (this._listeners[event]) {
            this._listeners[event].forEach(callback => callback(data));
        }
    }
}

/* ================================================================
   3. DOM CACHE
   ================================================================ */
class DOMCache {
    constructor() {
        // Product form elements
        this.productName = document.getElementById('productName');
        this.productPrice = document.getElementById('productPrice');
        this.productCategory = document.getElementById('productCategory');
        this.productImage = document.getElementById('productImage');
        this.addProductBtn = document.getElementById('addProduct');
        this.cancelEditBtn = document.getElementById('cancelEdit');

        // Table
        this.productsTable = document.getElementById('productsTable');

        // Search and filter
        this.searchInput = document.getElementById('productSearch');
        this.categoryFilter = document.getElementById('categoryFilter');

        // Counters
        this.productCount = document.getElementById('productCount');

        // Sidebar menu
        this.productsMenu = document.querySelector('[data-section="products"]');

        // Toast container
        this.toastContainer = document.getElementById('toastContainer');

        // Modal
        this.productModal = document.getElementById('productModal');
        this.closeModal = document.getElementById('closeModal');
        this.modalTitle = document.getElementById('modalTitle');
        this.modalName = document.getElementById('modalName');
        this.modalPrice = document.getElementById('modalPrice');
        this.modalCategory = document.getElementById('modalCategory');
        this.modalImage = document.getElementById('modalImage');
        this.saveModalBtn = document.getElementById('saveModalBtn');

        // Create toast container if not exists
        if (!this.toastContainer) {
            this.toastContainer = document.createElement('div');
            this.toastContainer.id = 'toastContainer';
            this.toastContainer.style.cssText = `
                        position: fixed;
                        top: 80px;
                        right: 20px;
                        z-index: 99999;
                        display: flex;
                        flex-direction: column;
                        gap: 10px;
                        max-width: 400px;
                    `;
            document.body.appendChild(this.toastContainer);
        }
    }

    get formElements() {
        return {
            name: this.productName,
            price: this.productPrice,
            category: this.productCategory,
            image: this.productImage
        };
    }

    clearForm() {
        if (this.productName) this.productName.value = '';
        if (this.productPrice) this.productPrice.value = '';
        if (this.productCategory) this.productCategory.value = '';
        if (this.productImage) this.productImage.value = '';
    }

    setFormData(product) {
        if (this.productName) this.productName.value = product.name || '';
        if (this.productPrice) this.productPrice.value = product.price || '';
        if (this.productCategory) this.productCategory.value = product.category || 'other';
        if (this.productImage) this.productImage.value = product.image || '';
    }

    getFormData() {
        return {
            name: this.productName?.value?.trim() || '',
            price: parseFloat(this.productPrice?.value) || 0,
            category: this.productCategory?.value?.toLowerCase() || 'other',
            image: this.productImage?.value?.trim() || ''
        };
    }

    setAddMode() {
        if (this.addProductBtn) {
            this.addProductBtn.innerHTML = '<i class="fas fa-plus"></i> Add Product';
            this.addProductBtn.className = 'btn-submit';
            this.addProductBtn.style.background = '';
        }
        if (this.cancelEditBtn) {
            this.cancelEditBtn.style.display = 'none';
        }
        this.clearForm();
    }

    setEditMode(index) {
        if (this.addProductBtn) {
            this.addProductBtn.innerHTML = '<i class="fas fa-save"></i> Update Product';
            this.addProductBtn.className = 'btn-submit update';
        }
        if (this.cancelEditBtn) {
            this.cancelEditBtn.style.display = 'inline-flex';
        }
    }

    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        const iconMap = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-triangle-exclamation',
            info: 'fa-info-circle'
        };

        toast.className = `toast-item ${type}`;
        toast.innerHTML = `
                    <i class="fas ${iconMap[type] || iconMap.info}"></i>
                    ${message}
                `;

        this.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(120%)';
            toast.style.transition = '0.4s ease';
            setTimeout(() => toast.remove(), 400);
        }, 3000);
    }

    openModal(product = null, index = -1) {
        if (!this.productModal) return;

        if (product) {
            this.modalTitle.textContent = 'Edit Product';
            this.modalName.value = product.name || '';
            this.modalPrice.value = product.price || '';
            this.modalCategory.value = product.category || 'other';
            this.modalImage.value = product.image || '';
            this.saveModalBtn.dataset.index = index;
        } else {
            this.modalTitle.textContent = 'Add Product';
            this.modalName.value = '';
            this.modalPrice.value = '';
            this.modalCategory.value = 'other';
            this.modalImage.value = '';
            this.saveModalBtn.dataset.index = -1;
        }

        this.productModal.classList.add('active');
        setTimeout(() => this.modalName?.focus(), 100);
    }

    closeModal() {
        if (this.productModal) {
            this.productModal.classList.remove('active');
        }
    }

    updateProductCount(count) {
        if (this.productCount) {
            this.productCount.textContent = count;
        }
        if (this.productsMenu) {
            const span = this.productsMenu.querySelector('span');
            if (span) {
                span.textContent = `Products (${count})`;
            }
        }
    }
}

/* ================================================================
   4. UTILITY FUNCTIONS
   ================================================================ */
class Utils {
    static getImageUrl(product) {
        if (product.image && product.image.trim()) {
            return product.image.trim();
        }
        const letter = product.name?.charAt(0)?.toUpperCase() || 'P';
        return `${CONFIG.PLACEHOLDER_IMAGE}?text=${encodeURIComponent(letter)}`;
    }

    static formatCurrency(amount) {
        return '$' + Number(amount).toFixed(2);
    }

    static capitalize(str) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }

    static debounce(func, delay = CONFIG.DEBOUNCE_DELAY) {
        let timeout;
        return function(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), delay);
        };
    }

    static getCategoryLabel(category) {
        const labels = {
            watch: '⌚ Watches',
            headphone: '🎧 Headphones',
            mouse: '🖱️ Gaming',
            other: '📦 Other'
        };
        return labels[category] || category || 'General';
    }

    static getCategoryBadge(category) {
        const colors = {
            watch: '#6c63ff',
            headphone: '#00b894',
            mouse: '#ffa500',
            other: '#9b59b6'
        };
        const color = colors[category] || '#6c63ff';
        return `<span style="background:${color}20;color:${color};padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;">
                    ${this.getCategoryLabel(category)}
                </span>`;
    }

    static getStatusBadge(status) {
        const config = {
            pending: { label: 'Pending', color: '#ffa500' },
            completed: { label: 'Completed', color: '#00b894' },
            cancelled: { label: 'Cancelled', color: '#ff6b6b' }
        };
        const info = config[status] || config.pending;
        return `<span style="background:${info.color}20;color:${info.color};padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;">
                    ${info.label}
                </span>`;
    }

    static generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    }

    static formatDate(date) {
        if (!date) return 'N/A';
        try {
            const d = new Date(date);
            return d.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch {
            return 'Invalid Date';
        }
    }

    static getEmptyStateHTML() {
        return `
                    <tr class="empty-row">
                        <td colspan="5">
                            <i class="fas fa-box-open" style="font-size:40px;display:block;margin-bottom:10px;opacity:0.3;"></i>
                            <div style="font-size:16px;font-weight:500;">No Products Found</div>
                            <div style="font-size:13px;color:var(--text-muted);margin-top:4px;">
                                Click <strong>"Add Product"</strong> to get started
                            </div>
                        </td>
                    </tr>
                `;
    }
}

/* ================================================================
   5. PRODUCT MANAGER CLASS
   ================================================================ */
class ProductManager {
    constructor(state, dom) {
        this.state = state;
        this.dom = dom;
        this.init();
    }

    init() {
        // State change listeners
        this.state.on('products', () => this.render());
        this.state.on('searchTerm', () => this.render());
        this.state.on('categoryFilter', () => this.render());
        this.state.on('editingIndex', () => this._updateUIState());

        // Initial render
        this.render();
        this._updateUIState();
    }

    render() {
        const products = this.state.filteredProducts;
        const table = this.dom.productsTable;

        if (!table) return;

        if (products.length === 0) {
            table.innerHTML = Utils.getEmptyStateHTML();
        } else {
            table.innerHTML = products.map((product, index) => {
                const originalIndex = this.state.products.indexOf(product);
                const imageUrl = Utils.getImageUrl(product);
                const categoryBadge = Utils.getCategoryBadge(product.category);

                return `
                            <tr>
                                <td>
                                    <img src="${imageUrl}"
                                         alt="${Utils.capitalize(product.name)}"
                                         width="70"
                                         height="70"
                                         style="object-fit:cover;border-radius:8px;"
                                         onerror="this.src='${CONFIG.PLACEHOLDER_IMAGE}?text=${product.name.charAt(0)}'">
                                </td>
                                <td>
                                    <strong>${Utils.capitalize(product.name)}</strong>
                                    <div style="font-size:12px;color:var(--text-muted);">
                                        ID: #${product.id?.slice(-6) || 'N/A'}
                                    </div>
                                </td>
                                <td>${categoryBadge}</td>
                                <td>
                                    <strong style="color:var(--primary);font-size:16px;">
                                        ${Utils.formatCurrency(product.price)}
                                    </strong>
                                </td>
                                <td>
                                    <button class="btn-action edit" onclick="window.productManager.editProduct(${originalIndex})" title="Edit">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn-action delete" onclick="window.productManager.deleteProduct(${originalIndex})" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `;
            }).join('');
        }

        // Update count
        this.dom.updateProductCount(this.state.getProductCount());
    }

    addProduct() {
        const data = this.dom.getFormData();

        // Validation
        const validation = this._validateProduct(data);
        if (!validation.valid) {
            this.dom.showToast(validation.message, 'error');
            return;
        }

        // Check duplicate
        if (this.state.findDuplicate(data.name)) {
            this.dom.showToast(`"${data.name}" already exists!`, 'error');
            return;
        }

        // Add product
        const product = this.state.addProduct({
            ...data,
            image: data.image || Utils.getImageUrl({ name: data.name })
        });

        this.dom.clearForm();
        this.dom.showToast(`"${product.name}" added successfully!`, 'success');
        this.render();
    }

    updateProduct() {
        const index = this.state.editingIndex;
        if (index < 0) return;

        const existing = this.state.getProduct(index);
        if (!existing) {
            this.dom.showToast('Product not found!', 'error');
            return;
        }

        const data = this.dom.getFormData();

        // Validation
        const validation = this._validateProduct(data);
        if (!validation.valid) {
            this.dom.showToast(validation.message, 'error');
            return;
        }

        // Check duplicate (excluding current)
        if (this.state.findDuplicate(data.name, index)) {
            this.dom.showToast(`"${data.name}" already exists!`, 'error');
            return;
        }

        // Update product
        const updated = this.state.updateProduct(index, {
            ...data,
            image: data.image || Utils.getImageUrl({ name: data.name })
        });

        this._cancelEdit();
        this.dom.showToast(`"${updated.name}" updated successfully!`, 'success');
        this.render();
    }

    editProduct(index) {
        const product = this.state.getProduct(index);
        if (!product) {
            this.dom.showToast('Product not found!', 'error');
            return;
        }

        this.state.editingIndex = index;
        this.dom.setFormData(product);
        this.dom.setEditMode(index);

        // Scroll to form
        const form = document.querySelector('.product-form');
        if (form) {
            form.scrollIntoView({ behavior: 'smooth', block: 'center' });
            this.dom.productName?.focus();
        }
    }

    deleteProduct(index) {
        const product = this.state.getProduct(index);
        if (!product) {
            this.dom.showToast('Product not found!', 'error');
            return;
        }

        if (!confirm(`Delete "${product.name}" permanently?`)) return;

        const deleted = this.state.deleteProduct(index);

        // If editing deleted product, cancel
        if (this.state.editingIndex === index) {
            this._cancelEdit();
        } else if (this.state.editingIndex > index) {
            this.state.editingIndex--;
        }

        this.dom.showToast(`"${deleted.name}" deleted!`, 'info');
        this.render();
    }

    cancelEdit() {
        this._cancelEdit();
        this.render();
    }

    _cancelEdit() {
        this.state.editingIndex = -1;
        this.dom.setAddMode();
        this.dom.clearForm();

        const form = document.querySelector('.product-form');
        if (form) {
            form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    _validateProduct(data) {
        if (!data.name || data.name.length < 2) {
            return { valid: false, message: 'Product name must be at least 2 characters' };
        }
        if (!data.price || data.price <= 0) {
            return { valid: false, message: 'Please enter a valid price' };
        }
        if (data.price > 99999) {
            return { valid: false, message: 'Price is too high!' };
        }
        if (!data.category) {
            return { valid: false, message: 'Please select a category' };
        }
        return { valid: true, message: 'OK' };
    }

    _updateUIState() {
        if (this.state.isEditing) {
            this.dom.setEditMode(this.state.editingIndex);
        } else {
            this.dom.setAddMode();
        }
    }

    // Search and filter methods
    setSearchTerm(term) {
        this.state.searchTerm = term;
    }

    setCategoryFilter(category) {
        this.state.categoryFilter = category;
    }

    // Modal operations
    openAddModal() {
        this.dom.openModal(null, -1);
    }

    openEditModal(index) {
        const product = this.state.getProduct(index);
        if (product) {
            this.dom.openModal(product, index);
        }
    }

    saveFromModal() {
        const index = parseInt(this.dom.saveModalBtn?.dataset.index || '-1');
        const data = {
            name: this.dom.modalName?.value?.trim() || '',
            price: parseFloat(this.dom.modalPrice?.value) || 0,
            category: this.dom.modalCategory?.value?.toLowerCase() || 'other',
            image: this.dom.modalImage?.value?.trim() || ''
        };

        const validation = this._validateProduct(data);
        if (!validation.valid) {
            this.dom.showToast(validation.message, 'error');
            return;
        }

        if (index >= 0) {
            // Edit existing
            if (this.state.findDuplicate(data.name, index)) {
                this.dom.showToast(`"${data.name}" already exists!`, 'error');
                return;
            }
            this.state.updateProduct(index, {
                ...data,
                image: data.image || Utils.getImageUrl({ name: data.name })
            });
            this.dom.showToast(`"${data.name}" updated!`, 'success');
        } else {
            // Add new
            if (this.state.findDuplicate(data.name)) {
                this.dom.showToast(`"${data.name}" already exists!`, 'error');
                return;
            }
            this.state.addProduct({
                ...data,
                image: data.image || Utils.getImageUrl({ name: data.name })
            });
            this.dom.showToast(`"${data.name}" added!`, 'success');
        }

        this.dom.closeModal();
        this.render();
    }
}

/* ================================================================
   6. EVENT BINDINGS
   ================================================================ */
class EventBinder {
    constructor(manager, dom, state) {
        this.manager = manager;
        this.dom = dom;
        this.state = state;
        this.bindEvents();
    }

    bindEvents() {
        // Add product button
        if (this.dom.addProductBtn) {
            this.dom.addProductBtn.addEventListener('click', () => {
                if (this.state.isEditing) {
                    this.manager.updateProduct();
                } else {
                    this.manager.addProduct();
                }
            });
        }

        // Cancel edit button
        if (this.dom.cancelEditBtn) {
            this.dom.cancelEditBtn.addEventListener('click', () => {
                this.manager.cancelEdit();
            });
        }

        // Enter key on form inputs
        document.querySelectorAll('.product-form input, .product-form select').forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (this.state.isEditing) {
                        this.manager.updateProduct();
                    } else {
                        this.manager.addProduct();
                    }
                }
            });
        });

        // Search with debounce
        if (this.dom.searchInput) {
            this.dom.searchInput.addEventListener('input',
                Utils.debounce((e) => {
                    this.manager.setSearchTerm(e.target.value);
                })
            );
        }

        // Category filter
        if (this.dom.categoryFilter) {
            this.dom.categoryFilter.addEventListener('change', (e) => {
                this.manager.setCategoryFilter(e.target.value);
            });
        }

        // Modal events
        if (this.dom.closeModal) {
            this.dom.closeModal.addEventListener('click', () => {
                this.dom.closeModal();
            });
        }

        if (this.dom.productModal) {
            this.dom.productModal.addEventListener('click', (e) => {
                if (e.target === this.dom.productModal) {
                    this.dom.closeModal();
                }
            });
        }

        if (this.dom.saveModalBtn) {
            this.dom.saveModalBtn.addEventListener('click', () => {
                this.manager.saveFromModal();
            });
        }

        // Modal enter key
        document.querySelectorAll('#productModal input, #productModal select').forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.manager.saveFromModal();
                }
            });
        });

        // Add Product button (floating)
        const addBtn = document.getElementById('addProductBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => {
                this.manager.openAddModal();
            });
        }
    }
}

/* ================================================================
   7. KEYBOARD SHORTCUTS
   ================================================================ */
class KeyboardShortcuts {
    constructor(manager, dom) {
        this.manager = manager;
        this.dom = dom;
        this.bindShortcuts();
    }

    bindShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl + N → New Product
            if (e.ctrlKey && e.key === 'n') {
                e.preventDefault();
                this.manager.openAddModal();
            }

            // Ctrl + S → Save product (when editing)
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                if (this.dom.productModal?.classList.contains('active')) {
                    this.manager.saveFromModal();
                } else if (this.state.isEditing) {
                    this.manager.updateProduct();
                } else {
                    this.manager.addProduct();
                }
            }

            // ESC → Cancel edit / Close modal
            if (e.key === 'Escape') {
                if (this.dom.productModal?.classList.contains('active')) {
                    this.dom.closeModal();
                } else if (this.state.isEditing) {
                    this.manager.cancelEdit();
                }
            }

            // Ctrl + F → Focus search
            if (e.ctrlKey && e.key === 'f') {
                e.preventDefault();
                this.dom.searchInput?.focus();
            }
        });
    }
}

/* ================================================================
   8. APPLICATION CLASS
   ================================================================ */
class AdminApp {
    constructor() {
        console.log(`🚀 ${CONFIG.APP_NAME} Initializing...`);

        // Initialize components
        this.state = new AppState();
        this.dom = new DOMCache();

        // Create toast container if missing
        if (!document.getElementById('toastContainer')) {
            const container = document.createElement('div');
            container.id = 'toastContainer';
            container.style.cssText = `
                        position: fixed;
                        top: 80px;
                        right: 20px;
                        z-index: 99999;
                        display: flex;
                        flex-direction: column;
                        gap: 10px;
                        max-width: 400px;
                    `;
            document.body.appendChild(container);
        }

        // Initialize managers
        this.productManager = new ProductManager(this.state, this.dom);
        this.eventBinder = new EventBinder(this.productManager, this.dom, this.state);
        this.keyboardShortcuts = new KeyboardShortcuts(this.productManager, this.dom);

        // Expose globally
        window.productManager = this.productManager;
        window.appState = this.state;
        window.app = this;

        console.log(`✅ ${CONFIG.APP_NAME} Ready`);
        console.log(`📦 ${this.state.getProductCount()} products loaded`);
        console.log('🔧 Shortcuts: Ctrl+N (New), Ctrl+S (Save), Esc (Cancel)');
        console.log('🔍 Search: Ctrl+F to focus search');
    }
}

/* ================================================================
   9. EXPOSE GLOBALS
   ================================================================ */
// Expose functions for inline onclick handlers
window.ProductManager = ProductManager;
window.Utils = Utils;

// For backward compatibility
window.editProduct = function(index) {
    if (window.productManager) {
        window.productManager.editProduct(index);
    }
};

window.deleteProduct = function(index) {
    if (window.productManager) {
        window.productManager.deleteProduct(index);
    }
};

window.cancelEdit = function() {
    if (window.productManager) {
        window.productManager.cancelEdit();
    }
};

/* ================================================================
   10. INITIALIZATION
   ================================================================ */
// Wait for DOM
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.adminApp = new AdminApp();
    });
} else {
    window.adminApp = new AdminApp();
}

/* ================================================================
   11. ADDITIONAL FEATURES - EXPORT/IMPORT
   ================================================================ */
// Export products as JSON
function exportProducts() {
    const products = appState?.products || [];
    const dataStr = JSON.stringify(products, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexora_products_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Products exported successfully!', 'success');
}

// Import products from JSON
function importProducts(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (!Array.isArray(data)) {
                showToast('Invalid file format!', 'error');
                return;
            }

            const existing = appState?.products || [];
            const merged = [...existing, ...data];
            appState.products = merged;
            appState.save();
            productManager?.render();
            showToast(`Imported ${data.length} products!`, 'success');
        } catch (error) {
            showToast('Failed to import: ' + error.message, 'error');
        }
    };
    reader.readAsText(file);
}

// Expose export/import functions
window.exportProducts = exportProducts;
window.importProducts = importProducts;

console.log('📦 Export: window.exportProducts()');
console.log('📥 Import: <input type="file" onchange="importProducts(event)" accept=".json">');

/* ================================================================
   END OF JAVASCRIPT
   ================================================================ */