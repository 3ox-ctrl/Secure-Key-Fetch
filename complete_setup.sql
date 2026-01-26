-- ============================================
-- Iraq-Fit Complete Database Setup
-- الإصدار الكامل لقاعدة بيانات تطبيق التدريب الرياضي
-- ============================================
-- تشغيل هذا الملف في Supabase SQL Editor
-- يتضمن جميع الجداول والأعمدة والفهارس والسياسات
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. CORE TABLES (الجداول الأساسية)
-- ============================================

-- Admins table (صاحب المشروع)
CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Coaches table (الكباتن/المدربين)
CREATE TABLE IF NOT EXISTS coaches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name VARCHAR(100) NOT NULL,
  subscription_end DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  logo_url TEXT,
  primary_color VARCHAR(7) DEFAULT '#10B981',
  secondary_color VARCHAR(7) DEFAULT '#059669',
  brand_name VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Trainees table (المتدربين)
CREATE TABLE IF NOT EXISTS trainees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coach_id UUID REFERENCES coaches(id) ON DELETE CASCADE,
  phone VARCHAR(20) NOT NULL,
  password TEXT NOT NULL,
  name VARCHAR(100) NOT NULL,
  subscription_end DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  current_weight DECIMAL(5,2),
  target_weight DECIMAL(5,2),
  height DECIMAL(5,2),
  age INTEGER,
  daily_calorie_limit INTEGER DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(coach_id, phone)
);

-- ============================================
-- 2. WORKOUT SYSTEM (نظام التمارين)
-- ============================================

