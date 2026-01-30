import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowRight, Phone, Calendar, Dumbbell, Utensils, Camera,
  MessageCircle, Trash2, Plus, CheckCircle2,
  Droplets, Footprints, TrendingUp, RefreshCw, Youtube, AlertTriangle, 
  Scale, Settings, User, Key, Home, MoreHorizontal, Edit, ChevronLeft,
  Flame, Target, Clock, XCircle, Image as ImageIcon
} from 'lucide-react';
import { useLocation, useParams } from 'wouter';
import { DAYS_AR, MEAL_TYPES_AR } from '@shared/types';
import type { Trainee, Workout, Meal, DailyLog, ProgressPhoto } from '@shared/types';

export default function TraineeDetail() {
  const { id } = useParams<{ id: string }>();
  const { coachTheme } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('home');
  const [selectedDay, setSelectedDay] = useState(new Date().getDay());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'info' | 'renew' | 'calories' | 'delete'>('info');
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [renewMonths, setRenewMonths] = useState(1);
  const [calorieLimit, setCalorieLimit] = useState<number | null>(null);

  const { data: trainee, isLoading } = useQuery<Trainee & { 
    daily_logs?: DailyLog[];
    progress_photos?: ProgressPhoto[];
  }>({
    queryKey: [`/api/coach/trainees/${id}`]
  });

  const { data: workouts = [] } = useQuery<Workout[]>({
    queryKey: [`/api/coach/trainee/${id}/workouts`],
    enabled: !!id
  });

  const { data: meals = [] } = useQuery<Meal[]>({
    queryKey: [`/api/coach/trainee/${id}/meals`],
    enabled: !!id
  });

  const { data: progressPhotos = [] } = useQuery<ProgressPhoto[]>({
    queryKey: [`/api/coach/trainee/${id}/progress-photos`],
    enabled: !!id
  });

  const { data: extraMeals = [] } = useQuery<{ id: string; name: string; calories: number; logged_at: string; created_at: string }[]>({
    queryKey: [`/api/coach/trainee/${id}/extra-meals`],
    enabled: !!id
  });

  const { data: weightLogs = [] } = useQuery<{ id: string; weight: number; notes: string | null; logged_at: string; created_at: string }[]>({
    queryKey: [`/api/coach/trainee/${id}/weight-logs`],
    enabled: !!id
  });

  const renewMutation = useMutation({
    mutationFn: async (months: number) => {
      return apiRequest('POST', `/api/coach/trainees/${id}/renew`, { months });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/coach/trainees/${id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/trainees'] });
      setIsSettingsOpen(false);
      toast({ title: 'تم بنجاح!', description: 'تم تجديد الاشتراك' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('DELETE', `/api/coach/trainees/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/trainees'] });
      setLocation('/coach');
      toast({ title: 'تم!', description: 'تم حذف المتدرب' });
    }
  });

  const calorieLimitMutation = useMutation({
    mutationFn: async (limit: number | null) => {
      return apiRequest('PATCH', `/api/coach/trainees/${id}/calorie-limit`, { daily_calorie_limit: limit });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/coach/trainees/${id}`] });
      setIsSettingsOpen(false);
      toast({ title: 'تم!', description: 'تم تحديث الحد اليومي للسعرات' });
    }
  });

  const updateTraineeMutation = useMutation({
    mutationFn: async (data: { name?: string; phone?: string; password?: string }) => {
      return apiRequest('PATCH', `/api/coach/trainees/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/coach/trainees/${id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/trainees'] });
      toast({ title: 'تم!', description: 'تم تحديث البيانات' });
    }
  });

  const sendWhatsApp = (message: string) => {
    if (!trainee) return;
    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${trainee.phone.replace(/^0/, '964')}?text=${encoded}`, '_blank');
  };

  const getDaysLeft = () => {
    if (!trainee?.subscription_end) return 0;
    const end = new Date(trainee.subscription_end);
    const now = new Date();
    return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  };

  const daysLeft = getDaysLeft();
  const isExpired = daysLeft <= 0;
  const isExpiring = daysLeft > 0 && daysLeft <= 7;

  const todayWorkouts = workouts.filter(w => Number(w.day_of_week) === selectedDay);
  const todayMeals = meals.filter(m => Number(m.day_of_week) === selectedDay);
  
  const totalCalories = todayMeals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const totalProtein = todayMeals.reduce((sum, m) => sum + (m.protein || 0), 0);
  const totalCarbs = todayMeals.reduce((sum, m) => sum + (m.carbs || 0), 0);
  const totalFat = todayMeals.reduce((sum, m) => sum + (m.fats || 0), 0);

  const todayLog = trainee?.daily_logs?.[0];

  const openSettings = (tab: 'info' | 'renew' | 'calories' | 'delete') => {
    if (trainee) {
      setEditName(trainee.name);
      setEditPhone(trainee.phone);
      setEditPassword('');
      setCalorieLimit(trainee.daily_calorie_limit || null);
    }
    setSettingsTab(tab);
    setIsSettingsOpen(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <div className="h-16 w-16 rounded-2xl bg-yellow-400 animate-pulse mx-auto mb-4" />
          <p className="text-gray-500 font-bold">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!trainee) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <XCircle className="h-16 w-16 mx-auto mb-4 text-red-400" />
          <p className="text-gray-500 font-bold mb-4">المتدرب غير موجود</p>
          <button 
            onClick={() => setLocation('/coach')} 
            className="bg-yellow-400 text-black px-6 py-3 rounded-2xl font-black"
          >
            رجوع
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen font-sans bg-gray-50 text-gray-900" dir="rtl">
      {/* Header */}
      <header className={`bg-gradient-to-l ${isExpired ? 'from-red-400 via-red-500 to-red-600 text-white' : isExpiring ? 'from-yellow-400 via-yellow-500 to-amber-500 text-black' : 'from-emerald-400 via-emerald-500 to-emerald-600 text-white'}`}>
        <div className="max-w-lg mx-auto px-4 py-5">
          <div className="flex items-center justify-between mb-4">
            <button 
              onClick={() => setLocation('/coach')} 
              className={`w-10 h-10 rounded-xl ${isExpiring ? 'bg-black/10' : 'bg-white/20'} backdrop-blur flex items-center justify-center`}
            >
              <ArrowRight size={20} />
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => sendWhatsApp(`مرحباً ${trainee.name}!`)}
                className={`w-10 h-10 rounded-xl ${isExpiring ? 'bg-black/10' : 'bg-white/20'} backdrop-blur flex items-center justify-center`}
              >
                <MessageCircle size={18} />
              </button>
              <button
                onClick={() => openSettings('info')}
                className={`w-10 h-10 rounded-xl ${isExpiring ? 'bg-black/10' : 'bg-white/20'} backdrop-blur flex items-center justify-center`}
              >
                <Settings size={18} />
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className={`w-16 h-16 rounded-2xl ${isExpiring ? 'bg-black/10' : 'bg-white/20'} backdrop-blur flex items-center justify-center font-black text-2xl border-2 ${isExpiring ? 'border-black/20' : 'border-white/30'}`}>
              {trainee.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-black">{trainee.name}</h1>
              <div className="flex items-center gap-3 mt-1">
                <span className={`text-sm ${isExpiring ? 'text-black/60' : 'text-white/70'}`} dir="ltr">{trainee.phone}</span>
                <Badge className={`rounded-lg px-2 py-0.5 text-xs ${isExpiring ? 'bg-black/20 text-black' : 'bg-white/20 text-white'}`}>
                  {isExpired ? 'منتهي' : `${daysLeft} يوم`}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-lg mx-auto px-4 py-5 pb-24">
        
        {/* Home Tab */}
        {activeTab === 'home' && (
          <div className="space-y-5">
            {/* Quick Stats */}
            <div className="grid grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl p-3 text-center border border-gray-200 shadow-sm">
                <Dumbbell className="mx-auto text-yellow-500 mb-1" size={20} />
                <p className="text-xl font-black">{workouts.length}</p>
                <p className="text-[9px] text-gray-500 font-bold">تمرين</p>
              </div>
              <div className="bg-white rounded-2xl p-3 text-center border border-gray-200 shadow-sm">
                <Utensils className="mx-auto text-orange-500 mb-1" size={20} />
                <p className="text-xl font-black">{meals.length}</p>
                <p className="text-[9px] text-gray-500 font-bold">وجبة</p>
              </div>
              <div className="bg-white rounded-2xl p-3 text-center border border-gray-200 shadow-sm">
                <Flame className="mx-auto text-red-500 mb-1" size={20} />
                <p className="text-xl font-black">{totalCalories}</p>
                <p className="text-[9px] text-gray-500 font-bold">سعرة</p>
              </div>
              <div className="bg-white rounded-2xl p-3 text-center border border-gray-200 shadow-sm">
                <Target className="mx-auto text-indigo-500 mb-1" size={20} />
                <p className="text-xl font-black">{totalProtein}g</p>
                <p className="text-[9px] text-gray-500 font-bold">بروتين</p>
              </div>
            </div>

            {/* Today's Activity */}
            {todayLog && (
              <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
                <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                  <TrendingUp className="text-yellow-500" size={20} />
                  نشاط اليوم
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-blue-50 p-4 rounded-2xl text-center">
                    <Droplets className="mx-auto text-blue-500 mb-2" size={24} />
                    <p className="text-2xl font-black text-blue-600">{((todayLog.water_intake || 0) / 1000).toFixed(1)}</p>
                    <p className="text-xs text-gray-500 font-bold">لتر ماء</p>
                  </div>
                  <div className="bg-emerald-50 p-4 rounded-2xl text-center">
                    <Footprints className="mx-auto text-emerald-500 mb-2" size={24} />
                    <p className="text-2xl font-black text-emerald-600">{(todayLog.steps || 0).toLocaleString()}</p>
                    <p className="text-xs text-gray-500 font-bold">خطوة</p>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-2xl text-center">
                    <Dumbbell className="mx-auto text-yellow-500 mb-2" size={24} />
                    <p className="text-lg font-black text-yellow-600">{todayLog.workout_completed ? 'مكتمل' : 'غير مكتمل'}</p>
                    <p className="text-xs text-gray-500 font-bold">التمرين</p>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-2xl text-center">
                    <Utensils className="mx-auto text-orange-500 mb-2" size={24} />
                    <p className="text-2xl font-black text-orange-600">{todayLog.meals_completed || 0}</p>
                    <p className="text-xs text-gray-500 font-bold">وجبات مكتملة</p>
                  </div>
                </div>
              </div>
            )}

            {/* Calorie Limit */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-xl flex items-center justify-center">
                    <Flame className="text-white" size={24} />
                  </div>
                  <div>
                    <p className="font-black">الحد اليومي للسعرات</p>
                    <p className="text-sm text-gray-500">
                      {trainee.daily_calorie_limit ? `${trainee.daily_calorie_limit} سعرة` : 'غير محدد'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => openSettings('calories')}
                  className="bg-gray-100 text-gray-600 px-4 py-2 rounded-xl font-bold text-sm"
                >
                  تعديل
                </button>
              </div>
            </div>

            {/* Weight Log */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
              <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                <Scale className="text-indigo-500" size={20} />
                سجل الوزن
              </h3>
              {weightLogs.length > 0 ? (
                <div className="space-y-2">
                  {weightLogs.slice(0, 3).map((log) => (
                    <div key={log.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                          <Scale className="text-indigo-500" size={18} />
                        </div>
                        <div>
                          <p className="font-black">{log.weight} كغم</p>
                          <p className="text-xs text-gray-500">{new Date(log.logged_at).toLocaleDateString('ar-IQ')}</p>
                        </div>
                      </div>
                      {log.notes && (
                        <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-lg">{log.notes}</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Scale className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                  <p className="text-gray-400 text-sm">لم يسجل المتدرب وزنه بعد</p>
                </div>
              )}
            </div>

          </div>
        )}

        {/* Workouts Tab */}
        {activeTab === 'workouts' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black">التمارين</h2>
                <p className="text-gray-500 text-sm">{workouts.length} تمرين</p>
              </div>
              <button
                onClick={() => setLocation(`/coach/workout-builder?trainee=${id}`)}
                className="bg-yellow-400 text-black px-4 py-2 rounded-xl font-bold flex items-center gap-2 shadow-lg active:scale-95 transition-all"
              >
                <Edit size={16} />
                تعديل
              </button>
            </div>

            {/* Day Selector */}
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {DAYS_AR.map((day, index) => {
                const dayWorkouts = workouts.filter(w => Number(w.day_of_week) === index);
                return (
                  <button
                    key={index}
                    onClick={() => setSelectedDay(index)}
                    className={`flex-shrink-0 px-4 py-2 rounded-xl font-bold text-sm transition-all ${
                      selectedDay === index
                        ? 'bg-yellow-400 text-black'
                        : 'bg-white text-gray-500 border border-gray-200'
                    }`}
                  >
                    {day}
                    {dayWorkouts.length > 0 && (
                      <span className={`mr-1 text-xs ${selectedDay === index ? 'text-black/60' : 'text-gray-400'}`}>
                        ({dayWorkouts.length})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Workouts List */}
            {todayWorkouts.length > 0 ? (
              <div className="space-y-3">
                {todayWorkouts.map((workout) => (
                  <div key={workout.id} className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-xl flex items-center justify-center">
                          <Dumbbell className="text-black" size={24} />
                        </div>
                        <div>
                          <p className="font-black">{workout.exercise_name}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                      {workout.sets && (
                        <span className="flex items-center gap-1">
                          <span className="font-black text-yellow-600">{workout.sets}</span> مجموعات
                        </span>
                      )}
                      {workout.reps && (
                        <span className="flex items-center gap-1">
                          <span className="font-black text-yellow-600">{workout.reps}</span> تكرار
                        </span>
                      )}
                    </div>
                    {workout.youtube_url && (
                      <a 
                        href={workout.youtube_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="mt-3 flex items-center gap-2 text-red-500 text-sm font-bold"
                      >
                        <Youtube size={16} />
                        شاهد الفيديو
                      </a>
                    )}
                    {workout.notes && (
                      <p className="mt-2 text-sm text-gray-500 bg-gray-50 p-2 rounded-lg">{workout.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-10 text-center border border-gray-200">
                <Dumbbell className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500 font-bold">لا يوجد تمارين لهذا اليوم</p>
                <button
                  onClick={() => setLocation(`/coach/workout-builder?trainee=${id}`)}
                  className="mt-4 bg-yellow-400 text-black px-5 py-2 rounded-xl font-bold inline-flex items-center gap-2"
                >
                  <Plus size={16} />
                  إضافة تمارين
                </button>
              </div>
            )}
          </div>
        )}

        {/* Meals Tab */}
        {activeTab === 'meals' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black">الوجبات</h2>
                <p className="text-gray-500 text-sm">{meals.length} وجبة</p>
              </div>
              <button
                onClick={() => setLocation(`/coach/meal-builder?trainee=${id}`)}
                className="bg-orange-500 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 shadow-lg active:scale-95 transition-all"
              >
                <Edit size={16} />
                تعديل
              </button>
            </div>

            {/* Day Selector */}
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {DAYS_AR.map((day, index) => {
                const dayMeals = meals.filter(m => Number(m.day_of_week) === index);
                return (
                  <button
                    key={index}
                    onClick={() => setSelectedDay(index)}
                    className={`flex-shrink-0 px-4 py-2 rounded-xl font-bold text-sm transition-all ${
                      selectedDay === index
                        ? 'bg-orange-500 text-white'
                        : 'bg-white text-gray-500 border border-gray-200'
                    }`}
                  >
                    {day}
                    {dayMeals.length > 0 && (
                      <span className={`mr-1 text-xs ${selectedDay === index ? 'text-white/70' : 'text-gray-400'}`}>
                        ({dayMeals.length})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Daily Macros */}
            <div className="bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl p-4 text-white">
              <p className="text-sm font-bold text-white/70 mb-2">{DAYS_AR[selectedDay]}</p>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div>
                  <p className="text-2xl font-black">{totalCalories}</p>
                  <p className="text-xs text-white/70">سعرة</p>
                </div>
                <div>
                  <p className="text-2xl font-black">{totalProtein}g</p>
                  <p className="text-xs text-white/70">بروتين</p>
                </div>
                <div>
                  <p className="text-2xl font-black">{totalCarbs}g</p>
                  <p className="text-xs text-white/70">كارب</p>
                </div>
                <div>
                  <p className="text-2xl font-black">{totalFat}g</p>
                  <p className="text-xs text-white/70">دهون</p>
                </div>
              </div>
            </div>

            {/* Meals by Type */}
            {todayMeals.length > 0 ? (
              <div className="space-y-3">
                {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((type) => {
                  const typeMeals = todayMeals.filter(m => m.meal_type === type);
                  if (typeMeals.length === 0) return null;
                  
                  return (
                    <div key={type} className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          type === 'breakfast' ? 'bg-yellow-100' :
                          type === 'lunch' ? 'bg-orange-100' :
                          type === 'dinner' ? 'bg-red-100' : 'bg-green-100'
                        }`}>
                          <Utensils className={`${
                            type === 'breakfast' ? 'text-yellow-600' :
                            type === 'lunch' ? 'text-orange-600' :
                            type === 'dinner' ? 'text-red-600' : 'text-green-600'
                          }`} size={16} />
                        </div>
                        <span className="font-black">{MEAL_TYPES_AR[type]}</span>
                      </div>
                      {typeMeals.map((meal) => (
                        <div key={meal.id} className="py-2 border-t border-gray-100 first:border-0 first:pt-0">
                          <p className="font-bold">{meal.name}</p>
                          <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                            <span>{meal.calories} سعرة</span>
                            <span>{meal.protein}g بروتين</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-10 text-center border border-gray-200">
                <Utensils className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500 font-bold">لا يوجد وجبات لهذا اليوم</p>
                <button
                  onClick={() => setLocation(`/coach/meal-builder?trainee=${id}`)}
                  className="mt-4 bg-orange-500 text-white px-5 py-2 rounded-xl font-bold inline-flex items-center gap-2"
                >
                  <Plus size={16} />
                  إضافة وجبات
                </button>
              </div>
            )}

            {/* Extra Meals */}
            {extraMeals.length > 0 && (
              <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
                <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                  <AlertTriangle className="text-orange-500" size={20} />
                  الأكلات الخارجية
                </h3>
                <div className="space-y-2">
                  {extraMeals.slice(0, 5).map((meal) => (
                    <div key={meal.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                      <div>
                        <p className="font-bold">{meal.name}</p>
                        <p className="text-xs text-gray-500">{new Date(meal.logged_at).toLocaleDateString('ar-IQ')}</p>
                      </div>
                      <span className="text-orange-500 font-black">{meal.calories} سعرة</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* More Tab */}
        {activeTab === 'more' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-2xl font-black">المزيد</h2>
              <p className="text-gray-500 text-sm">صور التقدم وإعدادات أخرى</p>
            </div>

            {/* Progress Photos */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
              <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                <Camera className="text-indigo-500" size={20} />
                صور التقدم
              </h3>
              {progressPhotos.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {progressPhotos.map((photo) => (
                    <div key={photo.id} className="relative aspect-square rounded-xl overflow-hidden">
                      <img 
                        src={photo.photo_url} 
                        alt="Progress" 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                        <p className="text-white text-xs font-bold">{new Date(photo.created_at).toLocaleDateString('ar-IQ')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <ImageIcon className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-400 text-sm">لم يرفع المتدرب صور بعد</p>
                </div>
              )}
            </div>

            {/* Trainee Info */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
              <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                <User className="text-yellow-500" size={20} />
                معلومات المتدرب
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-500">الاسم</span>
                  <span className="font-black">{trainee.name}</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-500">رقم الهاتف</span>
                  <span className="font-black" dir="ltr">{trainee.phone}</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-500">تاريخ الانتهاء</span>
                  <span className="font-black">{new Date(trainee.subscription_end).toLocaleDateString('ar-IQ')}</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-gray-500">الأيام المتبقية</span>
                  <Badge className={`rounded-lg ${isExpired ? 'bg-red-500' : isExpiring ? 'bg-yellow-400 text-black' : 'bg-emerald-500'} text-white`}>
                    {isExpired ? 'منتهي' : `${daysLeft} يوم`}
                  </Badge>
                </div>
              </div>
              <button
                onClick={() => openSettings('info')}
                className="w-full mt-4 bg-yellow-400 text-black py-3 rounded-xl font-black flex items-center justify-center gap-2"
              >
                <Edit size={18} />
                تعديل البيانات
              </button>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => openSettings('renew')}
                className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white p-4 rounded-2xl flex flex-col items-center gap-2 active:scale-95 transition-all shadow-lg"
              >
                <RefreshCw size={24} />
                <span className="text-sm font-black">تجديد الاشتراك</span>
              </button>
              <button
                onClick={() => openSettings('delete')}
                className="bg-gradient-to-br from-red-400 to-red-600 text-white p-4 rounded-2xl flex flex-col items-center gap-2 active:scale-95 transition-all shadow-lg"
              >
                <Trash2 size={24} />
                <span className="text-sm font-black">حذف المتدرب</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Settings Dialog */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="rounded-3xl bg-white max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-black text-xl flex items-center gap-2">
              {settingsTab === 'info' && <><User className="text-yellow-500" /> تعديل البيانات</>}
              {settingsTab === 'renew' && <><RefreshCw className="text-emerald-500" /> تجديد الاشتراك</>}
              {settingsTab === 'calories' && <><Flame className="text-orange-500" /> الحد اليومي للسعرات</>}
              {settingsTab === 'delete' && <><Trash2 className="text-red-500" /> حذف المتدرب</>}
            </DialogTitle>
          </DialogHeader>

          {/* Info Tab */}
          {settingsTab === 'info' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="font-bold">اسم المتدرب</Label>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="rounded-xl h-12"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">رقم الهاتف</Label>
                <Input
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="rounded-xl h-12"
                  dir="ltr"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">كلمة المرور الجديدة</Label>
                <Input
                  type="password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="اتركه فارغاً للإبقاء على القديمة"
                  className="rounded-xl h-12"
                />
              </div>
              <button
                onClick={() => {
                  const updates: any = {};
                  if (editName !== trainee.name) updates.name = editName;
                  if (editPhone !== trainee.phone) updates.phone = editPhone;
                  if (editPassword) updates.password = editPassword;
                  if (Object.keys(updates).length > 0) {
                    updateTraineeMutation.mutate(updates);
                  }
                  setIsSettingsOpen(false);
                }}
                disabled={updateTraineeMutation.isPending}
                className="w-full bg-yellow-400 text-black py-4 rounded-xl font-black"
              >
                {updateTraineeMutation.isPending ? 'جاري الحفظ...' : 'حفظ التغييرات'}
              </button>
            </div>
          )}

          {/* Renew Tab */}
          {settingsTab === 'renew' && (
            <div className="space-y-4">
              <div className="bg-emerald-50 p-4 rounded-2xl text-center">
                <p className="text-sm text-gray-600">الاشتراك الحالي ينتهي في</p>
                <p className="font-black text-xl mt-1">{new Date(trainee.subscription_end).toLocaleDateString('ar-IQ')}</p>
                <Badge className={`mt-2 ${isExpired ? 'bg-red-500' : isExpiring ? 'bg-yellow-400 text-black' : 'bg-emerald-500'} text-white`}>
                  {isExpired ? 'منتهي' : `${daysLeft} يوم متبقي`}
                </Badge>
              </div>
              <div className="space-y-2">
                <Label className="font-bold">عدد أشهر التجديد</Label>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 3, 6, 12].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setRenewMonths(m)}
                      className={`py-3 rounded-xl font-black transition-all ${
                        renewMonths === m 
                          ? 'bg-emerald-500 text-white' 
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() => renewMutation.mutate(renewMonths)}
                disabled={renewMutation.isPending}
                className="w-full bg-emerald-500 text-white py-4 rounded-xl font-black"
              >
                {renewMutation.isPending ? 'جاري التجديد...' : `تجديد ${renewMonths} شهر`}
              </button>
            </div>
          )}

          {/* Calories Tab */}
          {settingsTab === 'calories' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="font-bold">الحد الأقصى للسعرات اليومية</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="مثال: 2000"
                  value={calorieLimit || ''}
                  onChange={(e) => setCalorieLimit(e.target.value ? parseInt(e.target.value) : null)}
                  className="rounded-xl h-12"
                />
              </div>
              <p className="text-sm text-gray-500">
                سيتم تنبيه المتدرب عند تجاوز هذا الحد
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => calorieLimitMutation.mutate(null)}
                  className="flex-1 bg-gray-200 text-gray-700 py-4 rounded-xl font-black"
                >
                  إزالة الحد
                </button>
                <button
                  onClick={() => calorieLimitMutation.mutate(calorieLimit)}
                  disabled={calorieLimitMutation.isPending}
                  className="flex-1 bg-orange-500 text-white py-4 rounded-xl font-black"
                >
                  {calorieLimitMutation.isPending ? 'جاري الحفظ...' : 'حفظ'}
                </button>
              </div>
            </div>
          )}

          {/* Delete Tab */}
          {settingsTab === 'delete' && (
            <div className="space-y-4">
              <div className="bg-red-50 p-4 rounded-2xl text-center">
                <AlertTriangle className="mx-auto text-red-500 mb-2" size={40} />
                <p className="font-black text-red-600 text-lg">تحذير!</p>
                <p className="text-sm text-gray-600 mt-2">سيتم حذف جميع بيانات المتدرب بما في ذلك:</p>
                <ul className="text-xs text-gray-500 mt-2 space-y-1">
                  <li>التمارين والوجبات</li>
                  <li>صور التقدم</li>
                  <li>السجل اليومي</li>
                </ul>
              </div>
              <button
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
                className="w-full bg-red-500 text-white py-4 rounded-xl font-black"
              >
                {deleteMutation.isPending ? 'جاري الحذف...' : `حذف ${trainee.name} نهائياً`}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="max-w-lg mx-auto h-16 flex items-center justify-around px-4">
          <button 
            onClick={() => setActiveTab('home')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'home' ? 'text-yellow-500' : 'text-gray-400'}`}
          >
            <Home size={22} strokeWidth={activeTab === 'home' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الرئيسية</span>
          </button>
          <button 
            onClick={() => setActiveTab('workouts')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'workouts' ? 'text-yellow-500' : 'text-gray-400'}`}
          >
            <Dumbbell size={22} strokeWidth={activeTab === 'workouts' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">التمارين</span>
          </button>
          <button 
            onClick={() => setActiveTab('meals')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'meals' ? 'text-yellow-500' : 'text-gray-400'}`}
          >
            <Utensils size={22} strokeWidth={activeTab === 'meals' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الوجبات</span>
          </button>
          <button 
            onClick={() => setActiveTab('more')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'more' ? 'text-yellow-500' : 'text-gray-400'}`}
          >
            <MoreHorizontal size={22} strokeWidth={activeTab === 'more' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">المزيد</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
