/**
 * الملف الرئيسي للتطبيق
 * يحتوي على الدوال المشتركة وإدارة الحالة
 */

// الحالة العامة للتطبيق
const appState = {
    currentUser: null,
    cart: [],
    currentPage: 'home',
    isLoading: false
};

// عناصر DOM الأساسية
const DOM = {
    navLinks: document.querySelectorAll('.nav-link'),
    pages: document.querySelectorAll('.page'),
    menuToggle: document.getElementById('menuToggle'),
    navLinksContainer: document.getElementById('navLinks'),
    searchInput: document.getElementById('searchInput'),
    searchBtn: document.getElementById('searchBtn'),
    categoryFilter: document.getElementById('categoryFilter'),
    sortSelect: document.getElementById('sortSelect')
};

// تهيئة المستمعين للأحداث
function setupEventListeners() {
    // تبديل القائمة في الأجهزة المحمولة
    if (DOM.menuToggle) {
        DOM.menuToggle.addEventListener('click', toggleMobileMenu);
    }

    // التنقل بين الصفحات
    DOM.navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const pageId = this.getAttribute('href').substring(1);
            navigateTo(pageId);
            if (window.innerWidth <= 991) {
                DOM.navLinksContainer.classList.remove('active');
            }
        });
    });

    // البحث عن المنتجات
    if (DOM.searchBtn) {
        DOM.searchBtn.addEventListener('click', handleSearch);
    }

    if (DOM.searchInput) {
        DOM.searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                handleSearch();
            }
        });
    }

    // تصفية حسب الفئة
    if (DOM.categoryFilter) {
        DOM.categoryFilter.addEventListener('change', handleCategoryFilter);
    }

    // الترتيب
    if (DOM.sortSelect) {
        DOM.sortSelect.addEventListener('change', handleSort);
    }

    // زر ابدأ التسوق
    const shopNowBtn = document.getElementById('shopNowBtn');
    if (shopNowBtn) {
        shopNowBtn.addEventListener('click', () => navigateTo('products'));
    }

    // أزرار تسجيل الدخول والتسجيل
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    const logoutBtn = document.getElementById('logoutBtn');

    if (loginBtn) loginBtn.addEventListener('click', () => showModal('loginModal'));
    if (registerBtn) registerBtn.addEventListener('click', () => showModal('registerModal'));
    if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

    // إغلاق النماذج
    const closeButtons = document.querySelectorAll('.modal-close');
    closeButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            hideModal(modal.id);
        });
    });

    // التبديل بين نماذج المصادقة
    const showRegisterFromLogin = document.getElementById('showRegisterFromLogin');
    const showLoginFromRegister = document.getElementById('showLoginFromRegister');

    if (showRegisterFromLogin) {
        showRegisterFromLogin.addEventListener('click', (e) => {
            e.preventDefault();
            hideModal('loginModal');
            showModal('registerModal');
        });
    }

    if (showLoginFromRegister) {
        showLoginFromRegister.addEventListener('click', (e) => {
            e.preventDefault();
            hideModal('registerModal');
            showModal('loginModal');
        });
    }

    // النقر خارج النموذج لإغلاقه
    window.addEventListener('click', function(e) {
        const modals = document.querySelectorAll('.modal.active');
        modals.forEach(modal => {
            if (e.target === modal) {
                hideModal(modal.id);
            }
        });
    });

    // تحديث عدد العناصر في العربة عند تحميل الصفحة
    updateCartCount();
}

// تبديل القائمة في الأجهزة المحمولة
function toggleMobileMenu() {
    DOM.navLinksContainer.classList.toggle('active');
}

