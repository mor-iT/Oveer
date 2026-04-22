/**
 * ملف إدارة المنتجات
 * عرض، بحث، تصفية، وترتيب المنتجات
 */

let allProducts = [];
let filteredProducts = [];

// تحميل المنتجات المميزة
async function loadFeaturedProducts() {
    try {
        const products = await apiRequest('/products');
        const featuredProducts = products.slice(0, 6); // أول 6 منتجات كمميزة
        
        displayFeaturedProducts(featuredProducts);
    } catch (error) {
        console.error('خطأ في تحميل المنتجات المميزة:', error);
        document.getElementById('featuredProducts').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <p>حدث خطأ في تحميل المنتجات المميزة</p>
                <button onclick="loadFeaturedProducts()" class="btn btn-outline">
                    <i class="fas fa-redo"></i>
                    إعادة المحاولة
                </button>
            </div>
        `;
    }
}

// عرض المنتجات المميزة
function displayFeaturedProducts(products) {
    const container = document.getElementById('featuredProducts');
    if (!container) return;
    
    if (!products || products.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-box-open"></i>
                <p>لا توجد منتجات مميزة حالياً</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = products.map(product => `
        <div class="product-card" data-product-id="${product.id}">
            ${product.stock === 0 ? '<span class="product-badge">نفذت الكمية</span>' : ''}
            <div class="product-image">
                <img src="${product.image || 'https://via.placeholder.com/300x200?text=No+Image'}" 
                     alt="${product.name}"
                     onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
            </div>
            <div class="product-content">
                <h3 class="product-title">${product.name}</h3>
                <p class="product-description">${product.description.substring(0, 100)}${product.description.length > 100 ? '...' : ''}</p>
                <div class="product-meta">
                    <div class="product-price">${product.price.toFixed(2)} ر.س</div>
                    <div class="product-stock ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}">
                        ${product.stock > 0 ? `متوفر (${product.stock})` : 'نفذت الكمية'}
                    </div>
                </div>
                <div class="product-actions">
                    <button class="btn btn-outline btn-sm" onclick="viewProductDetail(${product.id})">
                        <i class="fas fa-eye"></i>
                        تفاصيل
                    </button>
                    <button class="btn btn-primary btn-sm" 
                            onclick="addToCart(${JSON.stringify(product).replace(/"/g, '&quot;')})"
                            ${product.stock === 0 ? 'disabled' : ''}>
                        <i class="fas fa-cart-plus"></i>
                        أضف للسلة
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// تحميل جميع المنتجات
async function loadAllProducts() {
    try {
        allProducts = await apiRequest('/products');
        filteredProducts = [...allProducts];
        
        updateProductsCount();
        displayAllProducts(filteredProducts);
    } catch (error) {
        console.error('خطأ في تحميل المنتجات:', error);
        document.getElementById('allProducts').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <p>حدث خطأ في تحميل المنتجات</p>
                <button onclick="loadAllProducts()" class="btn btn-outline">
                    <i class="fas fa-redo"></i>
                    إعادة المحاولة
                </button>
            </div>
        `;
    }
}

// عرض جميع المنتجات
function displayAllProducts(products) {
    const container = document.getElementById('allProducts');
    if (!container) return;
    
    if (!products || products.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-box-open"></i>
                <p>لا توجد منتجات متاحة حالياً</p>
                ${appState.currentUser?.role === 'admin' ? `
                    <button onclick="addNewProduct()" class="btn btn-primary">
                        <i class="fas fa-plus"></i>
                        إضافة منتج جديد
                    </button>
                ` : ''}
            </div>
        `;
        return;
    }
    
    container.innerHTML = products.map(product => `
        <div class="product-card" data-product-id="${product.id}">
            ${product.stock === 0 ? '<span class="product-badge">نفذت الكمية</span>' : ''}
            <div class="product-image">
                <img src="${product.image || 'https://via.placeholder.com/300x200?text=No+Image'}" 
                     alt="${product.name}"
                     onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
            </div>
            <div class="product-content">
                <h3 class="product-title">${product.name}</h3>
                <p class="product-description">${product.description.substring(0, 80)}${product.description.length > 80 ? '...' : ''}</p>
                <div class="product-meta">
                    <div class="product-price">${product.price.toFixed(2)} ر.س</div>
                    <div class="product-stock ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}">
                        ${product.stock > 0 ? `متوفر (${product.stock})` : 'نفذت الكمية'}
                    </div>
                </div>
                <div class="product-actions">
                    <button class="btn btn-outline btn-sm" onclick="viewProductDetail(${product.id})">
                        <i class="fas fa-eye"></i>
                        تفاصيل
                    </button>
                    <button class="btn btn-primary btn-sm" 
                            onclick="addToCart(${JSON.stringify(product).replace(/"/g, '&quot;')})"
                            ${product.stock === 0 ? 'disabled' : ''}>
                        <i class="fas fa-cart-plus"></i>
                        أضف للسلة
                    </button>
                    ${appState.currentUser?.role === 'admin' ? `
                        <button class="btn btn-outline btn-sm" onclick="editProduct(${product.id})">
                            <i class="fas fa-edit"></i>
                            تعديل
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

// تحديث عدد المنتجات
function updateProductsCount() {
    const countElement = document.getElementById('productsCount');
    if (countElement) {
        countElement.textContent = filteredProducts.length;
    }
}

// البحث عن المنتجات
function searchProducts(query) {
    if (!query.trim()) {
        filteredProducts = [...allProducts];
    } else {
        const searchTerm = query.toLowerCase();
        filteredProducts = allProducts.filter(product => 
            product.name.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm)
        );
    }
    
    updateProductsCount();
    displayAllProducts(filteredProducts);
    
    // تحديث حقل البحث إذا كان موجوداً في الصفحة الحالية
    if (DOM.searchInput && appState.currentPage === 'products') {
        DOM.searchInput.value = query;
    }
}

// التصفية حسب الفئة
function filterProductsByCategory(category) {
    if (!category) {
        filteredProducts = [...allProducts];
    } else {
        filteredProducts = allProducts.filter(product => 
            product.category.toLowerCase() === category.toLowerCase()
        );
    }
    
    updateProductsCount();
    displayAllProducts(filteredProducts);
    
    // تحديث القائمة المنسدلة للفئات
    if (DOM.categoryFilter && appState.currentPage === 'products') {
        DOM.categoryFilter.value = category;
    }
}

// ترتيب المنتجات
function sortProducts(sortBy) {
    const sortedProducts = [...filteredProducts];
    
    switch(sortBy) {
        case 'price-asc':
            sortedProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-desc':
            sortedProducts.sort((a, b) => b.price - a.price);
            break;
        case 'name':
            sortedProducts.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
            break;
        default:
            // الترتيب الافتراضي (الأحدث أولاً)
            sortedProducts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    
    filteredProducts = sortedProducts;
    displayAllProducts(filteredProducts);
    
    // تحديث القائمة المنسدلة للترتيب
    if (DOM.sortSelect && appState.currentPage === 'products') {
        DOM.sortSelect.value = sortBy;
    }
}

// عرض تفاصيل المنتج
async function viewProductDetail(productId) {
    try {
        const product = await apiRequest(`/products/${productId}`);
        
        // إنشاء نافذة تفاصيل المنتج
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h2>${product.name}</h2>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="product-detail">
                        <div class="product-detail-image">
                            <img src="${product.image || 'https://via.placeholder.com/400x300?text=No+Image'}" 
                                 alt="${product.name}"
                                 onerror="this.src='https://via.placeholder.com/400x300?text=No+Image'">
                        </div>
                        <div class="product-detail-info">
                            <div class="product-detail-price">
                                <span>${product.price.toFixed(2)} ر.س</span>
                                <span class="product-detail-stock ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}">
                                    ${product.stock > 0 ? `متوفر (${product.stock})` : 'نفذت الكمية'}
                                </span>
                            </div>
                            <div class="product-detail-category">
                                <strong>الفئة:</strong> ${product.category}
                            </div>
                            <div class="product-detail-description">
                                <h3>الوصف</h3>
                                <p>${product.description}</p>
                            </div>
                            ${product.rating ? `
                                <div class="product-detail-rating">
                                    <strong>التقييم:</strong>
                                    <div class="stars">
                                        ${'★'.repeat(Math.floor(product.rating))}${'☆'.repeat(5 - Math.floor(product.rating))}
                                        <span>(${product.rating.toFixed(1)})</span>
                                    </div>
                                </div>
                            ` : ''}
                            <div class="product-detail-actions">
                                <button class="btn btn-primary btn-lg" 
                                        onclick="addToCart(${JSON.stringify(product).replace(/"/g, '&quot;')}); this.closest('.modal').remove()"
                                        ${product.stock === 0 ? 'disabled' : ''}>
                                    <i class="fas fa-cart-plus"></i>
                                    إضافة إلى العربة
                                </button>
                                <button class="btn btn-outline btn-lg" onclick="this.closest('.modal').remove()">
                                    <i class="fas fa-times"></i>
                                    إغلاق
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        // إغلاق النافذة عند النقر خارجها
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.remove();
                document.body.style.overflow = 'auto';
            }
        });
        
    } catch (error) {
        console.error('خطأ في تحميل تفاصيل المنتج:', error);
        showAlert('حدث خطأ في تحميل تفاصيل المنتج', 'error');
    }
}

