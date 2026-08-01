/* ================================================================
   NEXORA PRODUCT ADMIN - COMPLETE JAVASCRIPT
   ================================================================
   TABLE OF CONTENTS
   ================================================================
   1.  CONFIGURATION
   2.  STATE MANAGEMENT
   3.  DOM CACHE
   4.  UTILITY FUNCTIONS
   5.  PRODUCT MANAGER CLASS
   6.  UI RENDERER CLASS
   7.  EVENT BINDER CLASS
   8.  KEYBOARD SHORTCUTS
   9.  EXPOSE GLOBALS
   10. INITIALIZATION
   ================================================================ */

/* ================================================================
   1. CONFIGURATION
   ================================================================ */
const CONFIG = {
    APP_NAME: 'Nexora Product Manager',
    STORAGE_KEY: 'nexora_products',
    PLACEHOLDER_IMAGE: 'https://via.placeholder.com/70x70/6c63ff/fff',
    CATEGORIES: ['watch', 'headphone', 'mouse', 'other'],
    CATEGORY_LABELS: {
        watch: '⌚ Watches',
        headphone: '🎧 Headphones',
        mouse: '🖱️ Gaming',
        other: '📦 Other'
    },
    CATEGORY_COLORS: {
        watch: '#6c63ff',
        headphone: '#00b894',
        mouse: '#ffa500',
        other: '#9b59b6'
    },
    VALIDATION: {
        MIN_NAME_LENGTH: 2,
        MAX_NAME_LENGTH: 100,
        MIN_PRICE: 0.01,
        MAX_PRICE: 99999
    },
    DEBOUNCE_DELAY: 300,
    STORAGE_VERSION: '1.0.0'
};

/* ================================================================
   2. STATE MANAGEMENT
   ================================================================ */
class ProductState {
    constructor() {
        this._products = [];
        this._editingIndex = -1;
        this._searchTerm = '';
        this._categoryFilter = 'all';
        this._listeners = {};
        this.load();
    }

    // Getters
    get products() { return this._products; }
    get editingIndex() { return this._editingIndex; }
    get searchTerm() { return this._searchTerm; }
    get categoryFilter() { return this._categoryFilter; }
    get isEditing() { return this._editingIndex >= 0; }
    get count() { return this._products.length; }

    // Setters with change notification
    set products(value) {
        this._products = Array.isArray(value) ? value : [];
        this.save();
        this._notify('products', this._products);
    }

    set editingIndex(value) {
        this._editingIndex = Math.max(-1, value);
        this._notify('editingIndex', this._editingIndex);
    }

    set searchTerm(value) {
        this._searchTerm = (value || '').toLowerCase().trim();
        this._notify('searchTerm', this._searchTerm);
    }

    set categoryFilter(value) {
        this._categoryFilter = value || 'all';
        this._notify('categoryFilter', this._categoryFilter);
    }

    // Filtered products
    get filteredProducts() {
        return this._products.filter(product => {
            const matchesSearch = product.name.toLowerCase().includes(this._searchTerm);
            const matchesCategory = this._categoryFilter === 'all' ||
                product.category === this._categoryFilter;
            return matchesSearch && matchesCategory;
        });
    }

    // Load from localStorage
    load() {
        try {
            const data = localStorage.getItem(CONFIG.STORAGE_KEY);
            this._products = data ? JSON.parse(data) : [];
            
            // Validate data
            if (!Array.isArray(this._products)) {
                this._products = [];
            }
            
            // Migrate old data
            this._migrateData();
        } catch (error) {
            console.error('Failed to load products:', error);
            this._products = [];
        }
    }

