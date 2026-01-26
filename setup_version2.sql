-- IraqFit Database Schema Version 2.0 for Supabase
-- Run this in the Supabase SQL Editor
-- This version includes all updates from the UI/UX overhaul

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- CORE TABLES
-- ============================================

-- Admins table (Super Admin / صاحب المشروع)
CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Coaches table (الكباتن)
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
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(coach_id, phone)
);

-- ============================================
-- WORKOUT SYSTEM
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

-- Workouts table (التمارين)
CREATE TABLE IF NOT EXISTS workouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
-- MEAL BUILDER SYSTEM (نظام صانع الوجبات)
-- ============================================

-- Meal templates (قوالب الوجبات)
CREATE TABLE IF NOT EXISTS meal_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coach_id UUID REFERENCES coaches(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  calories INTEGER NOT NULL,
  protein DECIMAL(5,2),
  carbs DECIMAL(5,2),
  fats DECIMAL(5,2),
  ingredients TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Meals table (الوجبات - مع دعم التخصيص اليومي)
CREATE TABLE IF NOT EXISTS meals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trainee_id UUID REFERENCES trainees(id) ON DELETE CASCADE,
  template_id UUID REFERENCES meal_templates(id) ON DELETE SET NULL,
  day_of_week INTEGER DEFAULT NULL CHECK (day_of_week IS NULL OR (day_of_week >= 0 AND day_of_week <= 6)),
  meal_type VARCHAR(20) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  name VARCHAR(100) NOT NULL,
  calories INTEGER NOT NULL,
  protein DECIMAL(5,2),
  carbs DECIMAL(5,2),
  fats DECIMAL(5,2),
  ingredients TEXT,
  alternative_name VARCHAR(100),
  alternative_calories INTEGER,
  is_completed BOOLEAN DEFAULT false,
  completed_at DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Extra meals (الأكلات الخارجية - للتسجيل من المتدرب)
CREATE TABLE IF NOT EXISTS extra_meals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trainee_id UUID REFERENCES trainees(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  calories INTEGER,
  protein DECIMAL(5,1) DEFAULT 0,
  carbs DECIMAL(5,1) DEFAULT 0,
  fats DECIMAL(5,1) DEFAULT 0,
  notes TEXT,
  logged_at DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TRACKING & PROGRESS
-- ============================================

-- Progress photos (صور التطور)
CREATE TABLE IF NOT EXISTS progress_photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trainee_id UUID REFERENCES trainees(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  weight DECIMAL(5,2),
  notes TEXT,
  week_number INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Daily logs (سجل يومي)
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
-- PRODUCTS & NOTIFICATIONS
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

-- Notifications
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
-- SYSTEM SETTINGS (إعدادات النظام)
-- ============================================

-- Settings table for global app configuration
CREATE TABLE IF NOT EXISTS app_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value TEXT,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- DEFAULT DATA
-- ============================================

-- Insert default admin
INSERT INTO admins (phone, password, name) 
VALUES ('07700000000', 'admin123', 'مدير النظام')
ON CONFLICT (phone) DO NOTHING;

-- Note: GEMINI_API_KEY should be set via environment variable or through Admin dashboard
-- The admin can configure API key from the dashboard settings page

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_trainees_coach ON trainees(coach_id);
CREATE INDEX IF NOT EXISTS idx_workouts_trainee ON workouts(trainee_id);
CREATE INDEX IF NOT EXISTS idx_workouts_day ON workouts(day_of_week);
CREATE INDEX IF NOT EXISTS idx_meals_trainee ON meals(trainee_id);
CREATE INDEX IF NOT EXISTS idx_meals_day ON meals(day_of_week);
CREATE INDEX IF NOT EXISTS idx_extra_meals_trainee ON extra_meals(trainee_id);
CREATE INDEX IF NOT EXISTS idx_extra_meals_date ON extra_meals(logged_at);
CREATE INDEX IF NOT EXISTS idx_daily_logs_trainee_date ON daily_logs(trainee_id, log_date);
CREATE INDEX IF NOT EXISTS idx_progress_photos_trainee ON progress_photos(trainee_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, user_type);

-- ============================================
-- MIGRATION NOTES (ملاحظات الترحيل)
-- ============================================
-- 
-- التغييرات من الإصدار السابق:
-- 1. إضافة عمود day_of_week لجدول meals لدعم تخصيص الوجبات اليومي
-- 2. إضافة جدول app_settings لحفظ إعدادات التطبيق (مثل مفتاح Gemini API)
-- 3. إضافة فهارس إضافية لتحسين الأداء
-- 4. تحسين التعليقات والتوثيق
--
-- للترحيل من الإصدار السابق، قم بتشغيل:
-- ALTER TABLE meals ADD COLUMN IF NOT EXISTS day_of_week INTEGER CHECK (day_of_week IS NULL OR (day_of_week >= 0 AND day_of_week <= 6));
-- CREATE TABLE IF NOT EXISTS app_settings (...);
