-- إضافة عمود storage_path لجدول progress_photos
-- شغّل هذا في Supabase SQL Editor

-- إضافة عمود storage_path (اختياري للتوافق مع الصور القديمة)
ALTER TABLE progress_photos 
ADD COLUMN IF NOT EXISTS storage_path TEXT;

-- إنشاء فهرس للبحث السريع
CREATE INDEX IF NOT EXISTS idx_progress_photos_storage_path 
ON progress_photos(storage_path);

-- =====================================================
-- إعداد Supabase Storage Bucket
-- =====================================================

-- 1. اذهب إلى Supabase Dashboard
-- 2. اختر Storage من القائمة الجانبية
-- 3. اضغط "New bucket"
-- 4. أدخل الاسم: progress-photos
-- 5. اختر "Public bucket" لجعل الصور متاحة للعرض
-- 6. اضغط "Create bucket"

-- بعد إنشاء الـ bucket، أضف RLS policy للسماح بالرفع:
-- اذهب إلى Policies في الـ bucket وأضف:

-- Policy للقراءة (مطلوب لعرض الصور):
-- Name: Allow public read
-- Allowed operation: SELECT
-- Target roles: public
-- Policy: true

-- Policy للرفع (مطلوب لرفع الصور):
-- Name: Allow authenticated upload
-- Allowed operation: INSERT
-- Target roles: service_role
-- Policy: true

-- Policy للحذف (مطلوب لحذف الصور):
-- Name: Allow authenticated delete
-- Allowed operation: DELETE
-- Target roles: service_role
-- Policy: true
