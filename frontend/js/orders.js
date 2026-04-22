/**
 * ملف إدارة الطلبات
 */

// تحميل طلبات المستخدم
async function loadUserOrders() {
    if (!appState.currentUser) {
        document.getElementById('ordersContainer').innerHTML = `
            <div class="no-orders">
                <i class="fas fa-user-lock"></i>
                <p>الرجاء تسجيل الدخول لعرض الطلبات</p>
                <button onclick="showModal('loginModal')" class="btn btn-primary">
                    <i class="fas fa-sign-in-alt"></i>
                    تسجيل الدخول
                </button>
            </div>
        `;
        return;
    }
    
    try {
        const orders = await apiRequest(`/orders/user/${appState.currentUser.id}`);
        displayUserOrders(orders);
    } catch (error) {
        console.error('خطأ في تحميل الطلبات:', error);
        document.getElementById('ordersContainer').innerHTML = `
            <div class="no-orders">
                <i class="fas fa-exclamation-circle"></i>
                <p>حدث خطأ في تحميل الطلبات</p>
                <button onclick="loadUserOrders()" class="btn btn-outline">
                    <i class="fas fa-redo"></i>
                    إعادة المحاولة
                </button>
            </div>
        `;
    }
}

// عرض طلبات المستخدم
function displayUserOrders(orders) {
    const container = document.getElementById('ordersContainer');
    
    if (!orders || orders.length === 0) {
        container.innerHTML = `
            <div class="no-orders">
                <i class="fas fa-clipboard-list"></i>
                <p>لا توجد طلبات سابقة</p>
                <a href="#products" class="btn btn-primary" onclick="navigateTo('products')">
                    <i class="fas fa-shopping-bag"></i>
                    ابدأ التسوق الآن
                </a>
            </div>
        `;
        return;
    }
    
    // ترتيب الطلبات من الأحدث إلى الأقدم
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const ordersHTML = orders.map(order => `
        <div class="order-card">
            <div class="order-header">
                <div>
                    <span class="order-id">طلب رقم: #${order.id}</span>
                    <span class="order-date">${formatDate(order.createdAt)}</span>
                </div>
                <div class="order-status status-${order.status}">
                    ${getStatusText(order.status)}
                </div>
            </div>
            
            <div class="order-items">
                ${order.items.map(item => `
                    <div class="order-item">
                        <div class="order-item-name">
                            <strong>${item.name}</strong>
                            <span>× ${item.quantity}</span>
                        </div>
                        <div class="order-item-price">
                            ${(item.price * item.quantity).toFixed(2)} ر.س
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <div class="order-footer">
                <div class="order-address">
                    <strong>عنوان الشحن:</strong>
                    <p>${order.shippingAddress}</p>
                </div>
                <div class="order-total">
                    الإجمالي: ${order.total.toFixed(2)} ر.س
                </div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = ordersHTML;
}

// تحميل جميع الطلبات (للمسؤولين)
async function loadAllOrders() {
    try {
        const orders = await apiRequest('/orders');
        return orders;
    } catch (error) {
        console.error('خطأ في تحميل جميع الطلبات:', error);
        throw error;
    }
}

// تحديث حالة الطلب (للمسؤولين)
async function updateOrderStatus(orderId, status) {
    try {
        await apiRequest(`/orders/${orderId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status })
        });
        
        showAlert('تم تحديث حالة الطلب بنجاح', 'success');
        return true;
    } catch (error) {
        console.error('خطأ في تحديث حالة الطلب:', error);
        showAlert(error.message || 'حدث خطأ في تحديث حالة الطلب', 'error');
        return false;
    }
}

// تنسيق التاريخ
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// تحويل حالة الطلب إلى نص عربي
function getStatusText(status) {
    const statusMap = {
        'pending': 'قيد الانتظار',
        'processing': 'قيد المعالجة',
        'shipped': 'تم الشحن',
        'delivered': 'تم التوصيل',
        'cancelled': 'ملغي'
    };
    
    return statusMap[status] || status;
}

// تصدير الدوال للاستخدام في ملفات أخرى
window.loadUserOrders = loadUserOrders;
window.loadAllOrders = loadAllOrders;
window.updateOrderStatus = updateOrderStatus;