/**
 * ملف لوحة تحكم المسؤول
 */

// تهيئة لوحة التحكم
function initAdminPanel() {
    setupAdminTabs();
    
    if (appState.currentUser?.role === 'admin') {
        loadAdminProducts();
        setupAdminEvents();
    }
}

// إعداد تبويبات لوحة التحكم
function setupAdminTabs() {
    const tabs = document.querySelectorAll('.admin-tab');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            // إزالة النشاط من جميع التبويبات
            tabs.forEach(t => t.classList.remove('active'));
            
            // إضافة النشاط للتبويب المحدد
            this.classList.add('active');
            
            // إظهار المحتوى المناسب
            const tabId = this.getAttribute('data-tab');
            const tabContents = document.querySelectorAll('.admin-tab-content');
            
            tabContents.forEach(content => {
                content.classList.remove('active');
            });
            
            document.getElementById(tabId).classList.add('active');
            
            // تحميل المحتوى حسب التبويب
            switch(tabId) {
                case 'productsTab':
                    loadAdminProducts();
                    break;
                case 'ordersTab':
                    loadAdminOrders();
                    break;
                case 'statsTab':
                    loadAdminStats();
                    break;
            }
        });
    });
}

// تحميل المنتجات في لوحة التحكم
async function loadAdminProducts() {
    try {
        const products = await apiRequest('/products');
        displayAdminProducts(products);
    } catch (error) {
        console.error('خطأ في تحميل المنتجات للإدارة:', error);
        document.getElementById('adminProducts').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <p>حدث خطأ في تحميل المنتجات</p>
                <button onclick="loadAdminProducts()" class="btn btn-outline">
                    <i class="fas fa-redo"></i>
                    إعادة المحاولة
                </button>
            </div>
        `;
    }
}

// عرض المنتجات في لوحة التحكم
function displayAdminProducts(products) {
    const container = document.getElementById('adminProducts');
    
    if (!products || products.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-box-open"></i>
                <p>لا توجد منتجات متاحة</p>
                <button onclick="addNewProduct()" class="btn btn-primary">
                    <i class="fas fa-plus"></i>
                    إضافة منتج جديد
                </button>
            </div>
        `;
        return;
    }
    
    const productsHTML = products.map(product => `
        <div class="admin-product-card" data-product-id="${product.id}">
            <div class="admin-product-image">
                <img src="${product.image || 'https://via.placeholder.com/100x100?text=No+Image'}" 
                     alt="${product.name}"
                     onerror="this.src='https://via.placeholder.com/100x100?text=No+Image'">
            </div>
            <div class="admin-product-info">
                <h4>${product.name}</h4>
                <p>${product.description.substring(0, 100)}${product.description.length > 100 ? '...' : ''}</p>
                <div class="admin-product-meta">
                    <span class="product-price">${product.price.toFixed(2)} ر.س</span>
                    <span class="product-stock">المخزون: ${product.stock}</span>
                    <span class="product-category">${product.category}</span>
                </div>
            </div>
            <div class="admin-product-stats">
                <div class="product-rating">
                    <i class="fas fa-star"></i>
                    ${product.rating || '0.0'}
                </div>
                <div class="product-date">
                    ${new Date(product.createdAt).toLocaleDateString('ar-SA')}
                </div>
            </div>
            <div class="admin-product-actions">
                <button class="btn btn-outline btn-sm" onclick="editProduct(${product.id})">
                    <i class="fas fa-edit"></i>
                    تعديل
                </button>
                <button class="btn btn-danger btn-sm" onclick="deleteProduct(${product.id})">
                    <i class="fas fa-trash"></i>
                    حذف
                </button>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = productsHTML;
}

// تحميل الطلبات في لوحة التحكم
async function loadAdminOrders() {
    try {
        const orders = await loadAllOrders();
        displayAdminOrders(orders);
    } catch (error) {
        console.error('خطأ في تحميل الطلبات للإدارة:', error);
        document.getElementById('adminOrders').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <p>حدث خطأ في تحميل الطلبات</p>
                <button onclick="loadAdminOrders()" class="btn btn-outline">
                    <i class="fas fa-redo"></i>
                    إعادة المحاولة
                </button>
            </div>
        `;
    }
}