// إضافة منتج جديد (للمسؤولين فقط)
function addNewProduct() {
    document.getElementById('productModalTitle').textContent = 'إضافة منتج جديد';
    document.getElementById('productId').value = '';
    document.getElementById('productName').value = '';
    document.getElementById('productDescription').value = '';
    document.getElementById('productPrice').value = '';
    document.getElementById('productStock').value = '';
    document.getElementById('productCategory').value = '';
    document.getElementById('productImage').value = '';
    document.getElementById('productFormSubmit').innerHTML = '<i class="fas fa-save"></i> حفظ المنتج';
    
    showModal('productModal');
}

// تحرير منتج (للمسؤولين فقط)
async function editProduct(productId) {
    try {
        const product = await apiRequest(`/products/${productId}`);
        
        document.getElementById('productModalTitle').textContent = 'تعديل المنتج';
        document.getElementById('productId').value = product.id;
        document.getElementById('productName').value = product.name;
        document.getElementById('productDescription').value = product.description;
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productStock').value = product.stock;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productImage').value = product.image || '';
        document.getElementById('productFormSubmit').innerHTML = '<i class="fas fa-save"></i> حفظ التعديلات';
        
        showModal('productModal');
        
    } catch (error) {
        console.error('خطأ في تحميل بيانات المنتج:', error);
        showAlert('حدث خطأ في تحميل بيانات المنتج', 'error');
    }
}