-- Workout templates (قوالب التمارين)
CREATE TABLE IF NOT EXISTS workout_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coach_id UUID REFERENCES coaches(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  exercises JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Workouts table (التمارين للمتدربين)
CREATE TABLE IF NOT EXISTS workouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coach_id UUID REFERENCES coaches(id) ON DELETE SET NULL,
  trainee_id UUID REFERENCES trainees(id) ON DELETE CASCADE,
  template_id UUID REFERENCES workout_templates(id) ON DELETE SET NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  exercise_name VARCHAR(100) NOT NULL,
  sets INTEGER NOT NULL,
  reps INTEGER NOT NULL,
  youtube_url TEXT,
  notes TEXT,
  is_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 3. MEAL BUILDER SYSTEM (نظام صانع الوجبات)
-- ============================================

-- Meal templates (قوالب الوجبات)
CREATE TABLE IF NOT EXISTS meal_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coach_id UUID REFERENCES coaches(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  calories INTEGER NOT NULL DEFAULT 0,
  protein DECIMAL(5,2) DEFAULT 0,
  carbs DECIMAL(5,2) DEFAULT 0,
  fats DECIMAL(5,2) DEFAULT 0,
  ingredients TEXT,
  meals JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Meals table (الوجبات للمتدربين - مع دعم التخصيص اليومي)
CREATE TABLE IF NOT EXISTS meals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coach_id UUID REFERENCES coaches(id) ON DELETE SET NULL,
  trainee_id UUID REFERENCES trainees(id) ON DELETE CASCADE,
  template_id UUID REFERENCES meal_templates(id) ON DELETE SET NULL,
  day_of_week INTEGER DEFAULT NULL CHECK (day_of_week IS NULL OR (day_of_week >= 0 AND day_of_week <= 6)),
  meal_type VARCHAR(20) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  name VARCHAR(100) NOT NULL,
  calories INTEGER NOT NULL DEFAULT 0,
  protein DECIMAL(5,2) DEFAULT 0,
  carbs DECIMAL(5,2) DEFAULT 0,
  fats DECIMAL(5,2) DEFAULT 0,
  ingredients TEXT,
  alternative_name VARCHAR(100),
  alternative_calories INTEGER,
  is_completed BOOLEAN DEFAULT false,
  completed_at DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Extra meals (الأكلات الخارجية - يسجلها المتدرب)
CREATE TABLE IF NOT EXISTS extra_meals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trainee_id UUID REFERENCES trainees(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  calories INTEGER DEFAULT 0,
  protein DECIMAL(5,1) DEFAULT 0,
  carbs DECIMAL(5,1) DEFAULT 0,
  fats DECIMAL(5,1) DEFAULT 0,
  notes TEXT,
  logged_at DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 4. TRACKING & PROGRESS (التتبع والتقدم)
-- ============================================

-- Weight logs (سجل الوزن)
CREATE TABLE IF NOT EXISTS weight_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trainee_id UUID REFERENCES trainees(id) ON DELETE CASCADE,
  weight DECIMAL(5,2) NOT NULL,
  notes TEXT,
  logged_at DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Progress photos (صور التقدم)
CREATE TABLE IF NOT EXISTS progress_photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trainee_id UUID REFERENCES trainees(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  weight DECIMAL(5,2),
  notes TEXT,
  week_number INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Daily logs (السجل اليومي)
CREATE TABLE IF NOT EXISTS daily_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trainee_id UUID REFERENCES trainees(id) ON DELETE CASCADE,
  log_date DATE DEFAULT CURRENT_DATE,
  water_intake INTEGER DEFAULT 0,
  steps INTEGER DEFAULT 0,
  workout_completed BOOLEAN DEFAULT false,
  meals_completed INTEGER DEFAULT 0,
  pain_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(trainee_id, log_date)
);

-- ============================================
-- 5. PRODUCTS & NOTIFICATIONS
-- ============================================

-- Products (المنتجات - للمتجر)
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notifications (الإشعارات)
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  user_type VARCHAR(20) NOT NULL CHECK (user_type IN ('admin', 'coach', 'trainee')),
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 6. SYSTEM SETTINGS (إعدادات النظام)
-- ============================================

CREATE TABLE IF NOT EXISTS app_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value TEXT,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 7. DEFAULT DATA (البيانات الافتراضية)
-- ============================================

-- مدير النظام الافتراضي
INSERT INTO admins (phone, password, name) 
VALUES ('07700000000', 'admin123', 'مدير النظام')
ON CONFLICT (phone) DO NOTHING;

-- ============================================
-- 8. INDEXES (الفهارس لتحسين الأداء)
-- ============================================

-- Trainees indexes
CREATE INDEX IF NOT EXISTS idx_trainees_coach ON trainees(coach_id);
CREATE INDEX IF NOT EXISTS idx_trainees_phone ON trainees(phone);

-- Workouts indexes
CREATE INDEX IF NOT EXISTS idx_workouts_trainee ON workouts(trainee_id);
CREATE INDEX IF NOT EXISTS idx_workouts_coach ON workouts(coach_id);
CREATE INDEX IF NOT EXISTS idx_workouts_day ON workouts(day_of_week);
CREATE INDEX IF NOT EXISTS idx_workouts_trainee_day ON workouts(trainee_id, day_of_week);

-- Workout templates indexes
CREATE INDEX IF NOT EXISTS idx_workout_templates_coach ON workout_templates(coach_id);

-- Meals indexes
CREATE INDEX IF NOT EXISTS idx_meals_trainee ON meals(trainee_id);
CREATE INDEX IF NOT EXISTS idx_meals_coach ON meals(coach_id);
CREATE INDEX IF NOT EXISTS idx_meals_day ON meals(day_of_week);
CREATE INDEX IF NOT EXISTS idx_meals_trainee_day ON meals(trainee_id, day_of_week);

-- Meal templates indexes
CREATE INDEX IF NOT EXISTS idx_meal_templates_coach ON meal_templates(coach_id);

-- Extra meals indexes
CREATE INDEX IF NOT EXISTS idx_extra_meals_trainee ON extra_meals(trainee_id);
CREATE INDEX IF NOT EXISTS idx_extra_meals_date ON extra_meals(logged_at);
CREATE INDEX IF NOT EXISTS idx_extra_meals_trainee_date ON extra_meals(trainee_id, logged_at);

-- Weight logs indexes
CREATE INDEX IF NOT EXISTS idx_weight_logs_trainee ON weight_logs(trainee_id);
CREATE INDEX IF NOT EXISTS idx_weight_logs_date ON weight_logs(logged_at);
CREATE INDEX IF NOT EXISTS idx_weight_logs_trainee_date ON weight_logs(trainee_id, logged_at DESC);

-- Daily logs indexes
CREATE INDEX IF NOT EXISTS idx_daily_logs_trainee ON daily_logs(trainee_id);
CREATE INDEX IF NOT EXISTS idx_daily_logs_date ON daily_logs(log_date);
CREATE INDEX IF NOT EXISTS idx_daily_logs_trainee_date ON daily_logs(trainee_id, log_date);

-- Progress photos indexes
CREATE INDEX IF NOT EXISTS idx_progress_photos_trainee ON progress_photos(trainee_id);

-- Notifications indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, user_type);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = false;

-- App settings index
CREATE INDEX IF NOT EXISTS idx_app_settings_key ON app_settings(setting_key);

-- ============================================
-- 9. ROW LEVEL SECURITY (سياسات الأمان)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE coaches ENABLE ROW LEVEL SECURITY;
ALTER TABLE trainees ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE extra_meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE weight_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- Service role full access policies (للوصول عبر الـ API)
CREATE POLICY "Service role full access admins" ON admins FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access coaches" ON coaches FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access trainees" ON trainees FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access workout_templates" ON workout_templates FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access workouts" ON workouts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access meal_templates" ON meal_templates FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access meals" ON meals FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access extra_meals" ON extra_meals FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access weight_logs" ON weight_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access progress_photos" ON progress_photos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access daily_logs" ON daily_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access products" ON products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access notifications" ON notifications FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access app_settings" ON app_settings FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- 10. STORAGE BUCKET (للصور)
-- ============================================
-- ملاحظة: يجب إنشاء الـ bucket يدوياً من لوحة تحكم Supabase
-- 1. اذهب إلى Storage في لوحة تحكم Supabase
-- 2. أنشئ bucket جديد باسم "progress-photos"
-- 3. اجعله Public
-- 4. أضف السياسات التالية:
--    - السماح بالرفع للجميع (authenticated أو anon)
--    - السماح بالقراءة للجميع

-- ============================================
-- 11. NOTES (ملاحظات)
-- ============================================
-- 
-- day_of_week values:
-- 0 = السبت (Saturday)
-- 1 = الأحد (Sunday)
-- 2 = الاثنين (Monday)
-- 3 = الثلاثاء (Tuesday)
-- 4 = الأربعاء (Wednesday)
-- 5 = الخميس (Thursday)
-- 6 = الجمعة (Friday)
--
-- meal_type values:
-- breakfast = فطور
-- lunch = غداء
-- dinner = عشاء
-- snack = وجبة خفيفة
--
-- user_type values (for notifications):
-- admin = صاحب المشروع
-- coach = كابتن
-- trainee = متدرب
--
-- JSONB structures:
-- workout_templates.exercises: [{"name": "تمرين", "sets": 3, "reps": 10, "youtube_url": "..."}]
-- meal_templates.meals: [{"name": "وجبة", "calories": 500, "protein": 30, "carbs": 50, "fats": 20}]
--
-- ============================================
-- END OF SETUP
-- ============================================
