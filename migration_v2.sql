-- Iraq-Fit Migration Script v2
-- هذا السكريبت لتحديث قاعدة البيانات الموجودة

-- إضافة عمود day_of_week لجدول meals إذا لم يكن موجوداً
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'meals' AND column_name = 'day_of_week'
    ) THEN
        ALTER TABLE meals ADD COLUMN day_of_week VARCHAR(20) DEFAULT 'all';
    END IF;
END $$;

-- إنشاء جدول app_settings إذا لم يكن موجوداً
CREATE TABLE IF NOT EXISTS app_settings (
    id SERIAL PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- إضافة فهرس للبحث السريع
CREATE INDEX IF NOT EXISTS idx_meals_day_of_week ON meals(day_of_week);
CREATE INDEX IF NOT EXISTS idx_app_settings_key ON app_settings(setting_key);

-- تحديث القيم الموجودة في meals لتكون 'all' إذا كانت null
UPDATE meals SET day_of_week = 'all' WHERE day_of_week IS NULL;