// التنقل بين الصفحات
function navigateTo(pageId) {
    // تحديث الروابط النشطة
    DOM.navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${pageId}`) {
            link.classList.add('active');
        }
    });

    // إخفاء جميع الصفحات
    DOM.pages.forEach(page => {
        page.classList.remove('active');
    });

    // إظهار الصفحة المطلوبة
    const targetPage = document.getElementById(`${pageId}Page`);
    if (targetPage) {
        targetPage.classList.add('active');
        appState.currentPage = pageId;
        
        // تحميل محتوى الصفحة حسب الحاجة
        switch(pageId) {
            case 'products':
                loadAllProducts();
                break;
            case 'cart':
                loadCart();
                break;
            case 'orders':
                loadUserOrders();
                break;
            case 'admin':
                if (appState.currentUser?.role === 'admin') {
                    loadAdminProducts();
                } else {
                    navigateTo('home');
                }
                break;
        }
    } else {
        // إذا لم توجد الصفحة، الانتقال إلى الرئيسية
        navigateTo('home');
    }
}

// البحث عن المنتجات
function handleSearch() {
    const query = DOM.searchInput.value.trim();
    if (query) {
        navigateTo('products');
        // سيتم تنفيذ البحث في ملف products.js
        if (window.searchProducts) {
            window.searchProducts(query);
        }
    }
}

// تصفية حسب الفئة
function handleCategoryFilter() {
    const category = DOM.categoryFilter.value;
    navigateTo('products');
    if (window.filterProductsByCategory) {
        window.filterProductsByCategory(category);
    }
}

// ترتيب المنتجات
function handleSort() {
    const sortBy = DOM.sortSelect.value;
    if (window.sortProducts) {
        window.sortProducts(sortBy);
    }
}

// إظهار النموذج
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

// إخفاء النموذج
function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

// إظهار التنبيه
function showAlert(message, type = 'info', duration = 5000) {
    const alertContainer = document.getElementById('alertContainer');
    if (!alertContainer) return;

    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    
    let icon = 'info-circle';
    switch(type) {
        case 'success': icon = 'check-circle'; break;
        case 'error': icon = 'exclamation-circle'; break;
        case 'warning': icon = 'exclamation-triangle'; break;
        default: icon = 'info-circle';
    }

    alert.innerHTML = `
        <i class="fas fa-${icon}"></i>
        <span>${message}</span>
        <button class="alert-close">
            <i class="fas fa-times"></i>
        </button>
    `;

    alertContainer.appendChild(alert);

    // إغلاق التنبيه
    const closeBtn = alert.querySelector('.alert-close');
    closeBtn.addEventListener('click', () => {
        alert.remove();
    });

    // إزالة التنبيه تلقائياً بعد المدة المحددة
    if (duration > 0) {
        setTimeout(() => {
            if (alert.parentNode) {
                alert.remove();
            }
        }, duration);
    }

    // إزالة التنبيه عند النقر عليه
    alert.addEventListener('click', (e) => {
        if (e.target === alert || e.target.closest('.alert-close')) {
            alert.remove();
        }
    });
}

// إظهار شاشة التحميل
function showLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.style.display = 'flex';
        appState.isLoading = true;
    }
}

// إخفاء شاشة التحميل
function hideLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.style.display = 'none';
        appState.isLoading = false;
    }
}

// طلب API
async function apiRequest(endpoint, options = {}) {
    const baseUrl = 'http://localhost:3000/api';
    const defaultHeaders = {
        'Content-Type': 'application/json',
    };

    // إضافة التوكن إذا كان المستخدم مسجلاً
    const token = localStorage.getItem('token');
    if (token) {
        defaultHeaders['Authorization'] = `Bearer ${token}`;
    }

    // إضافة معلومات المستخدم إذا كانت متاحة
    if (appState.currentUser) {
        defaultHeaders['User-Id'] = appState.currentUser.id;
        defaultHeaders['User-Role'] = appState.currentUser.role;
    }

    const config = {
        headers: { ...defaultHeaders, ...options.headers },
        ...options
    };

    try {
        showLoading();
        const response = await fetch(`${baseUrl}${endpoint}`, config);
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `خطأ في الطلب: ${response.status}`);
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('خطأ في طلب API:', error);
        showAlert(error.message, 'error');
        throw error;
    } finally {
        hideLoading();
    }
}

// تحديث عداد العربة
function updateCartCount() {
    const cartCount = document.querySelector('.cart-count');
    if (cartCount) {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCount.textContent = totalItems;
    }
}

// إضافة عنصر إلى العربة
function addToCart(product, quantity = 1) {
    try {
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
        
        // التحقق مما إذا كان المنتج موجوداً بالفعل
        const existingItemIndex = cart.findIndex(item => item.productId === product.id);
        
        if (existingItemIndex > -1) {
            // تحديث الكمية
            cart[existingItemIndex].quantity += quantity;
        } else {
            // إضافة منتج جديد
            cart.push({
                productId: product.id,
                name: product.name,
                price: product.price,
                image: product.image,
                quantity: quantity,
                maxQuantity: product.stock
            });
        }
        
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartCount();
        
        if (appState.currentPage === 'cart') {
            loadCart();
        }
        
        showAlert(`تم إضافة ${product.name} إلى العربة`, 'success');
        
        return true;
    } catch (error) {
        console.error('خطأ في إضافة المنتج إلى العربة:', error);
        showAlert('حدث خطأ أثناء إضافة المنتج إلى العربة', 'error');
        return false;
    }
}

// إزالة عنصر من العربة
function removeFromCart(productId) {
    try {
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
        cart = cart.filter(item => item.productId !== productId);
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartCount();
        
        if (appState.currentPage === 'cart') {
            loadCart();
        }
        
        showAlert('تم إزالة المنتج من العربة', 'success');
        
        return true;
    } catch (error) {
        console.error('خطأ في إزالة المنتج من العربة:', error);
        showAlert('حدث خطأ أثناء إزالة المنتج من العربة', 'error');
        return false;
    }
}

// تحديث كمية العنصر في العربة
function updateCartItemQuantity(productId, quantity) {
    try {
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const itemIndex = cart.findIndex(item => item.productId === productId);
        
        if (itemIndex > -1) {
            if (quantity <= 0) {
                return removeFromCart(productId);
            }
            
            if (quantity > cart[itemIndex].maxQuantity) {
                showAlert(`الكمية المتاحة: ${cart[itemIndex].maxQuantity}`, 'warning');
                quantity = cart[itemIndex].maxQuantity;
            }
            
            cart[itemIndex].quantity = quantity;
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartCount();
            
            if (appState.currentPage === 'cart') {
                loadCart();
            }
        }
        
        return true;
    } catch (error) {
        console.error('خطأ في تحديث كمية المنتج:', error);
        showAlert('حدث خطأ أثناء تحديث كمية المنتج', 'error');
        return false;
    }
}

// تسجيل الخروج
async function handleLogout() {
    try {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        appState.currentUser = null;
        
        // تحديث واجهة المستخدم
        document.getElementById('authButtons').classList.remove('hidden');
        document.getElementById('userMenu').classList.add('hidden');
        document.getElementById('adminLink').classList.add('hidden');
        
        // إعادة التوجيه إلى الصفحة الرئيسية
        navigateTo('home');
        
        showAlert('تم تسجيل الخروج بنجاح', 'success');
    } catch (error) {
        console.error('خطأ في تسجيل الخروج:', error);
        showAlert('حدث خطأ أثناء تسجيل الخروج', 'error');
    }
}

// التحقق من حالة المصادقة
async function checkAuthStatus() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        try {
            const response = await apiRequest('/auth/verify');
            if (response.valid) {
                appState.currentUser = response.user;
                
                // تحديث واجهة المستخدم
                document.getElementById('authButtons').classList.add('hidden');
                document.getElementById('userMenu').classList.remove('hidden');
                document.getElementById('userName').textContent = response.user.name;
                
                if (response.user.role === 'admin') {
                    document.getElementById('adminLink').classList.remove('hidden');
                }
                
                return true;
            }
        } catch (error) {
            // التوكن غير صالح، تنظيف التخزين المحلي
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
    }
    
    return false;
}

// تصدير الدوال والكائنات لاستخدامها في ملفات أخرى
window.appState = appState;
window.DOM = DOM;
window.navigateTo = navigateTo;
window.showModal = showModal;
window.hideModal = hideModal;
window.showAlert = showAlert;
window.apiRequest = apiRequest;
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateCartItemQuantity = updateCartItemQuantity;