// عرض الطلبات في لوحة التحكم
function displayAdminOrders(orders) {
    const container = document.getElementById('adminOrders');
    
    if (!orders || orders.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-clipboard-list"></i>
                <p>لا توجد طلبات متاحة</p>
            </div>
        `;
        return;
    }
    
    // ترتيب الطلبات من الأحدث إلى الأقدم
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const ordersHTML = orders.map(order => `
        <div class="admin-order-card" data-order-id="${order.id}">
            <div class="admin-order-info">
                <h4>طلب رقم: #${order.id}</h4>
                <p>المستخدم: ${order.userId}</p>
                <p>تاريخ الطلب: ${formatDate(order.createdAt)}</p>
                <p>العنوان: ${order.shippingAddress.substring(0, 50)}${order.shippingAddress.length > 50 ? '...' : ''}</p>
            </div>
            <div class="admin-order-details">
                <div class="order-total">${order.total.toFixed(2)} ر.س</div>
                <div class="order-items-count">${order.items.length} منتج</div>
            </div>
            <div class="admin-order-status">
                <select class="status-select" data-order-id="${order.id}" onchange="updateAdminOrderStatus(${order.id}, this.value)">
                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>قيد الانتظار</option>
                    <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>قيد المعالجة</option>
                    <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>تم الشحن</option>
                    <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>تم التوصيل</option>
                    <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>ملغي</option>
                </select>
            </div>
            <div class="admin-order-actions">
                <button class="btn btn-outline btn-sm" onclick="viewOrderDetails(${order.id})">
                    <i class="fas fa-eye"></i>
                    تفاصيل
                </button>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = ordersHTML;
}

// تحميل الإحصائيات في لوحة التحكم
async function loadAdminStats() {
    try {
        const stats = await apiRequest('/orders/stats/overview');
        displayAdminStats(stats);
    } catch (error) {
        console.error('خطأ في تحميل الإحصائيات:', error);
        document.getElementById('statsGrid').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <p>حدث خطأ في تحميل الإحصائيات</p>
                <button onclick="loadAdminStats()" class="btn btn-outline">
                    <i class="fas fa-redo"></i>
                    إعادة المحاولة
                </button>
            </div>
        `;
    }
}

// عرض الإحصائيات في لوحة التحكم
function displayAdminStats(stats) {
    const container = document.getElementById('statsGrid');
    
    const statsHTML = `
        <div class="stat-card">
            <i class="fas fa-shopping-cart"></i>
            <div class="stat-value">${stats.totalOrders || 0}</div>
            <div class="stat-label">إجمالي الطلبات</div>
        </div>
        
        <div class="stat-card">
            <i class="fas fa-clock"></i>
            <div class="stat-value">${stats.pendingOrders || 0}</div>
            <div class="stat-label">طلبات قيد الانتظار</div>
        </div>
        
        <div class="stat-card">
            <i class="fas fa-money-bill-wave"></i>
            <div class="stat-value">${(stats.totalRevenue || 0).toFixed(2)} ر.س</div>
            <div class="stat-label">إجمالي الإيرادات</div>
        </div>
        
        <div class="stat-card">
            <i class="fas fa-chart-line"></i>
            <div class="stat-value">${Object.keys(stats.monthlyData || {}).length}</div>
            <div class="stat-label">شهر في الإحصائيات</div>
        </div>
        
        <div class="stat-card stat-wide">
            <h4>الإيرادات الشهرية</h4>
            <div class="monthly-chart">
                ${Object.entries(stats.monthlyData || {}).map(([month, data]) => `
                    <div class="month-item">
                        <div class="month-name">${month}</div>
                        <div class="month-bar-container">
                            <div class="month-bar" style="width: ${(data.revenue / (stats.totalRevenue || 1)) * 100}%"></div>
                        </div>
                        <div class="month-value">${data.revenue.toFixed(2)} ر.س</div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    
    container.innerHTML = statsHTML;
}

// تحديث حالة الطلب من لوحة التحكم
async function updateAdminOrderStatus(orderId, status) {
    const success = await updateOrderStatus(orderId, status);
    if (success) {
        // تحديث عرض الطلبات
        loadAdminOrders();
    }
}

// عرض تفاصيل الطلب
async function viewOrderDetails(orderId) {
    try {
        const order = await apiRequest(`/orders/${orderId}`);
        
        // إنشاء نافذة تفاصيل الطلب
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h2>تفاصيل الطلب #${order.id}</h2>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="order-details">
                        <div class="order-info-section">
                            <h3>معلومات الطلب</h3>
                            <div class="info-grid">
                                <div class="info-item">
                                    <strong>رقم الطلب:</strong>
                                    <span>#${order.id}</span>
                                </div>
                                <div class="info-item">
                                    <strong>تاريخ الطلب:</strong>
                                    <span>${formatDate(order.createdAt)}</span>
                                </div>
                                <div class="info-item">
                                    <strong>حالة الطلب:</strong>
                                    <span class="order-status status-${order.status}">
                                        ${getStatusText(order.status)}
                                    </span>
                                </div>
                                <div class="info-item">
                                    <strong>الإجمالي:</strong>
                                    <span>${order.total.toFixed(2)} ر.س</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="order-items-section">
                            <h3>المنتجات</h3>
                            <div class="order-items-list">
                                ${order.items.map(item => `
                                    <div class="order-detail-item">
                                        <div class="item-image">
                                            <img src="${item.image}" 
                                                 alt="${item.name}"
                                                 onerror="this.src='https://via.placeholder.com/50x50?text=No+Image'">
                                        </div>
                                        <div class="item-info">
                                            <h4>${item.name}</h4>
                                            <div class="item-meta">
                                                <span>${item.price.toFixed(2)} ر.س × ${item.quantity}</span>
                                                <span>${(item.price * item.quantity).toFixed(2)} ر.س</span>
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                        
                        <div class="order-address-section">
                            <h3>عنوان الشحن</h3>
                            <p>${order.shippingAddress}</p>
                        </div>
                        
                        ${appState.currentUser?.role === 'admin' ? `
                            <div class="order-actions">
                                <h3>تغيير الحالة</h3>
                                <div class="status-buttons">
                                    <button class="btn btn-outline btn-sm" onclick="updateAdminOrderStatus(${order.id}, 'pending')">
                                        قيد الانتظار
                                    </button>
                                    <button class="btn btn-outline btn-sm" onclick="updateAdminOrderStatus(${order.id}, 'processing')">
                                        قيد المعالجة
                                    </button>
                                    <button class="btn btn-outline btn-sm" onclick="updateAdminOrderStatus(${order.id}, 'shipped')">
                                        تم الشحن
                                    </button>
                                    <button class="btn btn-outline btn-sm" onclick="updateAdminOrderStatus(${order.id}, 'delivered')">
                                        تم التوصيل
                                    </button>
                                    <button class="btn btn-outline btn-sm" onclick="updateAdminOrderStatus(${order.id}, 'cancelled')">
                                        إلغاء
                                    </button>
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        // إضافة تنسيقات تفاصيل الطلب
        const styles = document.createElement('style');
        styles.textContent = `
            .order-details {
                display: flex;
                flex-direction: column;
                gap: 30px;
            }
            
            .info-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 15px;
                padding: 20px;
                background-color: #f8f9fa;
                border-radius: var(--radius);
            }
            
            .info-item {
                display: flex;
                flex-direction: column;
                gap: 5px;
            }
            
            .order-items-list {
                display: flex;
                flex-direction: column;
                gap: 15px;
                max-height: 300px;
                overflow-y: auto;
                padding: 10px;
            }
            
            .order-detail-item {
                display: flex;
                align-items: center;
                gap: 15px;
                padding: 15px;
                border: 1px solid var(--border-color);
                border-radius: var(--radius);
            }
            
            .item-image {
                width: 50px;
                height: 50px;
                border-radius: var(--radius);
                overflow: hidden;
            }
            
            .item-image img {
                width: 100%;
                height: 100%;
                object-fit: cover;
            }
            
            .item-info {
                flex: 1;
            }
            
            .item-meta {
                display: flex;
                justify-content: space-between;
                margin-top: 5px;
                color: var(--gray-color);
            }
            
            .order-address-section {
                padding: 20px;
                background-color: #f8f9fa;
                border-radius: var(--radius);
            }
            
            .status-buttons {
                display: flex;
                gap: 10px;
                flex-wrap: wrap;
                margin-top: 10px;
            }
            
            .stat-wide {
                grid-column: 1 / -1;
            }
            
            .monthly-chart {
                margin-top: 20px;
            }
            
            .month-item {
                display: flex;
                align-items: center;
                gap: 15px;
                margin-bottom: 10px;
            }
            
            .month-name {
                min-width: 100px;
                font-weight: 600;
            }
            
            .month-bar-container {
                flex: 1;
                height: 20px;
                background-color: #e9ecef;
                border-radius: 10px;
                overflow: hidden;
            }
            
            .month-bar {
                height: 100%;
                background-color: var(--primary-color);
                transition: width 0.3s ease;
            }
            
            .month-value {
                min-width: 100px;
                text-align: left;
            }
        `;
        
        modal.appendChild(styles);
        
        // إغلاق النافذة عند النقر خارجها
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.remove();
                document.body.style.overflow = 'auto';
            }
        });
        
    } catch (error) {
        console.error('خطأ في تحميل تفاصيل الطلب:', error);
        showAlert('حدث خطأ في تحميل تفاصيل الطلب', 'error');
    }
}

// إعداد أحداث لوحة التحكم
function setupAdminEvents() {
    // زر إضافة منتج جديد
    document.getElementById('addProductBtn')?.addEventListener('click', addNewProduct);
}

// تصدير الدوال للاستخدام في ملفات أخرى
window.initAdminPanel = initAdminPanel;
window.updateAdminOrderStatus = updateAdminOrderStatus;
window.viewOrderDetails = viewOrderDetails;

// إضافة تنسيقات إضافية للوحة التحكم
const adminStyles = `
    <style>
        .admin-product-meta {
            display: flex;
            gap: 15px;
            margin-top: 10px;
            font-size: 0.875rem;
            color: var(--gray-color);
        }
        
        .admin-product-stats {
            display: flex;
            flex-direction: column;
            gap: 10px;
            align-items: center;
        }
        
        .admin-order-info {
            flex: 1;
        }
        
        .admin-order-details {
            display: flex;
            flex-direction: column;
            gap: 10px;
            align-items: center;
        }
        
        .order-items-count {
            font-size: 0.875rem;
            color: var(--gray-color);
        }
        
        .admin-order-status select {
            padding: 8px 12px;
            border: 2px solid var(--border-color);
            border-radius: var(--radius);
            background-color: white;
            font-size: 0.875rem;
            min-width: 150px;
        }
        
        .admin-product-actions,
        .admin-order-actions {
            display: flex;
            gap: 10px;
        }
        
        @media (max-width: 991px) {
            .admin-product-card,
            .admin-order-card {
                grid-template-columns: 1fr;
                text-align: center;
                gap: 15px;
            }
            
            .admin-product-meta {
                justify-content: center;
            }
            
            .admin-product-actions,
            .admin-order-actions {
                justify-content: center;
            }
        }
    </style>
`;

// إضافة التنسيقات إلى head
document.head.insertAdjacentHTML('beforeend', adminStyles);

// تهيئة لوحة التحكم عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    if (appState.currentUser?.role === 'admin') {
        initAdminPanel();
    }
});