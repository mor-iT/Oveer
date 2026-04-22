/**
 * روابط المصادقة
 * تسجيل الدخول، التسجيل، والخروج
 */

const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your-secret-key-change-in-production';

// مسار ملفات البيانات
const DATA_PATH = path.join(__dirname, '../data');

// إنشاء الملفات إذا لم تكن موجودة
async function initializeFiles() {
    try {
        await fs.access(DATA_PATH);
    } catch {
        await fs.mkdir(DATA_PATH, { recursive: true });
    }

    const files = {
        'users.json': {
            users: [
                {
                    id: 1,
                    name: "مستخدم تجريبي",
                    email: "user@example.com",
                    password: "$2a$10$N9qo8uLOickgx2ZMRZoMy.MH9t34Y2FQjQJzV7bBv8wLd7c6ZQ1/W", // 123456
                    role: "user",
                    createdAt: new Date().toISOString()
                },
                {
                    id: 2,
                    name: "المسؤول",
                    email: "admin@example.com",
                    password: "$2a$10$N9qo8uLOickgx2ZMRZoMy.MH9t34Y2FQjQJzV7bBv8wLd7c6ZQ1/W", // admin123
                    role: "admin",
                    createdAt: new Date().toISOString()
                }
            ]
        },
        'products.json': { products: [] },
        'orders.json': { orders: [] }
    };

    for (const [filename, defaultData] of Object.entries(files)) {
        const filepath = path.join(DATA_PATH, filename);
        try {
            await fs.access(filepath);
        } catch {
            await fs.writeFile(filepath, JSON.stringify(defaultData, null, 2));
        }
    }
}

// تهيئة الملفات عند بدء التشغيل
initializeFiles();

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

// تسجيل مستخدم جديد
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // التحقق من المدخلات
        if (!name || !email || !password) {
            return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
        }

        // التحقق من صحة البريد الإلكتروني
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'البريد الإلكتروني غير صالح' });
        }

        // قراءة المستخدمين الحاليين
        const data = await readData('users.json');
        const users = data.users || [];

        // التحقق من وجود المستخدم مسبقاً
        const existingUser = users.find(user => user.email === email);
        if (existingUser) {
            return res.status(400).json({ error: 'البريد الإلكتروني مستخدم بالفعل' });
        }

        // تشفير كلمة المرور
        const hashedPassword = await bcrypt.hash(password, 10);

        // إنشاء مستخدم جديد
        const newUser = {
            id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
            name,
            email,
            password: hashedPassword,
            role: 'user',
            createdAt: new Date().toISOString()
        };

        // إضافة المستخدم الجديد
        users.push(newUser);
        await writeData('users.json', { users });

        // إنشاء التوكن
        const token = jwt.sign(
            { userId: newUser.id, email: newUser.email, role: newUser.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(201).json({
            message: 'تم التسجيل بنجاح',
            user: {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            },
            token
        });

    } catch (error) {
        console.error('خطأ في التسجيل:', error);
        res.status(500).json({ error: 'حدث خطأ في التسجيل' });
    }
});

// تسجيل الدخول
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // التحقق من المدخلات
        if (!email || !password) {
            return res.status(400).json({ error: 'البريد الإلكتروني وكلمة المرور مطلوبان' });
        }

        // قراءة المستخدمين
        const data = await readData('users.json');
        const users = data.users || [];

        // البحث عن المستخدم
        const user = users.find(u => u.email === email);
        if (!user) {
            return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
        }

        // التحقق من كلمة المرور
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
        }

        // إنشاء التوكن
        const token = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'تم تسجيل الدخول بنجاح',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            token
        });

    } catch (error) {
        console.error('خطأ في تسجيل الدخول:', error);
        res.status(500).json({ error: 'حدث خطأ في تسجيل الدخول' });
    }
});

// التحقق من التوكن
router.post('/verify', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({ error: 'التوكن مطلوب' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        
        // قراءة المستخدمين للتحقق من وجود المستخدم
        const data = await readData('users.json');
        const users = data.users || [];
        const user = users.find(u => u.id === decoded.userId);

        if (!user) {
            return res.status(401).json({ error: 'المستخدم غير موجود' });
        }

        res.json({
            valid: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(401).json({ error: 'توكن غير صالح' });
    }
});

module.exports = router;