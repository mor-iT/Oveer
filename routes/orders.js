/**
 * روابط الطلبات
 * إنشاء الطلبات، استرجاعها، تحديثها
 */

const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');

const DATA_PATH = path.join(__dirname, '../data');

// قراءة البيانات من ملف JSON
async function readData(filename) {
    try {
        const filepath = path.join(DATA_PATH, filename);
        const data = await fs.readFile(filepath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error(`خطأ في قراءة ${filename}:`, error);
        return { [filename.replace('.json', '')]: [] };
    }
}

// كتابة البيانات إلى ملف JSON
async function writeData(filename, data) {
    try {
        const filepath = path.join(DATA_PATH, filename);
        await fs.writeFile(filepath, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error(`خطأ في كتابة ${filename}:`, error);
        return false;
    }
}

// Middleware للتحقق من المصادقة
function isAuthenticated(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'التوكن مطلوب' });
    }
    
    // في التطبيق الحقيقي، يجب التحقق من JWT
    next();
}

// Middleware للتحقق من المسؤول
function isAdmin(req, res, next) {
    const userRole = req.headers['user-role'];
    
    if (userRole !== 'admin') {
        return res.status(403).json({ error: 'ليس لديك صلاحية الوصول' });
    }
    
    next();
}

// إنشاء طلب جديد
router.post('/', isAuthenticated, async (req, res) => {
    try {
        const { userId, items, total, shippingAddress } = req.body;
        
        // التحقق من المدخلات
        if (!userId || !items || !total || !shippingAddress) {
            return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
        }
        
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'يجب أن يحتوي الطلب على منتجات' });
        }
        
        const data = await readData('orders.json');
        const orders = data.orders || [];
        
        // قراءة المنتجات للتحقق من المخزون
        const productsData = await readData('products.json');
        const products = productsData.products || [];
        
        // التحقق من توفر المخزون وتحديثه
        for (const item of items) {
            const product = products.find(p => p.id === item.productId);
            
            if (!product) {
                return res.status(400).json({ 
                    error: `المنتج ${item.productId} غير موجود` 
                });
            }
            
            if (product.stock < item.quantity) {
                return res.status(400).json({ 
                    error: `الكمية المطلوبة من ${product.name} غير متوفرة في المخزون` 
                });
            }
            
            // تحديث المخزون
            product.stock -= item.quantity;
        }
        
        // حفظ المنتجات المحدثة
        await writeData('products.json', { products });
        
        // إنشاء الطلب الجديد
        const newOrder = {
            id: orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1,
            userId: parseInt(userId),
            items: items.map(item => ({
                ...item,
                subtotal: item.price * item.quantity
            })),
            total: parseFloat(total),
            shippingAddress,
            status: 'pending', // pending, processing, shipped, delivered, cancelled
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        orders.push(newOrder);
        await writeData('orders.json', { orders });
        
        res.status(201).json({
            message: 'تم إنشاء الطلب بنجاح',
            order: newOrder
        });
    } catch (error) {
        console.error('خطأ في إنشاء الطلب:', error);
        res.status(500).json({ error: 'حدث خطأ في إنشاء الطلب' });
    }
});

// الحصول على طلبات المستخدم
router.get('/user/:userId', isAuthenticated, async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        
        const data = await readData('orders.json');
        const orders = data.orders || [];
        
        const userOrders = orders.filter(order => order.userId === userId);
        
        res.json(userOrders);
    } catch (error) {
        console.error('خطأ في جلب الطلبات:', error);
        res.status(500).json({ error: 'حدث خطأ في جلب الطلبات' });
    }
});

// الحصول على طلب محدد
router.get('/:id', isAuthenticated, async (req, res) => {
    try {
        const orderId = parseInt(req.params.id);
        const userId = parseInt(req.headers['user-id']);
        const userRole = req.headers['user-role'];
        
        const data = await readData('orders.json');
        const orders = data.orders || [];
        
        const order = orders.find(o => o.id === orderId);
        
        if (!order) {
            return res.status(404).json({ error: 'الطلب غير موجود' });
        }
        
        // التحقق من صلاحية الوصول
        if (userRole !== 'admin' && order.userId !== userId) {
            return res.status(403).json({ error: 'ليس لديك صلاحية الوصول لهذا الطلب' });
        }
        
        res.json(order);
    } catch (error) {
        console.error('خطأ في جلب الطلب:', error);
        res.status(500).json({ error: 'حدث خطأ في جلب الطلب' });
    }
});

// الحصول على جميع الطلبات (للمسؤول فقط)
router.get('/', isAuthenticated, isAdmin, async (req, res) => {
    try {
        const data = await readData('orders.json');
        const orders = data.orders || [];
        
        res.json(orders);
    } catch (error) {
        console.error('خطأ في جلب الطلبات:', error);
        res.status(500).json({ error: 'حدث خطأ في جلب الطلبات' });
    }
});

// تحديث حالة الطلب (للمسؤول فقط)
router.put('/:id/status', isAuthenticated, isAdmin, async (req, res) => {
    try {
        const orderId = parseInt(req.params.id);
        const { status } = req.body;
        
        // التحقق من حالة الطلب
        const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ 
                error: 'حالة الطلب غير صالحة',
                validStatuses 
            });
        }
        
        const data = await readData('orders.json');
        const orders = data.orders || [];
        
        const orderIndex = orders.findIndex(o => o.id === orderId);
        
        if (orderIndex === -1) {
            return res.status(404).json({ error: 'الطلب غير موجود' });
        }
        
        // تحديث حالة الطلب
        orders[orderIndex].status = status;
        orders[orderIndex].updatedAt = new Date().toISOString();
        
        await writeData('orders.json', { orders });
        
        res.json({
            message: 'تم تحديث حالة الطلب بنجاح',
            order: orders[orderIndex]
        });
    } catch (error) {
        console.error('خطأ في تحديث حالة الطلب:', error);
        res.status(500).json({ error: 'حدث خطأ في تحديث حالة الطلب' });
    }
});

// إحصائيات الطلبات (للمسؤول فقط)
router.get('/stats/overview', isAuthenticated, isAdmin, async (req, res) => {
    try {
        const data = await readData('orders.json');
        const orders = data.orders || [];
        
        const totalOrders = orders.length;
        const pendingOrders = orders.filter(o => o.status === 'pending').length;
        const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
        
        // تحليل حسب الشهر
        const monthlyData = {};
        orders.forEach(order => {
            const date = new Date(order.createdAt);
            const monthYear = `${date.getFullYear()}-${date.getMonth() + 1}`;
            
            if (!monthlyData[monthYear]) {
                monthlyData[monthYear] = {
                    orders: 0,
                    revenue: 0
                };
            }
            
            monthlyData[monthYear].orders += 1;
            monthlyData[monthYear].revenue += order.total;
        });
        
        res.json({
            totalOrders,
            pendingOrders,
            totalRevenue,
            monthlyData
        });
    } catch (error) {
        console.error('خطأ في جلب الإحصائيات:', error);
        res.status(500).json({ error: 'حدث خطأ في جلب الإحصائيات' });
    }
});

module.exports = router;