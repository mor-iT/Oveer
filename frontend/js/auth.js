/**
 * ملف إدارة المصادقة
 * التسجيل، تسجيل الدخول، وإدارة الجلسة
 */

// تسجيل الدخول
document.getElementById('loginForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    if (!email || !password) {
        showAlert('الرجاء ملء جميع الحقول', 'warning');
        return;
    }
    
    try {
        const response = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        
        // حفظ التوكن والمستخدم
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        
        // تحديث حالة التطبيق
        appState.currentUser = response.user;
        
        // تحديث واجهة المستخدم
        document.getElementById('authButtons').classList.add('hidden');
        document.getElementById('userMenu').classList.remove('hidden');
        document.getElementById('userName').textContent = response.user.name;
        
        if (response.user.role === 'admin') {
            document.getElementById('adminLink').classList.remove('hidden');
        }
        
        // إغلاق النموذج وإظهار رسالة نجاح
        hideModal('loginModal');
        showAlert('مرحباً بعودتك! تم تسجيل الدخول بنجاح', 'success');
        
        // تحديث المحتوى حسب دور المستخدم
        if (response.user.role === 'admin') {
            navigateTo('admin');
        } else {
            navigateTo('home');
        }
        
    } catch (error) {
        console.error('خطأ في تسجيل الدخول:', error);
        showAlert(error.message || 'فشل تسجيل الدخول. الرجاء التحقق من البيانات', 'error');
    }
});

// التسجيل
document.getElementById('registerForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    // التحقق من البيانات
    if (!name || !email || !password || !confirmPassword) {
        showAlert('الرجاء ملء جميع الحقول', 'warning');
        return;
    }
    
    if (password !== confirmPassword) {
        showAlert('كلمتا المرور غير متطابقتين', 'warning');
        return;
    }
    
    if (password.length < 6) {
        showAlert('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'warning');
        return;
    }
    
    try {
        const response = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password })
        });
        
        // حفظ التوكن والمستخدم
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        
        // تحديث حالة التطبيق
        appState.currentUser = response.user;
        
        // تحديث واجهة المستخدم
        document.getElementById('authButtons').classList.add('hidden');
        document.getElementById('userMenu').classList.remove('hidden');
        document.getElementById('userName').textContent = response.user.name;
        
        // إغلاق النموذج وإظهار رسالة نجاح
        hideModal('registerModal');
        showAlert('مبروك! تم إنشاء حسابك بنجاح', 'success');
        
        navigateTo('home');
        
    } catch (error) {
        console.error('خطأ في التسجيل:', error);
        showAlert(error.message || 'فشل التسجيل. الرجاء المحاولة مرة أخرى', 'error');
    }
});

// التحقق من تسجيل الدخول عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', async function() {
    const isAuthenticated = await checkAuthStatus();
    
    if (isAuthenticated) {
        console.log('المستخدم مسجل الدخول:', appState.currentUser);
    }
});

// تصدير الدوال للاستخدام في ملفات أخرى
window.checkAuthStatus = checkAuthStatus;