    // Save to localStorage
    save() {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this._products));
        } catch (error) {
            console.error('Failed to save products:', error);
            Utils.showToast('Failed to save products!', 'error');
        }
    }

    // Migrate old data format
    _migrateData() {
        this._products = this._products.map(product => ({
            id: product.id || Date.now() + Math.random() * 1000,
            name: product.name || 'Unnamed Product',
            price: parseFloat(product.price) || 0,
            category: product.category || 'other',
            image: product.image || '',
            createdAt: product.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }));
        this.save();
    }

    // CRUD Operations
    addProduct(productData) {
        const product = {
            id: Utils.generateId(),
            name: productData.name.trim(),
            price: parseFloat(productData.price),
            category: productData.category || 'other',
            image: productData.image || '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this._products.push(product);
        this.save();
        this._notify('products', this._products);
        return product;
    }

    updateProduct(index, productData) {
        if (index < 0 || index >= this._products.length) {
            throw new Error('Product not found');
        }

        const updated = {
            ...this._products[index],
            name: productData.name.trim(),
            price: parseFloat(productData.price),
            category: productData.category || 'other',
            image: productData.image || '',
            updatedAt: new Date().toISOString()
        };

        this._products[index] = updated;
        this.save();
        this._notify('products', this._products);
        return updated;
    }

    deleteProduct(index) {
        if (index < 0 || index >= this._products.length) {
            throw new Error('Product not found');
        }

        const deleted = this._products.splice(index, 1)[0];
        this.save();
        this._notify('products', this._products);
        
        // If editing deleted product, reset editing index
        if (this.editingIndex === index) {
            this.editingIndex = -1;
        } else if (this.editingIndex > index) {
            this.editingIndex--;
        }
        
        return deleted;
    }

    getProduct(index) {
        return this._products[index] || null;
    }

    findDuplicate(name, excludeIndex = -1) {
        return this._products.some((p, i) =>
            p.name.toLowerCase() === name.toLowerCase() &&
            i !== excludeIndex
        );
    }

    // Observer pattern
    on(event, callback) {
        if (!this._listeners[event]) {
            this._listeners[event] = [];
        }
        this._listeners[event].push(callback);
        return () => this._removeListener(event, callback);
    }

    _removeListener(event, callback) {
        if (this._listeners[event]) {
            this._listeners[event] = this._listeners[event].filter(cb => cb !== callback);
        }
    }

    _notify(event, data) {
        if (this._listeners[event]) {
            this._listeners[event].forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error in ${event} listener:`, error);
                }
            });
        }
    }

    // Clear all data (danger zone)
    clearAll() {
        if (!confirm('⚠️ Delete ALL products? This cannot be undone!')) return false;
        this.products = [];
        this.editingIndex = -1;
        Utils.showToast('All products deleted', 'warning');
        return true;
    }

    // Export data
    exportData() {
        return JSON.stringify(this._products, null, 2);
    }

    // Import data
    importData(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            if (!Array.isArray(data)) {
                throw new Error('Invalid data format');
            }
            this.products = data;
            Utils.showToast(`Imported ${data.length} products`, 'success');
            return true;
        } catch (error) {
            Utils.showToast('Import failed: ' + error.message, 'error');
            return false;
        }
    }
}

/* ================================================================
   3. DOM CACHE
   ================================================================ */
class DOMCache {
    constructor() {
        // Form elements
        this.name = document.getElementById('productName');
        this.price = document.getElementById('productPrice');
        this.category = document.getElementById('productCategory');
        this.image = document.getElementById('productImage');
        this.addBtn = document.getElementById('addProduct');
        this.cancelBtn = document.getElementById('cancelEditBtn');

        // Table
        this.table = document.getElementById('productsTable');

        // Search and filter
        this.search = document.getElementById('productSearch');
        this.filter = document.getElementById('categoryFilter');

        // Counters
        this.count = document.getElementById('productCount');
        this.totalProducts = document.getElementById('totalProducts');

        // Sidebar menu
        this.productsMenu = document.querySelector('[data-section="products"]');

        // Toast container
        this.toastContainer = document.getElementById('toastContainer');

        // Modal
        this.modal = document.getElementById('productModal');
        this.modalClose = document.getElementById('closeModal');
        this.modalTitle = document.getElementById('modalTitle');
        this.modalName = document.getElementById('modalName');
        this.modalPrice = document.getElementById('modalPrice');
        this.modalCategory = document.getElementById('modalCategory');
        this.modalImage = document.getElementById('modalImage');
        this.modalSave = document.getElementById('saveModalBtn');

        // Initialize toast container if missing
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

        // Create cancel button if missing
        this._ensureCancelButton();
    }

    _ensureCancelButton() {
        if (!this.cancelBtn && this.addBtn) {
            const btn = document.createElement('button');
            btn.id = 'cancelEditBtn';
            btn.className = 'btn1';
            btn.textContent = 'Cancel';
            btn.style.cssText = `
                        background: #dc3545;
                        margin-left: 10px;
                        cursor: pointer;
                        display: none;
                        padding: 12px 25px;
                        border: none;
                        border-radius: 10px;
                        color: #fff;
                        font-weight: 600;
                        transition: 0.3s;
                    `;
            btn.onmouseenter = () => btn.style.transform = 'translateY(-2px)';
            btn.onmouseleave = () => btn.style.transform = 'translateY(0)';
            this.addBtn.parentNode.appendChild(btn);
            this.cancelBtn = document.getElementById('cancelEditBtn');
        }
    }

    getFormData() {
        return {
            name: this.name?.value?.trim() || '',
            price: parseFloat(this.price?.value) || 0,
            category: this._getCategoryValue(),
            image: this.image?.value?.trim() || ''
        };
    }

    _getCategoryValue() {
        if (!this.category) return 'other';
        if (this.category.tagName === 'SELECT') {
            return this.category.options[this.category.selectedIndex]?.value || 'other';
        }
        return this.category.value?.trim()?.toLowerCase() || 'other';
    }

    setFormData(product) {
        if (this.name) this.name.value = product.name || '';
        if (this.price) this.price.value = product.price || '';
        if (this.image) this.image.value = product.image || '';
        this._setCategoryValue(product.category);
    }

    _setCategoryValue(category) {
        if (!this.category) return;
        if (this.category.tagName === 'SELECT') {
            const options = this.category.options;
            for (let i = 0; i < options.length; i++) {
                if (options[i].value === category) {
                    this.category.selectedIndex = i;
                    return;
                }
            }
            this.category.selectedIndex = 0;
        } else {
            this.category.value = category || '';
        }
    }

    clearForm() {
        if (this.name) this.name.value = '';
        if (this.price) this.price.value = '';
        if (this.image) this.image.value = '';
        if (this.category && this.category.tagName === 'SELECT') {
            this.category.selectedIndex = 0;
        } else if (this.category) {
            this.category.value = '';
        }
    }

    setAddMode() {
        if (this.addBtn) {
            this.addBtn.innerHTML = '<i class="fas fa-plus"></i> Add Product';
            this.addBtn.className = 'btn1';
            this.addBtn.style.background = '#6c63ff';
            this.addBtn.style.color = '#fff';
        }
        if (this.cancelBtn) {
            this.cancelBtn.style.display = 'none';
        }
        this.clearForm();
    }

    setEditMode() {
        if (this.addBtn) {
            this.addBtn.innerHTML = '<i class="fas fa-save"></i> Update Product';
            this.addBtn.className = 'btn1';
            this.addBtn.style.background = '#ffc107';
            this.addBtn.style.color = '#222';
        }
        if (this.cancelBtn) {
            this.cancelBtn.style.display = 'inline-block';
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
        const colorMap = {
            success: '#00b894',
            error: '#ff6b6b',
            warning: '#ffa500',
            info: '#6c63ff'
        };

        toast.className = `toast-item ${type}`;
        toast.style.cssText = `
                    background: var(--bg-card, #fff);
                    color: var(--text, #222);
                    padding: 14px 20px;
                    border-radius: 10px;
                    box-shadow: 0 10px 40px rgba(0,0,0,0.15);
                    border-left: 4px solid ${colorMap[type] || '#6c63ff'};
                    animation: slideInRight 0.4s ease;
                    font-weight: 500;
                    font-size: 14px;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                `;
        toast.innerHTML = `
                    <i class="fas ${iconMap[type] || iconMap.info}" style="color:${colorMap[type] || '#6c63ff'};"></i>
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

    updateProductCount(count) {
        if (this.count) this.count.textContent = count;
        if (this.totalProducts) this.totalProducts.textContent = count;
        if (this.productsMenu) {
            const span = this.productsMenu.querySelector('span');
            if (span) span.textContent = `Products (${count})`;
        }
    }

    // Modal methods
    openModal(product = null, index = -1) {
        if (!this.modal) return;

        if (product) {
            this.modalTitle.textContent = '✏️ Edit Product';
            this.modalName.value = product.name || '';
            this.modalPrice.value = product.price || '';
            this._setModalCategory(product.category);
            this.modalImage.value = product.image || '';
            this.modalSave.dataset.index = index;
        } else {
            this.modalTitle.textContent = '➕ Add New Product';
            this.modalName.value = '';
            this.modalPrice.value = '';
            this.modalImage.value = '';
            this.modalSave.dataset.index = '-1';
            if (this.modalCategory.tagName === 'SELECT') {
                this.modalCategory.selectedIndex = 0;
            }
        }

        this.modal.classList.add('active');
        setTimeout(() => this.modalName?.focus(), 100);
    }

    _setModalCategory(category) {
        if (!this.modalCategory) return;
        if (this.modalCategory.tagName === 'SELECT') {
            const options = this.modalCategory.options;
            for (let i = 0; i < options.length; i++) {
                if (options[i].value === category) {
                    this.modalCategory.selectedIndex = i;
                    return;
                }
            }
            this.modalCategory.selectedIndex = 0;
        } else {
            this.modalCategory.value = category || '';
        }
    }

    closeModal() {
        if (this.modal) {
            this.modal.classList.remove('active');
        }
    }

    getModalData() {
        return {
            name: this.modalName?.value?.trim() || '',
            price: parseFloat(this.modalPrice?.value) || 0,
            category: this._getModalCategory(),
            image: this.modalImage?.value?.trim() || ''
        };
    }

    _getModalCategory() {
        if (!this.modalCategory) return 'other';
        if (this.modalCategory.tagName === 'SELECT') {
            return this.modalCategory.options[this.modalCategory.selectedIndex]?.value || 'other';
        }
        return this.modalCategory.value?.trim()?.toLowerCase() || 'other';
    }

    getModalEditIndex() {
        return parseInt(this.modalSave?.dataset?.index || '-1');
    }
}

/* ================================================================
   4. UTILITY FUNCTIONS
   ================================================================ */
class Utils {
    static generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
    }

    static getImageUrl(product) {
        if (product.image && product.image.trim()) {
            return product.image.trim();
        }
        const letter = (product.name?.charAt(0) || 'P').toUpperCase();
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
        return CONFIG.CATEGORY_LABELS[category] || category || 'General';
    }

    static getCategoryBadge(category) {
        const color = CONFIG.CATEGORY_COLORS[category] || '#6c63ff';
        const label = this.getCategoryLabel(category);
        return `<span style="background:${color}20;color:${color};padding:4px 14px;border-radius:20px;font-size:12px;font-weight:600;">
                    ${label}
                </span>`;
    }

    static getEmptyStateHTML() {
        return `
                    <tr>
                        <td colspan="5" style="text-align:center;padding:40px 20px;color:var(--text-muted, #999);">
                            <i class="fas fa-box-open" style="font-size:50px;display:block;margin-bottom:15px;opacity:0.3;"></i>
                            <div style="font-size:16px;font-weight:500;">No Products Found</div>
                            <div style="font-size:13px;margin-top:5px;">
                                Click <strong>"Add Product"</strong> to get started
                            </div>
                        </td>
                    </tr>
                `;
    }

    static validateProduct(data) {
        const errors = [];

        // Name validation
        if (!data.name || data.name.length < CONFIG.VALIDATION.MIN_NAME_LENGTH) {
            errors.push(`Name must be at least ${CONFIG.VALIDATION.MIN_NAME_LENGTH} characters`);
        }
        if (data.name && data.name.length > CONFIG.VALIDATION.MAX_NAME_LENGTH) {
            errors.push(`Name must be less than ${CONFIG.VALIDATION.MAX_NAME_LENGTH} characters`);
        }

        // Price validation
        if (!data.price || data.price < CONFIG.VALIDATION.MIN_PRICE) {
            errors.push(`Price must be greater than ${CONFIG.VALIDATION.MIN_PRICE}`);
        }
        if (data.price > CONFIG.VALIDATION.MAX_PRICE) {
            errors.push(`Price must be less than ${CONFIG.VALIDATION.MAX_PRICE}`);
        }

        // Category validation
        if (!data.category) {
            errors.push('Please select a category');
        }

        return {
            valid: errors.length === 0,
            errors,
            message: errors.join('. ')
        };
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

    static escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

/* ================================================================
   5. PRODUCT MANAGER CLASS
   ================================================================ */
class ProductManager {
    constructor(state, dom) {
        this.state = state;
        this.dom = dom;
        this._isRendering = false;

        // Bind methods
        this.handleAdd = this.handleAdd.bind(this);
        this.editProduct = this.editProduct.bind(this);
        this.deleteProduct = this.deleteProduct.bind(this);
        this.cancelEdit = this.cancelEdit.bind(this);
        this.render = this.render.bind(this);

        // Setup state listeners
        this._setupListeners();

        // Initial render
        this.render();
        this._updateUI();
    }

    _setupListeners() {
        this.state.on('products', () => this.render());
        this.state.on('searchTerm', () => this.render());
        this.state.on('categoryFilter', () => this.render());
        this.state.on('editingIndex', () => this._updateUI());
    }

    // ========== CRUD Operations ==========

    handleAdd() {
        const data = this.dom.getFormData();
        const validation = Utils.validateProduct(data);

        if (!validation.valid) {
            this.dom.showToast(validation.message, 'error');
            return;
        }

        // Check duplicate
        if (this.state.findDuplicate(data.name)) {
            this.dom.showToast(`"${data.name}" already exists!`, 'error');
            return;
        }

        if (this.state.isEditing) {
            // Update existing
            try {
                const updated = this.state.updateProduct(this.state.editingIndex, data);
                this.dom.showToast(`"${updated.name}" updated!`, 'success');
                this.cancelEdit();
            } catch (error) {
                this.dom.showToast(error.message, 'error');
            }
        } else {
            // Add new
            const product = this.state.addProduct(data);
            this.dom.showToast(`"${product.name}" added!`, 'success');
            this.dom.clearForm();
        }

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
        this.dom.setEditMode();

        // Scroll to form
        const form = document.querySelector('.product-form');
        if (form) {
            form.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => this.dom.name?.focus(), 300);
        }
    }

    deleteProduct(index) {
        const product = this.state.getProduct(index);
        if (!product) {
            this.dom.showToast('Product not found!', 'error');
            return;
        }

        if (!confirm(`Delete "${product.name}" permanently?`)) return;

        try {
            const deleted = this.state.deleteProduct(index);
            this.dom.showToast(`"${deleted.name}" deleted`, 'info');
            this.render();
        } catch (error) {
            this.dom.showToast(error.message, 'error');
        }
    }

    cancelEdit() {
        this.state.editingIndex = -1;
        this.dom.setAddMode();
        this.dom.clearForm();
    }

    // ========== Rendering ==========

    render() {
        if (this._isRendering) return;
        this._isRendering = true;

        const products = this.state.filteredProducts;
        const table = this.dom.table;

        if (!table) {
            this._isRendering = false;
            return;
        }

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
                                         alt="${Utils.escapeHtml(product.name)}"
                                         width="70"
                                         height="70"
                                         style="object-fit:cover;border-radius:8px;"
                                         loading="lazy"
                                         onerror="this.src='${CONFIG.PLACEHOLDER_IMAGE}?text=${product.name.charAt(0).toUpperCase()}'">
                                </td>
                                <td>
                                    <strong>${Utils.escapeHtml(product.name)}</strong>
                                    <div style="font-size:11px;color:var(--text-muted, #999);margin-top:2px;">
                                        ID: #${product.id?.slice(-6) || 'N/A'}
                                    </div>
                                </td>
                                <td>${categoryBadge}</td>
                                <td>
                                    <strong style="color:var(--primary, #6c63ff);font-size:16px;">
                                        ${Utils.formatCurrency(product.price)}
                                    </strong>
                                </td>
                                <td>
                                    <button class="btn-action edit" onclick="window.productManager.editProduct(${originalIndex})" 
                                            title="Edit Product" style="margin-right:5px;">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn-action delete" onclick="window.productManager.deleteProduct(${originalIndex})" 
                                            title="Delete Product">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `;
            }).join('');
        }

        this.dom.updateProductCount(this.state.count);
        this._isRendering = false;
    }

    _updateUI() {
        if (this.state.isEditing) {
            this.dom.setEditMode();
        } else {
            this.dom.setAddMode();
        }
    }

    // ========== Modal Operations ==========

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
        const index = this.dom.getModalEditIndex();
        const data = this.dom.getModalData();

        const validation = Utils.validateProduct(data);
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
            try {
                this.state.updateProduct(index, data);
                this.dom.showToast(`"${data.name}" updated!`, 'success');
            } catch (error) {
                this.dom.showToast(error.message, 'error');
            }
        } else {
            // Add new
            if (this.state.findDuplicate(data.name)) {
                this.dom.showToast(`"${data.name}" already exists!`, 'error');
                return;
            }
            this.state.addProduct(data);
            this.dom.showToast(`"${data.name}" added!`, 'success');
        }

        this.dom.closeModal();
        this.render();
    }

    // ========== Search & Filter ==========

    setSearchTerm(term) {
        this.state.searchTerm = term;
    }

    setCategoryFilter(category) {
        this.state.categoryFilter = category;
    }

    // ========== Export/Import ==========

    exportProducts() {
        const data = this.state.exportData();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `nexora_products_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.dom.showToast('Products exported successfully!', 'success');
    }

    importProducts(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const success = this.state.importData(e.target.result);
                if (success) {
                    this.render();
                }
            } catch (error) {
                this.dom.showToast('Import failed: ' + error.message, 'error');
            }
        };
        reader.onerror = () => {
            this.dom.showToast('Failed to read file', 'error');
        };
        reader.readAsText(file);
    }

    // ========== Clear All ==========

    clearAll() {
        const success = this.state.clearAll();
        if (success) {
            this.render();
            this.cancelEdit();
        }
    }
}

/* ================================================================
   6. EVENT BINDER CLASS
   ================================================================ */
class EventBinder {
    constructor(manager, dom, state) {
        this.manager = manager;
        this.dom = dom;
        this.state = state;
        this.bindEvents();
    }

    bindEvents() {
        // Add/Update button
        if (this.dom.addBtn) {
            this.dom.addBtn.addEventListener('click', this.manager.handleAdd);
        }

        // Cancel button
        if (this.dom.cancelBtn) {
            this.dom.cancelBtn.addEventListener('click', this.manager.cancelEdit);
        }

        // Enter key on form
        document.querySelectorAll('.product-form input, .product-form select').forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.manager.handleAdd();
                }
            });
        });

        // Search with debounce
        if (this.dom.search) {
            this.dom.search.addEventListener('input',
                Utils.debounce((e) => {
                    this.manager.setSearchTerm(e.target.value);
                })
            );
        }

        // Category filter
        if (this.dom.filter) {
            this.dom.filter.addEventListener('change', (e) => {
                this.manager.setCategoryFilter(e.target.value);
            });
        }

        // Modal events
        if (this.dom.modalClose) {
            this.dom.modalClose.addEventListener('click', () => this.dom.closeModal());
        }

        if (this.dom.modal) {
            this.dom.modal.addEventListener('click', (e) => {
                if (e.target === this.dom.modal) {
                    this.dom.closeModal();
                }
            });
        }

        if (this.dom.modalSave) {
            this.dom.modalSave.addEventListener('click', () => {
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
            addBtn.addEventListener('click', () => this.manager.openAddModal());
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

            // Ctrl + S → Save
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                if (this.dom.modal?.classList.contains('active')) {
                    this.manager.saveFromModal();
                } else if (this.state.isEditing) {
                    this.manager.handleAdd();
                } else {
                    this.manager.handleAdd();
                }
            }

            // ESC → Cancel/Close
            if (e.key === 'Escape') {
                if (this.dom.modal?.classList.contains('active')) {
                    this.dom.closeModal();
                } else if (this.state.isEditing) {
                    this.manager.cancelEdit();
                }
            }

            // Ctrl + F → Focus Search
            if (e.ctrlKey && e.key === 'f') {
                e.preventDefault();
                this.dom.search?.focus();
            }

            // Ctrl + E → Export
            if (e.ctrlKey && e.key === 'e') {
                e.preventDefault();
                this.manager.exportProducts();
            }
        });
    }
}

