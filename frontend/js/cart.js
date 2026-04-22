/**
 * ملف إدارة عربة التسوق
 */

// تحميل محتوى العربة
function loadCart() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    displayCartItems(cart);
    updateCartSummary(cart);
}

// عرض عناصر العربة
function displayCartItems(cart) {
    const container = document.getElementById('cartItems');
    const emptyCart = document.getElementById('emptyCart');
    
    if (!cart || cart.length === 0) {
        if (container) container.innerHTML = '';
        if (emptyCart) emptyCart.classList.remove('hidden');
        document.getElementById('checkoutBtn').disabled = true;
        return;
    }
    
    if (emptyCart) emptyCart.classList.add('hidden');
    
    const cartItemsHTML = cart.map(item => `
        <div class="cart-item" data-product-id="${item.productId}">
            <div class="cart-item-image">
                <img src="${item.image}" 
                     alt="${item.name}"
                     onerror="this.src='https://via.placeholder.com/100x100?text=No+Image'">
            </div>
            <div class="cart-item-details">
                <h3>${item.name}</h3>
                <div class="cart-item-price">${item.price.toFixed(2)} ر.س</div>
                <div class="cart-item-stock">
                    ${item.maxQuantity > 0 ? `الحد الأقصى: ${item.maxQuantity}` : 'نفذت الكمية'}
                </div>
            </div>
            <div class="cart-item-controls">
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="updateCartItemQuantity(${item.productId}, ${item.quantity - 1})">
                        <i class="fas fa-minus"></i>
                    </button>
                    <input type="number" 
                           class="quantity-input" 
                           value="${item.quantity}" 
                           min="1" 
                           max="${item.maxQuantity}"
                           onchange="updateCartItemQuantity(${item.productId}, parseInt(this.value))">
                    <button class="quantity-btn" onclick="updateCartItemQuantity(${item.productId}, ${item.quantity + 1})">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
                <div class="cart-item-total">
                    <strong>المجموع: ${(item.price * item.quantity).toFixed(2)} ر.س</strong>
                </div>
                <button class="remove-btn" onclick="removeFromCart(${item.productId})">
                    <i class="fas fa-trash"></i>
                    إزالة
                </button>
            </div>
        </div>
    `).join('');
    
    if (container) {
        container.innerHTML = cartItemsHTML;
    }
    
    document.getElementById('checkoutBtn').disabled = false;
}

// تحديث ملخص العربة
function updateCartSummary(cart) {
    if (!cart || cart.length === 0) {
        document.getElementById('summaryCount').textContent = '0';
        document.getElementById('summaryTotal').textContent = '0.00 ر.س';
        document.getElementById('summaryShipping').textContent = '0.00 ر.س';
        document.getElementById('summaryGrandTotal').textContent = '0.00 ر.س';
        return;
    }
    
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shipping = subtotal > 500 ? 0 : 25; // شحن مجاني للطلبات فوق 500 ر.س
    const grandTotal = subtotal + shipping;
    
    document.getElementById('summaryCount').textContent = totalItems;
    document.getElementById('summaryTotal').textContent = subtotal.toFixed(2) + ' ر.س';
    document.getElementById('summaryShipping').textContent = shipping.toFixed(2) + ' ر.س';
    document.getElementById('summaryGrandTotal').textContent = grandTotal.toFixed(2) + ' ر.س';
    
    // تحديث قيم نموذج إتمام الشراء
    document.getElementById('checkoutTotal').textContent = subtotal.toFixed(2) + ' ر.س';
    document.getElementById('checkoutShipping').textContent = shipping.toFixed(2) + ' ر.س';
    document.getElementById('checkoutGrandTotal').textContent = grandTotal.toFixed(2) + ' ر.س';
}

// إتمام عملية الشراء
document.getElementById('checkoutBtn')?.addEventListener('click', function() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    if (cart.length === 0) {
        showAlert('عربة التسوق فارغة', 'warning');
        return;
    }
    
    if (!appState.currentUser) {
        showAlert('الرجاء تسجيل الدخول لإتمام عملية الشراء', 'warning');
        showModal('loginModal');
        return;
    }
    
    // تعبئة بيانات المستخدم في نموذج إتمام الشراء
    if (appState.currentUser) {
        document.getElementById('checkoutName').value = appState.currentUser.name;
        document.getElementById('checkoutEmail').value = appState.currentUser.email;
    }
    
    showModal('checkoutModal');
});

// تأكيد الطلب
document.getElementById('checkoutForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    if (cart.length === 0) {
        showAlert('عربة التسوق فارغة', 'warning');
        hideModal('checkoutModal');
        return;
    }
    
    const name = document.getElementById('checkoutName').value;
    const email = document.getElementById('checkoutEmail').value;
    const phone = document.getElementById('checkoutPhone').value;
    const address = document.getElementById('checkoutAddress').value;
    
    // التحقق من البيانات
    if (!name || !email || !phone || !address) {
        showAlert('الرجاء ملء جميع الحقول المطلوبة', 'warning');
        return;
    }
    
    // التحقق من صحة البريد الإلكتروني
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showAlert('البريد الإلكتروني غير صالح', 'warning');
        return;
    }
    
    try {
        // تحضير بيانات الطلب
        const orderData = {
            userId: appState.currentUser.id,
            items: cart.map(item => ({
                productId: item.productId,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                image: item.image
            })),
            total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0) + 25,
            shippingAddress: address,
            contactInfo: {
                name,
                email,
                phone
            }
        };
        
        // إرسال الطلب إلى الخادم
        const response = await apiRequest('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
        
        // إظهار رسالة النجاح
        showAlert('تم إنشاء طلبك بنجاح! رقم الطلب: ' + response.order.id, 'success');
        
        // تفريغ العربة
        localStorage.removeItem('cart');
        updateCartCount();
        
        // إغلاق النموذج
        hideModal('checkoutModal');
        
        // تحديث عرض العربة
        loadCart();
        
        // التوجيه إلى صفحة الطلبات
        setTimeout(() => {
            navigateTo('orders');
        }, 2000);
        
    } catch (error) {
        console.error('خطأ في إنشاء الطلب:', error);
        showAlert(error.message || 'حدث خطأ في إنشاء الطلب. الرجاء المحاولة مرة أخرى', 'error');
    }
});

// تفريغ العربة
function clearCart() {
    if (confirm('هل أنت متأكد من تفريغ عربة التسوق؟')) {
        localStorage.removeItem('cart');
        loadCart();
        updateCartCount();
        showAlert('تم تفريغ عربة التسوق', 'success');
    }
}

// تصدير الدوال للاستخدام في ملفات أخرى
window.loadCart = loadCart;
window.clearCart = clearCart;