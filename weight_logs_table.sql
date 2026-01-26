-- جدول تسجيل الوزن للمتدربين
-- Weight Logs Table for Supabase

CREATE TABLE IF NOT EXISTS weight_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trainee_id UUID NOT NULL REFERENCES trainees(id) ON DELETE CASCADE,
  weight DECIMAL(5,2) NOT NULL,
  notes TEXT,
  logged_at DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- فهرس للبحث السريع
CREATE INDEX IF NOT EXISTS idx_weight_logs_trainee_id ON weight_logs(trainee_id);
CREATE INDEX IF NOT EXISTS idx_weight_logs_logged_at ON weight_logs(logged_at);
CREATE INDEX IF NOT EXISTS idx_weight_logs_trainee_date ON weight_logs(trainee_id, logged_at DESC);

-- منع تكرار التسجيل في نفس اليوم (اختياري - يمكن إزالته إذا أردت السماح بأكثر من تسجيل يومي)
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_weight_logs_unique_daily ON weight_logs(trainee_id, logged_at);

-- Row Level Security (RLS)
ALTER TABLE weight_logs ENABLE ROW LEVEL SECURITY;

-- سياسة للسماح للخدمة بالوصول الكامل
CREATE POLICY "Service role has full access to weight_logs" ON weight_logs
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- أو يمكنك استخدام سياسات أكثر تحديداً:
-- CREATE POLICY "Trainees can view own weight logs" ON weight_logs
--   FOR SELECT
--   USING (auth.uid()::text = trainee_id::text);

-- CREATE POLICY "Trainees can insert own weight logs" ON weight_logs
--   FOR INSERT
--   WITH CHECK (auth.uid()::text = trainee_id::text);