/* ================================================================
   8. APPLICATION CLASS
   ================================================================ */
class ProductApp {
    constructor() {
        console.log(`🚀 ${CONFIG.APP_NAME} Initializing...`);

        // Initialize components
        this.state = new ProductState();
        this.dom = new DOMCache();
        this.manager = new ProductManager(this.state, this.dom);
        this.events = new EventBinder(this.manager, this.dom, this.state);
        this.shortcuts = new KeyboardShortcuts(this.manager, this.dom);

        // Expose globally
        window.productManager = this.manager;
        window.productState = this.state;
        window.productApp = this;

        // Add styles for toast
        this._injectStyles();

        console.log(`✅ ${CONFIG.APP_NAME} Ready`);
        console.log(`📦 ${this.state.count} products loaded`);
        console.log('🔧 Shortcuts: Ctrl+N (New), Ctrl+S (Save), Ctrl+E (Export), Esc (Cancel)');
        console.log('🔍 Search: Ctrl+F to focus search');
    }

    _injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
                    @keyframes slideInRight {
                        from {
                            opacity: 0;
                            transform: translateX(120%);
                        }
                        to {
                            opacity: 1;
                            transform: translateX(0);
                        }
                    }

                    .toast-item {
                        animation: slideInRight 0.4s ease;
                        transition: opacity 0.4s ease, transform 0.4s ease;
                    }

