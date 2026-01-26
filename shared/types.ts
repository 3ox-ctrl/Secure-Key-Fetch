// IraqFit Types - أنواع البيانات

export interface Admin {
  id: string;
  phone: string;
  password: string;
  name: string;
  created_at: string;
}

export interface Coach {
  id: string;
  phone: string;
  password: string;
  name: string;
  subscription_end: string;
  is_active: boolean;
  logo_url?: string;
  primary_color: string;
  secondary_color: string;
  brand_name?: string;
  created_at: string;
}

export interface Trainee {
  id: string;
  coach_id: string;
  phone: string;
  password: string;
  name: string;
  subscription_end: string;
  is_active: boolean;
  current_weight?: number;
  target_weight?: number;
  height?: number;
  age?: number;
  daily_calorie_limit?: number;
  created_at: string;
}

export interface WorkoutTemplate {
  id: string;
  coach_id: string;
  name: string;
  description?: string;
  created_at: string;
}

export interface Workout {
  id: string;
  trainee_id: string;
  template_id?: string;
  day_of_week: number;
  exercise_name: string;
  sets: number;
  reps: number;
  youtube_url?: string;
  notes?: string;
  is_completed: boolean;
  created_at: string;
}

export interface MealTemplate {
  id: string;
  coach_id: string;
  name: string;
  description?: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  ingredients?: string;
  meals?: any[];
  created_at: string;
}

export interface Meal {
  id: string;
  trainee_id: string;
  template_id?: string;
  day_of_week: number;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  ingredients?: string;
  alternative_name?: string;
  alternative_calories?: number;
  is_completed: boolean;
  completed_at?: string;
  created_at: string;
}

export interface ExtraMeal {
  id: string;
  trainee_id: string;
  name: string;
  calories?: number;
  notes?: string;
  logged_at: string;
  created_at: string;
}

export interface ProgressPhoto {
  id: string;
  trainee_id: string;
  photo_url: string;
  weight?: number;
  notes?: string;
  week_number?: number;
  created_at: string;
}

export interface DailyLog {
  id: string;
  trainee_id: string;
  log_date: string;
  water_intake: number;
  steps: number;
  workout_completed: boolean;
  meals_completed: number;
  pain_notes?: string;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  image_url?: string;
  is_available: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  user_type: 'admin' | 'coach' | 'trainee';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export type UserRole = 'admin' | 'coach' | 'trainee';

export interface AuthUser {
  id: string;
  phone: string;
  name: string;
  role: UserRole;
  coach?: Coach;
}

export interface LoginRequest {
  phone: string;
  password: string;
  role: UserRole;
}

export interface TraineeStatus {
  id: string;
  name: string;
  phone: string;
  status: 'green' | 'yellow' | 'red';
  subscription_days_left: number;
  last_activity?: string;
}

export interface CalorieInfo {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  serving_size: string;
}

export const DAYS_AR = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت'
];

export const MEAL_TYPES_AR = {
  breakfast: 'الفطور',
  lunch: 'الغداء',
  dinner: 'العشاء',
  snack: 'سناك'
};