// حذف منتج (للمسؤولين فقط)
async function deleteProduct(productId) {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟ لا يمكن التراجع عن هذا الإجراء.')) {
        return;
    }
    
    try {
        await apiRequest(`/products/${productId}`, {
            method: 'DELETE'
        });
        
        showAlert('تم حذف المنتج بنجاح', 'success');
        
        // تحديث قائمة المنتجات
        if (appState.currentPage === 'products') {
            loadAllProducts();
        }
        
        if (appState.currentPage === 'admin') {
            loadAdminProducts();
        }
        
    } catch (error) {
        console.error('خطأ في حذف المنتج:', error);
        showAlert('حدث خطأ في حذف المنتج', 'error');
    }
}

// حفظ المنتج (إضافة/تعديل)
document.getElementById('productForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const productId = document.getElementById('productId').value;
    const name = document.getElementById('productName').value;
    const description = document.getElementById('productDescription').value;
    const price = parseFloat(document.getElementById('productPrice').value);
    const stock = parseInt(document.getElementById('productStock').value);
    const category = document.getElementById('productCategory').value;
    const image = document.getElementById('productImage').value;
    
    // التحقق من البيانات
    if (!name || !description || !price || !stock || !category) {
        showAlert('الرجاء ملء جميع الحقول المطلوبة', 'warning');
        return;
    }
    
    if (price <= 0) {
        showAlert('السعر يجب أن يكون أكبر من صفر', 'warning');
        return;
    }
    
    if (stock < 0) {
        showAlert('الكمية يجب أن تكون صفر أو أكبر', 'warning');
        return;
    }
    
    try {
        const productData = {
            name,
            description,
            price,
            category,
            stock,
            image: image || `https://via.placeholder.com/300x200?text=${encodeURIComponent(name)}`
        };
        
        if (productId) {
            // تعديل منتج موجود
            await apiRequest(`/products/${productId}`, {
                method: 'PUT',
                body: JSON.stringify(productData)
            });
            
            showAlert('تم تحديث المنتج بنجاح', 'success');
        } else {
            // إضافة منتج جديد
            await apiRequest('/products', {
                method: 'POST',
                body: JSON.stringify(productData)
            });
            
            showAlert('تم إضافة المنتج بنجاح', 'success');
        }
        
        hideModal('productModal');
        
        // تحديث قائمة المنتجات
        if (appState.currentPage === 'products') {
            loadAllProducts();
        }
        
        if (appState.currentPage === 'admin') {
            loadAdminProducts();
        }
        
        // تحديث المنتجات المميزة
        loadFeaturedProducts();
        
    } catch (error) {
        console.error('خطأ في حفظ المنتج:', error);
        showAlert(error.message || 'حدث خطأ في حفظ المنتج', 'error');
    }
});