                    .btn-action {
                        padding: 6px 12px;
                        border: none;
                        border-radius: 6px;
                        font-size: 13px;
                        cursor: pointer;
                        transition: 0.3s;
                        font-family: 'Poppins', sans-serif;
                        display: inline-flex;
                        align-items: center;
                        gap: 5px;
                    }

                    .btn-action.edit {
                        background: rgba(255, 193, 7, 0.15);
                        color: #f9a825;
                    }

                    .btn-action.edit:hover {
                        background: #f9a825;
                        color: #fff;
                        transform: translateY(-2px);
                    }

                    .btn-action.delete {
                        background: rgba(255, 107, 107, 0.15);
                        color: #ff6b6b;
                    }

                    .btn-action.delete:hover {
                        background: #ff6b6b;
                        color: #fff;
                        transform: translateY(-2px);
                    }

                    .btn1 {
                        padding: 12px 25px;
                        background: #6c63ff;
                        color: #fff;
                        border: none;
                        border-radius: 10px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: 0.3s;
                        font-family: 'Poppins', sans-serif;
                        display: inline-flex;
                        align-items: center;
                        gap: 8px;
                    }

                    .btn1:hover {
                        transform: translateY(-2px);
                        box-shadow: 0 5px 20px rgba(108, 99, 255, 0.3);
                    }

