/**
 * روابط المنتجات
 * الحصول على المنتجات، إضافتها، تعديلها، حذفها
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

// Middleware للتحقق من المسؤول
function isAdmin(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'التوكن مطلوب' });
    }

    try {
        // هذا مثال مبسط، في التطبيق الحقيقي يجب التحقق من JWT
        const userRole = req.headers['user-role'];
        
        if (userRole !== 'admin') {
            return res.status(403).json({ error: 'ليس لديك صلاحية الوصول' });
        }
        
        next();
    } catch (error) {
        res.status(401).json({ error: 'توكن غير صالح' });
    }
}

// الحصول على جميع المنتجات
router.get('/', async (req, res) => {
    try {
        const data = await readData('products.json');
        const products = data.products || [];
        
        // إضافة بعض المنتجات الافتراضية إذا كانت القائمة فارغة
        if (products.length === 0) {
            const defaultProducts = [
                {
                    id: 1,
                    name: "هاتف ذكي",
                    description: "هاتف ذكي بشاشة 6.5 بوصة، كاميرا ثلاثية",
                    price: 1500,
                    category: "إلكترونيات",
                    image: "https://via.placeholder.com/300x200?text=هاتف+ذكي",
                    stock: 50,
                    rating: 4.5,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 2,
                    name: "لابتوب",
                    description: "لابتوب بأداء عالي للمحترفين",
                    price: 3500,
                    category: "إلكترونيات",
                    image: "https://via.placeholder.com/300x200?text=لابتوب",
                    stock: 30,
                    rating: 4.8,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 3,
                    name: "تيشيرت",
                    description: "تيشيرت قطني عالي الجودة",
                    price: 75,
                    category: "ملابس",
                    image: "https://via.placeholder.com/300x200?text=تيشيرت",
                    stock: 100,
                    rating: 4.2,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 4,
                    name: "كتاب برمجة",
                    description: "كتاب شامل لتعليم JavaScript",
                    price: 120,
                    category: "كتب",
                    image: "https://via.placeholder.com/300x200?text=كتاب+برمجة",
                    stock: 200,
                    rating: 4.7,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 5,
                    name: "سماعات",
                    description: "سماعات لاسلكية عالية الجودة",
                    price: 300,
                    category: "إلكترونيات",
                    image: "https://via.placeholder.com/300x200?text=سماعات",
                    stock: 80,
                    rating: 4.4,
                    createdAt: new Date().toISOString()
                },
                {
                    id: 6,
                    name: "ساعة ذكية",
                    description: "ساعة ذكية بتتبع اللياقة البدنية",
                    price: 800,
                    category: "إلكترونيات",
                    image: "https://via.placeholder.com/300x200?text=ساعة+ذكية",
                    stock: 40,
                    rating: 4.6,
                    createdAt: new Date().toISOString()
                }
            ];
            
            await writeData('products.json', { products: defaultProducts });
            res.json(defaultProducts);
        } else {
            res.json(products);
        }
    } catch (error) {
        console.error('خطأ في جلب المنتجات:', error);
        res.status(500).json({ error: 'حدث خطأ في جلب المنتجات' });
    }
});

// الحصول على منتج محدد
router.get('/:id', async (req, res) => {
    try {
        const productId = parseInt(req.params.id);
        const data = await readData('products.json');
        const products = data.products || [];
        
        const product = products.find(p => p.id === productId);
        
        if (!product) {
            return res.status(404).json({ error: 'المنتج غير موجود' });
        }
        
        res.json(product);
    } catch (error) {
        console.error('خطأ في جلب المنتج:', error);
        res.status(500).json({ error: 'حدث خطأ في جلب المنتج' });
    }
});

// إضافة منتج جديد (للمسؤول فقط)
router.post('/', isAdmin, async (req, res) => {
    try {
        const { name, description, price, category, image, stock } = req.body;
        
        // التحقق من المدخلات
        if (!name || !description || !price || !category || !stock) {
            return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
        }
        
        const data = await readData('products.json');
        const products = data.products || [];
        
        // إنشاء منتج جديد
        const newProduct = {
            id: products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1,
            name,
            description,
            price: parseFloat(price),
            category,
            image: image || `https://via.placeholder.com/300x200?text=${encodeURIComponent(name)}`,
            stock: parseInt(stock),
            rating: 0,
            createdAt: new Date().toISOString()
        };
        
        products.push(newProduct);
        await writeData('products.json', { products });
        
        res.status(201).json({
            message: 'تم إضافة المنتج بنجاح',
            product: newProduct
        });
    } catch (error) {
        console.error('خطأ في إضافة المنتج:', error);
        res.status(500).json({ error: 'حدث خطأ في إضافة المنتج' });
    }
});

// تحديث منتج (للمسؤول فقط)
router.put('/:id', isAdmin, async (req, res) => {
    try {
        const productId = parseInt(req.params.id);
        const updates = req.body;
        
        const data = await readData('products.json');
        const products = data.products || [];
        
        const productIndex = products.findIndex(p => p.id === productId);
        
        if (productIndex === -1) {
            return res.status(404).json({ error: 'المنتج غير موجود' });
        }
        
        // تحديث المنتج
        products[productIndex] = {
            ...products[productIndex],
            ...updates,
            id: productId // التأكد من عدم تغيير الـ ID
        };
        
        await writeData('products.json', { products });
        
        res.json({
            message: 'تم تحديث المنتج بنجاح',
            product: products[productIndex]
        });
    } catch (error) {
        console.error('خطأ في تحديث المنتج:', error);
        res.status(500).json({ error: 'حدث خطأ في تحديث المنتج' });
    }
});

// حذف منتج (للمسؤول فقط)
router.delete('/:id', isAdmin, async (req, res) => {
    try {
        const productId = parseInt(req.params.id);
        
        const data = await readData('products.json');
        let products = data.products || [];
        
        const productIndex = products.findIndex(p => p.id === productId);
        
        if (productIndex === -1) {
            return res.status(404).json({ error: 'المنتج غير موجود' });
        }
        
        // حذف المنتج
        const deletedProduct = products[productIndex];
        products = products.filter(p => p.id !== productId);
        
        await writeData('products.json', { products });
        
        res.json({
            message: 'تم حذف المنتج بنجاح',
            product: deletedProduct
        });
    } catch (error) {
        console.error('خطأ في حذف المنتج:', error);
        res.status(500).json({ error: 'حدث خطأ في حذف المنتج' });
    }
});

// البحث في المنتجات
router.get('/search/:query', async (req, res) => {
    try {
        const query = req.params.query.toLowerCase();
        
        const data = await readData('products.json');
        const products = data.products || [];
        
        const filteredProducts = products.filter(product => 
            product.name.toLowerCase().includes(query) ||
            product.description.toLowerCase().includes(query) ||
            product.category.toLowerCase().includes(query)
        );
        
        res.json(filteredProducts);
    } catch (error) {
        console.error('خطأ في البحث:', error);
        res.status(500).json({ error: 'حدث خطأ في البحث' });
    }
});

// التصفية حسب الفئة
router.get('/category/:category', async (req, res) => {
    try {
        const category = req.params.category;
        
        const data = await readData('products.json');
        const products = data.products || [];
        
        const filteredProducts = products.filter(product => 
            product.category.toLowerCase() === category.toLowerCase()
        );
        
        res.json(filteredProducts);
    } catch (error) {
        console.error('خطأ في التصفية:', error);
        res.status(500).json({ error: 'حدث خطأ في التصفية' });
    }
});

module.exports = router;