// إضافة تنسيقات CSS لتفاصيل المنتج
const productDetailStyles = `
    <style>
        .product-detail {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
        }
        
        .product-detail-image img {
            width: 100%;
            height: 300px;
            object-fit: contain;
            border-radius: var(--radius);
        }
        
        .product-detail-price {
            font-size: 2rem;
            font-weight: 700;
            color: var(--primary-color);
            margin-bottom: 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .product-detail-stock {
            font-size: 1rem;
            padding: 5px 15px;
            border-radius: 20px;
            font-weight: 600;
        }
        
        .product-detail-stock.in-stock {
            background-color: #d4edda;
            color: #155724;
        }
        
        .product-detail-stock.out-of-stock {
            background-color: #f8d7da;
            color: #721c24;
        }
        
        .product-detail-category {
            margin-bottom: 20px;
            font-size: 1.1rem;
        }
        
        .product-detail-description h3 {
            margin-bottom: 10px;
            color: var(--dark-color);
        }
        
        .product-detail-description p {
            line-height: 1.8;
            color: var(--gray-color);
        }
        
        .product-detail-rating {
            margin: 20px 0;
        }
        
        .stars {
            color: #ffc107;
            font-size: 1.5rem;
            margin: 10px 0;
        }
        
        .stars span {
            color: var(--gray-color);
            font-size: 1rem;
            margin-right: 10px;
        }
        
        .product-detail-actions {
            margin-top: 30px;
            display: flex;
            gap: 15px;
        }
        
        @media (max-width: 768px) {
            .product-detail {
                grid-template-columns: 1fr;
            }
            
            .product-detail-image img {
                height: 200px;
            }
            
            .product-detail-actions {
                flex-direction: column;
            }
        }
    </style>
`;

// إضافة التنسيقات إلى head
document.head.insertAdjacentHTML('beforeend', productDetailStyles);

// تصدير الدوال للاستخدام في ملفات أخرى
window.loadFeaturedProducts = loadFeaturedProducts;
window.loadAllProducts = loadAllProducts;
window.searchProducts = searchProducts;
window.filterProductsByCategory = filterProductsByCategory;
window.sortProducts = sortProducts;
window.viewProductDetail = viewProductDetail;
window.addNewProduct = addNewProduct;
window.editProduct = editProduct;
window.deleteProduct = deleteProduct;