                    #cancelEditBtn {
                        background: #dc3545;
                        margin-left: 10px;
                        cursor: pointer;
                        display: none;
                        padding: 12px 25px;
                        border: none;
                        border-radius: 10px;
                        color: #fff;
                        font-weight: 600;
                        transition: 0.3s;
                        font-family: 'Poppins', sans-serif;
                    }

                    #cancelEditBtn:hover {
                        transform: translateY(-2px);
                        box-shadow: 0 5px 20px rgba(220, 53, 69, 0.3);
                    }

                    .modal-overlay {
                        display: none;
                        position: fixed;
                        top: 0;
                        left: 0;
                        width: 100%;
                        height: 100%;
                        background: rgba(0, 0, 0, 0.5);
                        backdrop-filter: blur(4px);
                        z-index: 9999;
                        justify-content: center;
                        align-items: center;
                        animation: fadeIn 0.3s ease;
                    }

                    .modal-overlay.active {
                        display: flex;
                    }

                    @keyframes fadeIn {
                        from {
                            opacity: 0;
                            transform: scale(0.95);
                        }
                        to {
                            opacity: 1;
                            transform: scale(1);
                        }
                    }

                    .modal-content {
                        background: var(--bg-card, #fff);
                        border-radius: 15px;
                        padding: 35px;
                        max-width: 500px;
                        width: 92%;
                        position: relative;
                        box-shadow: 0 30px 80px rgba(0,0,0,0.2);
                        max-height: 90vh;
                        overflow-y: auto;
                    }

                    .modal-close {
                        position: absolute;
                        top: 15px;
                        right: 20px;
                        font-size: 28px;
                        cursor: pointer;
                        transition: 0.3s;
                        color: var(--text-light, #666);
                        line-height: 1;
                    }

                    .modal-close:hover {
                        transform: rotate(90deg);
                        color: #6c63ff;
                    }

                    .modal-content .form-group {
                        margin-bottom: 15px;
                    }

                    .modal-content .form-group label {
                        display: block;
                        font-weight: 600;
                        font-size: 14px;
                        margin-bottom: 5px;
                        color: var(--text, #222);
                    }

                    .modal-content .form-group input,
                    .modal-content .form-group select {
                        width: 100%;
                        padding: 12px 16px;
                        border: 2px solid var(--border, #e0e0e0);
                        border-radius: 10px;
                        font-size: 14px;
                        font-family: 'Poppins', sans-serif;
                        background: var(--bg, #f8f9fa);
                        color: var(--text, #222);
                        transition: 0.3s;
                    }

                    .modal-content .form-group input:focus,
                    .modal-content .form-group select:focus {
                        border-color: #6c63ff;
                        outline: none;
                        box-shadow: 0 0 0 4px rgba(108, 99, 255, 0.1);
                    }

                    .modal-content .btn-submit {
                        width: 100%;
                        padding: 14px;
                        background: #6c63ff;
                        color: #fff;
                        border: none;
                        border-radius: 10px;
                        font-weight: 600;
                        font-size: 16px;
                        cursor: pointer;
                        transition: 0.3s;
                        font-family: 'Poppins', sans-serif;
                        margin-top: 10px;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        gap: 8px;
                    }

                    .modal-content .btn-submit:hover {
                        transform: translateY(-2px);
                        box-shadow: 0 8px 25px rgba(108, 99, 255, 0.3);
                    }
                `;
        document.head.appendChild(style);
    }
}

/* ================================================================
   9. EXPOSE GLOBALS
   ================================================================ */
// For inline onclick handlers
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

window.handleAddProduct = function() {
    if (window.productManager) {
        window.productManager.handleAdd();
    }
};

window.exportProducts = function() {
    if (window.productManager) {
        window.productManager.exportProducts();
    }
};

window.importProducts = function(event) {
    if (window.productManager) {
        window.productManager.importProducts(event.target.files[0]);
    }
};

window.clearAllProducts = function() {
    if (window.productManager) {
        window.productManager.clearAll();
    }
};

/* ================================================================
   10. INITIALIZATION
   ================================================================ */
let app = null;

function initApp() {
    if (!app) {
        app = new ProductApp();
    }
    return app;
}

// Wait for DOM
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// Handle page visibility (refresh data on tab switch)
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && window.productState) {
        window.productState.load();
        window.productManager?.render();
    }
});

console.log('📦 Product Admin Module Loaded');
console.log('💡 Available: window.productManager, window.productState');
console.log('📤 Export: window.exportProducts()');
console.log('📥 Import: <input type="file" onchange="importProducts(event)" accept=".json">');

/* ================================================================
   END OF JAVASCRIPT
   ================================================================ */