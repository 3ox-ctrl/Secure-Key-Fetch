import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import {
  Home, Dumbbell, Utensils, ShoppingBag, Trophy, CheckCircle2,
  Droplets, Plus, Minus, ArrowRight, Sparkles, Footprints,
  Timer, Youtube, RefreshCw, Send, Camera,
  Upload, X, Image, Scale, Settings, LogOut, User, Bell, Trash2, Edit3
} from 'lucide-react';
import type { Meal, Workout, DailyLog, Product, CalorieInfo, Trainee } from '@shared/types';
import { DAYS_AR, MEAL_TYPES_AR } from '@shared/types';

// شريط التقدم المخصص
const ProgressBar = ({ progress, colorClass, label, current, target, unit }: {
  progress: number;
  colorClass: string;
  label: string;
  current: number;
  target: number;
  unit: string;
}) => {
  return (
    <div className="bg-white border-gray-200 shadow-sm p-5 rounded-[2.5rem] border">
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs font-black text-gray-500 uppercase tracking-widest">{label}</span>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${colorClass} bg-opacity-20`}>
          الهدف: {target} {unit}
        </span>
      </div>
      <div className="flex items-baseline gap-1 mb-2">
        <span className="text-2xl font-black">{current.toLocaleString()}</span>
        <span className="text-[10px] text-gray-400 font-bold">{unit}</span>
      </div>
      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
        <div 
          className={`h-full transition-all duration-1000 ${colorClass}`} 
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
    </div>
  );
};

// دالة ضغط الصورة
const compressImage = (file: File, maxWidth: number = 800, quality: number = 0.7): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = document.createElement('img');
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

interface ExtraMeal {
  id: string;
  name: string;
  calories: number;
  notes?: string;
  logged_at: string;
}

interface ProgressPhoto {
  id: string;
  photo_url: string;
  weight?: number;
  notes?: string;
  created_at: string;
}

export default function TraineeDashboard() {
  const { user, logout, coachTheme } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('home');
  const [isWorkoutMode, setIsWorkoutMode] = useState(false);
  const [selectedWorkoutDay, setSelectedWorkoutDay] = useState(new Date().getDay());
  const [selectedMealDay, setSelectedMealDay] = useState(new Date().getDay());
  const [calorieQuery, setCalorieQuery] = useState('');
  const [isSearchingCalories, setIsSearchingCalories] = useState(false);
  const [calorieResult, setCalorieResult] = useState<CalorieInfo | null>(null);
  const [stepsInput, setStepsInput] = useState(0);
  const [isAddingMeal, setIsAddingMeal] = useState(false);
  const [isManualMealOpen, setIsManualMealOpen] = useState(false);
  const [manualMealName, setManualMealName] = useState('');
  const [manualMealCalories, setManualMealCalories] = useState('');
  const [editingExtraMeal, setEditingExtraMeal] = useState<ExtraMeal | null>(null);
  const [waterInput, setWaterInput] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [isWeightDialogOpen, setIsWeightDialogOpen] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const today = new Date();
  const dayOfWeek = today.getDay();
  const currentDayName = DAYS_AR[dayOfWeek];

  const { data: dailyLog, refetch: refetchDailyLog } = useQuery<DailyLog>({
    queryKey: ['/api/trainee/daily-log']
  });

  const { data: todayWorkouts = [] } = useQuery<Workout[]>({
    queryKey: ['/api/trainee/workouts/today']
  });

  // جلب كل تمارين الأسبوع
  const { data: weeklyWorkouts = [] } = useQuery<Workout[]>({
    queryKey: ['/api/trainee/workouts/week']
  });

  // تصفية التمارين حسب اليوم المختار
  const selectedDayWorkouts = weeklyWorkouts.filter(w => w.day_of_week === selectedWorkoutDay);

  const { data: todayMeals = [] } = useQuery<Meal[]>({
    queryKey: ['/api/trainee/meals/today']
  });

  // جلب كل وجبات الأسبوع
  const { data: weeklyMeals = [] } = useQuery<Meal[]>({
    queryKey: ['/api/trainee/meals/week']
  });

  // تصفية الوجبات حسب اليوم المختار
  const selectedDayMeals = weeklyMeals.filter(m => m.day_of_week === selectedMealDay);

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['/api/products']
  });

  const { data: extraMeals = [] } = useQuery<ExtraMeal[]>({
    queryKey: ['/api/trainee/extra-meals/today']
  });

  const { data: progressPhotos = [] } = useQuery<ProgressPhoto[]>({
    queryKey: ['/api/trainee/progress-photos']
  });

  const { data: photoCount } = useQuery<{ count: number; limit: number }>({
    queryKey: ['/api/trainee/progress-photos/today-count']
  });

  const { data: traineeProfile } = useQuery<Trainee>({
    queryKey: ['/api/trainee/profile']
  });

  useEffect(() => {
    if (dailyLog?.steps) {
      setStepsInput(dailyLog.steps);
    }
  }, [dailyLog]);

  const updateWaterMutation = useMutation({
    mutationFn: async (amount: number) => {
      return apiRequest('POST', '/api/trainee/water', { amount });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/daily-log'] });
    }
  });

  const updateStepsMutation = useMutation({
    mutationFn: async (steps: number) => {
      return apiRequest('POST', '/api/trainee/steps', { steps });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/daily-log'] });
      toast({ title: 'تمام!', description: 'تم تحديث الخطوات' });
    }
  });

  // جلب سجل الوزن
  const { data: weightLogs = [] } = useQuery<any[]>({
    queryKey: ['/api/trainee/weight-logs']
  });

  const latestWeight = weightLogs.length > 0 ? weightLogs[0] : null;

  const addWeightMutation = useMutation({
    mutationFn: async (weight: number) => {
      return apiRequest('POST', '/api/trainee/weight-logs', { weight });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/weight-logs'] });
      toast({ title: 'تمام!', description: 'تم تسجيل الوزن' });
      setWeightInput('');
      setIsWeightDialogOpen(false);
    }
  });

  const completeWorkoutMutation = useMutation({
    mutationFn: async (workoutId: string) => {
      return apiRequest('POST', `/api/trainee/workouts/${workoutId}/complete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/workouts/today'] });
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/daily-log'] });
    }
  });

  const completeMealMutation = useMutation({
    mutationFn: async (mealId: string) => {
      return apiRequest('POST', `/api/trainee/meals/${mealId}/complete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/meals/today'] });
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/daily-log'] });
    }
  });

  const swapMealMutation = useMutation({
    mutationFn: async (mealId: string) => {
      return apiRequest('POST', `/api/trainee/meals/${mealId}/swap`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/meals/today'] });
      toast({ title: 'تم!', description: 'تم تبديل الوجبة بالبديل' });
    }
  });

  const addExtraMealMutation = useMutation({
    mutationFn: async (data: { name: string; calories: number; protein?: number; carbs?: number; fats?: number }) => {
      return apiRequest('POST', '/api/trainee/extra-meals', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/extra-meals/today'] });
      setCalorieResult(null);
      setCalorieQuery('');
      setIsAddingMeal(false);
      setIsManualMealOpen(false);
      setManualMealName('');
      setManualMealCalories('');
      toast({ title: 'تمام!', description: 'تم إضافة الأكلة للسجل' });
    }
  });

  const deleteExtraMealMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest('DELETE', `/api/trainee/extra-meals/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/extra-meals/today'] });
      toast({ title: 'تمام!', description: 'تم حذف الأكلة' });
    }
  });

  const updateExtraMealMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; calories: number }) => {
      return apiRequest('PATCH', `/api/trainee/extra-meals/${data.id}`, { 
        name: data.name, 
        calories: data.calories 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/extra-meals/today'] });
      setEditingExtraMeal(null);
      setManualMealName('');
      setManualMealCalories('');
      toast({ title: 'تمام!', description: 'تم تحديث الأكلة' });
    }
  });

  const setWaterDirectMutation = useMutation({
    mutationFn: async (amount: number) => {
      return apiRequest('POST', '/api/trainee/water/set', { amount });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/daily-log'] });
    }
  });

  const handleAddManualMeal = () => {
    if (!manualMealName.trim()) {
      toast({ title: 'تنبيه', description: 'ادخل اسم الأكلة', variant: 'destructive' });
      return;
    }
    const calories = parseInt(manualMealCalories) || 0;
    if (calories <= 0) {
      toast({ title: 'تنبيه', description: 'ادخل عدد السعرات', variant: 'destructive' });
      return;
    }
    addExtraMealMutation.mutate({
      name: manualMealName.trim(),
      calories,
      protein: 0,
      carbs: 0,
      fats: 0
    });
  };

  const uploadPhotoMutation = useMutation({
    mutationFn: async (data: { photo_url: string; weight?: number }) => {
      return apiRequest('POST', '/api/trainee/progress-photos', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/progress-photos'] });
      queryClient.invalidateQueries({ queryKey: ['/api/trainee/progress-photos/today-count'] });
      setSelectedPhoto(null);
      setIsUploadingPhoto(false);
      toast({ title: 'تمام!', description: 'تم رفع الصورة بنجاح' });
    },
    onError: async (error: any) => {
      let message = 'فشل رفع الصورة';
      if (error?.json) {
        try {
          const data = await error.json();
          message = data.error || message;
        } catch {}
      }
      toast({ title: 'خطأ', description: message, variant: 'destructive' });
    }
  });

  const searchCalories = async () => {
    if (!calorieQuery.trim()) return;
    setIsSearchingCalories(true);
    setCalorieResult(null);
    try {
      const response = await fetch('/api/ai/calories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: calorieQuery })
      });
      if (response.ok) {
        const data = await response.json();
        if (data && typeof data.calories === 'number') {
          setCalorieResult(data);
        } else {
          toast({ title: 'تنبيه', description: 'لم نتمكن من حساب السعرات', variant: 'destructive' });
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast({ title: 'خطأ', description: errorData.error || 'فشل البحث', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'خطأ', description: 'فشل الاتصال بالخادم', variant: 'destructive' });
    }
    setIsSearchingCalories(false);
  };

  const handleSaveSteps = () => {
    if (stepsInput < 0) {
      toast({ title: 'تنبيه', description: 'عدد الخطوات يجب أن يكون أكبر من صفر', variant: 'destructive' });
      return;
    }
    if (stepsInput > 100000) {
      toast({ title: 'تنبيه', description: 'عدد الخطوات كبير جداً', variant: 'destructive' });
      return;
    }
    updateStepsMutation.mutate(stepsInput);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if ((photoCount?.count || 0) >= 2) {
      toast({ title: 'تنبيه', description: 'وصلت الحد الأقصى (صورتين يومياً)', variant: 'destructive' });
      return;
    }

    try {
      const compressed = await compressImage(file, 800, 0.7);
      setSelectedPhoto(compressed);
      setIsUploadingPhoto(true);
    } catch {
      toast({ title: 'خطأ', description: 'فشل معالجة الصورة', variant: 'destructive' });
    }
  };

  const handleUploadPhoto = () => {
    if (!selectedPhoto) return;
    uploadPhotoMutation.mutate({
      photo_url: selectedPhoto
    });
  };

  // Calculations
  const waterCups = Math.round((dailyLog?.water_intake || 0) / 250);
  const waterLiters = ((dailyLog?.water_intake || 0) / 1000).toFixed(1);
  const steps = dailyLog?.steps || 0;
  const completedWorkouts = todayWorkouts.filter(w => w.is_completed).length;
  const totalWorkouts = todayWorkouts.length;
  const workoutProgress = totalWorkouts > 0 ? (completedWorkouts / totalWorkouts) * 100 : 0;
  const stepsProgress = (steps / 10000) * 100;
  const completedMeals = todayMeals.filter(m => m.is_completed).length;
  const extraCalories = extraMeals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const totalCaloriesEaten = todayMeals.filter(m => m.is_completed).reduce((sum, m) => sum + (m.calories || 0), 0) + extraCalories;
  const dailyCalorieLimit = traineeProfile?.daily_calorie_limit;
  const totalCaloriesTarget = dailyCalorieLimit || todayMeals.reduce((sum, m) => sum + (m.calories || 0), 0) || 2000;
  const calsProgress = (totalCaloriesEaten / totalCaloriesTarget) * 100;
  const isOverLimit = dailyCalorieLimit && totalCaloriesEaten > dailyCalorieLimit;

  const cardClass = 'bg-white border-gray-200 shadow-sm';
  const primaryColor = coachTheme?.primary_color || '#10B981';

  const coachInfo = {
    name: coachTheme?.brand_name || 'IraqFit',
    image: coachTheme?.logo_url || ''
  };

  return (
    <div className="min-h-screen font-sans bg-gray-50 text-gray-900" dir="rtl">
      
      {/* وضعية التمرين - مُحسّنة */}
      {isWorkoutMode && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-gradient-to-b from-gray-50 via-white to-gray-100">
          {/* Header */}
          <div className="p-4 pt-6">
            <div className="flex justify-between items-center mb-6">
              <button 
                onClick={() => setIsWorkoutMode(false)} 
                className="bg-white shadow-md p-3 rounded-2xl text-gray-700 border border-gray-200"
              >
                <ArrowRight />
              </button>
              <div className="text-center">
                <h2 className="text-yellow-600 font-black text-2xl tracking-wider flex items-center gap-2 justify-center">
                  <Dumbbell className="h-6 w-6" />
                  وضع البطل
                </h2>
                <p className="text-xs text-gray-500 mt-1">يلا نحرق الدهون!</p>
              </div>
              <div className="w-12"></div>
            </div>

            {/* أيام الأسبوع - Scrollable */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {DAYS_AR.map((day, index) => {
                const dayWorkouts = weeklyWorkouts.filter(w => w.day_of_week === index);
                const isToday = index === new Date().getDay();
                const isSelected = index === selectedWorkoutDay;
                const completedCount = dayWorkouts.filter(w => w.is_completed).length;
                const hasWorkouts = dayWorkouts.length > 0;
                
                return (
                  <button
                    key={index}
                    onClick={() => setSelectedWorkoutDay(index)}
                    className={`flex-shrink-0 px-4 py-3 rounded-2xl transition-all relative ${
                      isSelected 
                        ? 'bg-yellow-400 text-black shadow-lg shadow-yellow-400/30' 
                        : isToday
                          ? 'bg-yellow-50 text-yellow-600 border-2 border-yellow-400'
                          : hasWorkouts
                            ? 'bg-white text-gray-700 border border-gray-200 shadow-sm'
                            : 'bg-gray-100 text-gray-400 border border-gray-200'
                    }`}
                    data-testid={`button-day-${index}`}
                  >
                    <div className="text-center">
                      <p className={`text-[10px] font-bold ${isSelected ? 'text-black/60' : 'text-gray-400'}`}>
                        {isToday ? 'اليوم' : ''}
                      </p>
                      <p className="font-black text-sm">{day}</p>
                      {hasWorkouts && (
                        <div className={`mt-1 text-[10px] font-bold ${isSelected ? 'text-black/80' : 'text-gray-500'}`}>
                          {completedCount}/{dayWorkouts.length}
                        </div>
                      )}
                    </div>
                    {hasWorkouts && completedCount === dayWorkouts.length && dayWorkouts.length > 0 && (
                      <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-0.5">
                        <CheckCircle2 size={12} className="text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* قائمة التمارين */}
          <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
            {/* ملخص اليوم */}
            <div className="bg-white rounded-3xl p-4 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-xs">تمارين يوم {DAYS_AR[selectedWorkoutDay]}</p>
                  <p className="text-gray-800 font-black text-2xl">
                    {selectedDayWorkouts.filter(w => w.is_completed).length} / {selectedDayWorkouts.length}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-gray-500 text-xs">نسبة الإنجاز</p>
                  <p className="text-yellow-600 font-black text-2xl">
                    {selectedDayWorkouts.length > 0 
                      ? Math.round((selectedDayWorkouts.filter(w => w.is_completed).length / selectedDayWorkouts.length) * 100)
                      : 0}%
                  </p>
                </div>
              </div>
              {/* شريط التقدم */}
              <div className="mt-3 bg-gray-200 rounded-full h-2 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-yellow-400 to-yellow-500 transition-all duration-500"
                  style={{ 
                    width: `${selectedDayWorkouts.length > 0 
                      ? (selectedDayWorkouts.filter(w => w.is_completed).length / selectedDayWorkouts.length) * 100 
                      : 0}%` 
                  }}
                />
              </div>
            </div>

            {selectedDayWorkouts.length === 0 ? (
              <div className="text-center py-16">
                <div className="bg-gray-100 w-24 h-24 rounded-full mx-auto flex items-center justify-center mb-4">
                  <Dumbbell className="h-12 w-12 text-gray-400" />
                </div>
                <p className="text-gray-700 font-bold text-lg">يوم راحة!</p>
                <p className="text-gray-500 text-sm mt-1">ما عدك تمارين هاي اليوم، استريح شوية</p>
              </div>
            ) : (
              selectedDayWorkouts.map((w, idx) => (
                <div 
                  key={w.id} 
                  className={`relative overflow-hidden rounded-3xl transition-all duration-300 ${
                    w.is_completed 
                      ? 'bg-green-50 border-2 border-green-400' 
                      : 'bg-white border border-gray-200 shadow-sm'
                  }`}
                >
                  {/* رقم التمرين */}
                  <div className={`absolute top-0 right-0 px-4 py-2 rounded-bl-2xl font-black text-sm ${
                    w.is_completed ? 'bg-green-500 text-white' : 'bg-yellow-400 text-black'
                  }`}>
                    {idx + 1}
                  </div>

                  <div className="p-5 pt-10">
                    {/* معلومات التمرين */}
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className={`text-xl font-black leading-tight mb-2 ${
                          w.is_completed ? 'text-green-600' : 'text-gray-800'
                        }`}>
                          {w.exercise_name}
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          <span className="bg-gray-100 px-3 py-1.5 rounded-xl text-xs font-bold text-gray-700">
                            {w.sets} جولات
                          </span>
                          <span className="bg-gray-100 px-3 py-1.5 rounded-xl text-xs font-bold text-gray-700">
                            {w.reps} تكرار
                          </span>
                        </div>
                      </div>
                      {w.youtube_url && (
                        <button 
                          onClick={() => window.open(w.youtube_url, '_blank')} 
                          className="bg-red-50 text-red-500 p-3 rounded-2xl border border-red-200 hover:bg-red-100 transition-all"
                          data-testid={`button-youtube-${w.id}`}
                        >
                          <Youtube size={24} />
                        </button>
                      )}
                    </div>

                    {/* ملاحظات التمرين */}
                    {w.notes && (
                      <div className="bg-gray-50 rounded-xl p-3 mb-4 text-gray-600 text-sm border border-gray-100">
                        {w.notes}
                      </div>
                    )}

                    {/* زر الإكمال */}
                    <button 
                      onClick={() => completeWorkoutMutation.mutate(w.id)}
                      disabled={selectedWorkoutDay !== new Date().getDay()}
                      className={`w-full py-4 rounded-2xl font-black text-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                        w.is_completed 
                          ? 'bg-green-500 text-white shadow-lg shadow-green-500/30' 
                          : 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-black shadow-lg shadow-yellow-500/30'
                      }`}
                      data-testid={`button-complete-${w.id}`}
                    >
                      {w.is_completed ? (
                        <span className="flex items-center justify-center gap-2">
                          <CheckCircle2 size={20} />
                          خلصته يا بطل!
                        </span>
                      ) : (
                        'خلصت؟ كبّسني!'
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-4 bg-white/80 backdrop-blur-sm border-t border-gray-200">
            <button 
              onClick={() => setIsWorkoutMode(false)} 
              className="w-full py-3 text-gray-500 font-bold text-center hover:text-gray-700 transition-all"
            >
              رجوع للصفحة الرئيسية
            </button>
          </div>
        </div>
      )}

      <div className="max-w-md mx-auto px-5 pt-6 min-h-screen overflow-y-auto pb-32">
        
        {/* الصفحة الرئيسية */}
        {activeTab === 'home' && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center pt-2 px-1">
              <div className="flex items-center gap-3">
                <div className="relative">
                  {coachInfo.image ? (
                    <img src={coachInfo.image} className="w-14 h-14 rounded-2xl bg-zinc-800 border-2 border-yellow-400 shadow-xl" alt="Coach" />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white border-2 border-yellow-400" style={{ backgroundColor: primaryColor }}>
                      <Dumbbell className="h-6 w-6" />
                    </div>
                  )}
                  <div className="absolute -top-1 -left-1 bg-yellow-400 text-black p-1 rounded-lg">
                    <Trophy size={10} />
                  </div>
                </div>
                <div>
                  <h2 className="font-black text-sm leading-tight">{coachInfo.name}</h2>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">محارب نشط</p>
                </div>
              </div>
              <button onClick={() => setActiveTab('settings')} className={`${cardClass} p-3 rounded-2xl border`} data-testid="button-settings">
                <Settings size={20} className="text-gray-400" />
              </button>
            </div>

            <div className="px-1">
              <h1 className="text-gray-400 text-lg leading-none">هلا بالبطل، {user?.name}</h1>
              <p className="text-2xl font-black mt-1 uppercase tracking-tighter">خطة يوم {currentDayName}</p>
            </div>

            {/* Progress Bars */}
            <div className="space-y-4">
              <ProgressBar 
                label="إنجاز التمرين" 
                current={completedWorkouts} 
                target={totalWorkouts || 1} 
                unit="تمرين" 
                progress={workoutProgress} 
                colorClass="bg-yellow-400" 
              />
              <ProgressBar 
                label="السعرات المكتسبة" 
                current={totalCaloriesEaten} 
                target={totalCaloriesTarget} 
                unit="سعرة" 
                progress={calsProgress} 
                colorClass="bg-orange-500" 
              />
              <ProgressBar 
                label="الخطوات اليومية" 
                current={steps} 
                target={10000} 
                unit="خطوة" 
                progress={stepsProgress} 
                colorClass="bg-emerald-500" 
              />
            </div>

            {/* Water & Steps */}
            <div className="space-y-4">
              <div className={`${cardClass} p-6 rounded-[2.5rem] border flex items-center justify-between`}>
                <div className="flex items-center gap-4">
                  <div className="bg-blue-500 text-white p-4 rounded-[1.5rem] shadow-xl">
                    <Droplets size={24} />
                  </div>
                  <div>
                    <p className="font-black text-2xl leading-none">{waterLiters} <span className="text-xs">لتر</span></p>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">شرب المي</p>
                  </div>
                </div>
                <div className="flex gap-2 items-center">
                  <button 
                    onClick={() => updateWaterMutation.mutate(-250)} 
                    className="bg-blue-500 text-white p-3 rounded-2xl shadow-lg active:scale-90 transition-all"
                    data-testid="button-water-minus"
                  >
                    <Minus size={18} />
                  </button>
                  <input
                    type="number"
                    placeholder="مل"
                    value={waterInput || (dailyLog?.water_intake || '')}
                    onChange={(e) => setWaterInput(e.target.value)}
                    onBlur={() => {
                      if (waterInput) {
                        setWaterDirectMutation.mutate(Number(waterInput));
                        setWaterInput('');
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && waterInput) {
                        setWaterDirectMutation.mutate(Number(waterInput));
                        setWaterInput('');
                      }
                    }}
                    className="w-20 bg-gray-100 rounded-xl py-2 px-2 text-center text-sm font-bold outline-none"
                    data-testid="input-water-amount"
                  />
                  <button 
                    onClick={() => updateWaterMutation.mutate(250)} 
                    className="bg-blue-500 text-white p-3 rounded-2xl shadow-lg active:scale-90 transition-all"
                    data-testid="button-water-plus"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>

              <div className={`${cardClass} p-7 rounded-[3rem] border relative overflow-hidden`}>
                <div className="flex justify-between items-center relative z-10">
                  <div>
                    <p className="text-[10px] font-black uppercase opacity-60 tracking-widest">سجل خطواتك يدوياً</p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <input 
                        type="number" 
                        value={stepsInput} 
                        onChange={(e) => setStepsInput(parseInt(e.target.value) || 0)}
                        className="bg-transparent text-4xl font-black w-28 outline-none border-b-2 border-emerald-500/30"
                        data-testid="input-steps"
                      />
                      <span className="font-black text-xl text-emerald-500">خطوة</span>
                    </div>
                  </div>
                  <button 
                    onClick={handleSaveSteps}
                    disabled={updateStepsMutation.isPending}
                    className="bg-emerald-500 text-white px-6 py-3 rounded-2xl font-black disabled:opacity-50"
                    data-testid="button-save-steps"
                  >
                    {updateStepsMutation.isPending ? 'جاري...' : 'حفظ'}
                  </button>
                </div>
              </div>

              {/* Weight Card */}
              <div className={`${cardClass} p-6 rounded-[2.5rem] border flex items-center justify-between`}>
                <div className="flex items-center gap-4">
                  <div className="bg-purple-500 text-white p-4 rounded-[1.5rem] shadow-xl">
                    <Scale size={24} />
                  </div>
                  <div>
                    <p className="font-black text-2xl leading-none">
                      {latestWeight ? latestWeight.weight : '--'} <span className="text-xs">كجم</span>
                    </p>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      {latestWeight ? `آخر تحديث: ${new Date(latestWeight.logged_at).toLocaleDateString('ar-IQ')}` : 'سجل وزنك'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsWeightDialogOpen(true)}
                  className="bg-purple-500 text-white px-5 py-3 rounded-2xl font-black shadow-lg active:scale-90 transition-all"
                  data-testid="button-log-weight"
                >
                  <Plus size={18} className="inline ml-1" />
                  سجل
                </button>
              </div>
            </div>

            {/* Start Workout Button */}
            {totalWorkouts > 0 && (
              <button 
                onClick={() => setIsWorkoutMode(true)} 
                className="w-full bg-gradient-to-r from-yellow-400 to-yellow-500 text-black py-6 rounded-[3rem] font-black text-xl shadow-2xl shadow-yellow-500/30 active:scale-95 transition-all flex items-center justify-center gap-3"
                data-testid="button-start-workout-main"
              >
                <Dumbbell className="h-6 w-6" />
                يلا نتمرن يا بطل!
              </button>
            )}
          </div>
        )}

        {/* قسم الأكل */}
        {activeTab === 'food' && (
          <div className="space-y-6">
            {/* أيام الأسبوع للوجبات */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {DAYS_AR.map((day, index) => {
                const dayMeals = weeklyMeals.filter(m => m.day_of_week === index);
                const isToday = index === new Date().getDay();
                const isSelected = index === selectedMealDay;
                const completedCount = dayMeals.filter(m => m.is_completed).length;
                const hasMeals = dayMeals.length > 0;
                
                return (
                  <button
                    key={index}
                    onClick={() => setSelectedMealDay(index)}
                    className={`flex-shrink-0 px-4 py-3 rounded-2xl transition-all relative ${
                      isSelected 
                        ? 'bg-yellow-400 text-black shadow-lg shadow-yellow-400/30' 
                        : isToday
                          ? 'bg-yellow-50 text-yellow-600 border-2 border-yellow-400'
                          : hasMeals
                            ? 'bg-white text-gray-700 border border-gray-200 shadow-sm'
                            : 'bg-gray-100 text-gray-400 border border-gray-200'
                    }`}
                    data-testid={`button-meal-day-${index}`}
                  >
                    <div className="text-center">
                      <p className={`text-[10px] font-bold ${isSelected ? 'text-black/60' : 'text-gray-400'}`}>
                        {isToday ? 'اليوم' : ''}
                      </p>
                      <p className="font-black text-sm">{day}</p>
                      {hasMeals && (
                        <div className={`mt-1 text-[10px] font-bold ${isSelected ? 'text-black/80' : 'text-gray-500'}`}>
                          {completedCount}/{dayMeals.length}
                        </div>
                      )}
                    </div>
                    {hasMeals && completedCount === dayMeals.length && dayMeals.length > 0 && (
                      <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-0.5">
                        <CheckCircle2 size={12} className="text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* ملخص اليوم المختار */}
            <div className="bg-white rounded-3xl p-4 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-xs">وجبات يوم {DAYS_AR[selectedMealDay]}</p>
                  <p className="text-gray-800 font-black text-2xl">
                    {selectedDayMeals.filter(m => m.is_completed).length} / {selectedDayMeals.length}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-gray-500 text-xs">إجمالي السعرات</p>
                  <p className="text-orange-500 font-black text-2xl">
                    {selectedDayMeals.reduce((sum, m) => sum + (m.calories || 0), 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* قائمة الوجبات */}
            {selectedDayMeals.length === 0 ? (
              <div className={`${cardClass} p-12 rounded-[2.5rem] border text-center`}>
                <Utensils className="h-16 w-16 mx-auto mb-4 text-gray-400 opacity-50" />
                <p className="text-gray-500 font-bold">لا يوجد وجبات</p>
                <p className="text-xs text-gray-400 mt-1">انتظر خطة الكابتن</p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayMeals.map((meal, index) => (
                  <div 
                    key={meal.id} 
                    className={`bg-white rounded-3xl p-5 border ${meal.is_completed ? 'border-green-200 bg-green-50' : 'border-gray-200'} shadow-sm`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${
                          meal.is_completed ? 'bg-green-500 text-white' : 'bg-yellow-400 text-black'
                        }`}>
                          {meal.is_completed ? <CheckCircle2 size={20} /> : index + 1}
                        </div>
                        <div>
                          <p className="font-black text-lg">{meal.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge className="bg-yellow-400 text-black text-[10px]">{MEAL_TYPES_AR[meal.meal_type]}</Badge>
                            <span className="text-xs text-gray-500 font-bold">{meal.calories} سعرة</span>
                          </div>
                        </div>
                      </div>
                      {selectedMealDay === new Date().getDay() && (
                        <button 
                          onClick={() => completeMealMutation.mutate(meal.id)}
                          className={`p-3 rounded-xl transition-all ${
                            meal.is_completed 
                              ? 'bg-green-500 text-white' 
                              : 'bg-gray-100 text-gray-600 hover:bg-yellow-400 hover:text-black'
                          }`}
                          data-testid={`button-complete-meal-${meal.id}`}
                        >
                          <CheckCircle2 size={20} />
                        </button>
                      )}
                    </div>
                    {meal.ingredients && (
                      <p className="text-[11px] font-bold text-gray-500 mt-3 leading-relaxed bg-gray-100 p-3 rounded-xl">
                        {meal.is_swapped && meal.alternative_name ? `البديل: ${meal.alternative_name}` : meal.ingredients}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* الأكلات الإضافية */}
            {extraMeals.length > 0 && (
              <div className={`${cardClass} p-5 rounded-[2.5rem] border`}>
                <h3 className="font-black text-sm mb-3 flex items-center gap-2 text-red-500">
                  <Plus size={16} />
                  أكلات إضافية اليوم
                </h3>
                <div className="space-y-2">
                  {extraMeals.map((meal) => (
                    <div key={meal.id} className="flex justify-between items-center p-3 bg-red-500/10 rounded-xl">
                      <span className="font-bold text-sm flex-1">{meal.name}</span>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-red-500 text-white">{meal.calories} سعرة</Badge>
                        <button
                          onClick={() => {
                            setEditingExtraMeal(meal);
                            setManualMealName(meal.name);
                            setManualMealCalories(String(meal.calories));
                            setIsManualMealOpen(true);
                          }}
                          className="p-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                          data-testid={`button-edit-extra-meal-${meal.id}`}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('هل تريد حذف هذه الأكلة؟')) {
                              deleteExtraMealMutation.mutate(meal.id);
                            }
                          }}
                          className="p-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600"
                          data-testid={`button-delete-extra-meal-${meal.id}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* زر إضافة أكلة يدوياً */}
            <Button
              onClick={() => setIsManualMealOpen(true)}
              className="w-full bg-yellow-400 text-black rounded-[2.5rem] font-black text-lg shadow-xl"
              size="lg"
              data-testid="button-open-manual-meal"
            >
              <Plus size={20} className="mr-2" />
              سجل أكلة خارجية
            </Button>

            {/* AI Calorie Calculator */}
            <div className={`${cardClass} border rounded-[2.5rem] p-5`}>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="text-indigo-500" size={18} />
                <span className="font-black text-sm">مساعد السعرات الذكي (اكتب الاسم مع الوزن)</span>
              </div>
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="اكتب أكلة خارج الجدول..." 
                  value={calorieQuery}
                  onChange={(e) => setCalorieQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && searchCalories()}
                  className="w-full bg-gray-100 rounded-2xl py-3 px-4 pl-12 outline-none text-xs font-bold"
                  data-testid="input-calorie-search"
                />
                <button 
                  onClick={searchCalories}
                  disabled={isSearchingCalories}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-indigo-600 text-white p-2 rounded-xl"
                  data-testid="button-calorie-search"
                >
                  {isSearchingCalories ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
                </button>
              </div>
              {calorieResult && (
                <div className="mt-4 p-4 bg-indigo-500/10 rounded-2xl">
                  <p className="font-black text-lg mb-2">{calorieResult.name}</p>
                  <div className="grid grid-cols-4 gap-2 text-center mb-4">
                    <div>
                      <p className="text-xl font-black text-orange-500">{calorieResult.calories}</p>
                      <p className="text-[10px] text-gray-500">سعرة</p>
                    </div>
                    <div>
                      <p className="text-xl font-black text-red-500">{calorieResult.protein}</p>
                      <p className="text-[10px] text-gray-500">بروتين</p>
                    </div>
                    <div>
                      <p className="text-xl font-black text-yellow-500">{calorieResult.carbs}</p>
                      <p className="text-[10px] text-gray-500">كارب</p>
                    </div>
                    <div>
                      <p className="text-xl font-black text-blue-500">{calorieResult.fats}</p>
                      <p className="text-[10px] text-gray-500">دهون</p>
                    </div>
                  </div>
                  <button
                    onClick={() => addExtraMealMutation.mutate({
                      name: calorieResult.name,
                      calories: calorieResult.calories,
                      protein: calorieResult.protein,
                      carbs: calorieResult.carbs,
                      fats: calorieResult.fats
                    })}
                    disabled={addExtraMealMutation.isPending}
                    className="w-full bg-yellow-500 hover:bg-yellow-600 text-black py-3 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-colors"
                    data-testid="button-add-extra-meal"
                  >
                    <Plus size={16} />
                    {addExtraMealMutation.isPending ? 'جاري الإضافة...' : 'سجل أكلة خارجية'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* قسم المتجر */}
        {activeTab === 'shop' && (
          <div className="space-y-6">
            <div className="px-2">
              <h2 className="text-3xl font-black leading-none">متجر المحاربين</h2>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-1">منتجات ومكملات</p>
            </div>

            {products.length === 0 ? (
              <div className={`${cardClass} p-12 rounded-[2.5rem] border text-center`}>
                <ShoppingBag className="h-16 w-16 mx-auto mb-4 text-gray-400 opacity-50" />
                <p className="text-gray-500 font-bold">لا يوجد منتجات حالياً</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {products.map((product) => (
                  <div key={product.id} className={`${cardClass} rounded-[2rem] border overflow-hidden`}>
                    {product.image_url && (
                      <div className="h-32 bg-gray-100">
                        <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-4">
                      <h3 className="font-black text-sm mb-1">{product.name}</h3>
                      <p className="text-yellow-500 font-black">{product.price?.toLocaleString()} د.ع</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* قسم الإعدادات */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="px-2">
              <h2 className="text-3xl font-black leading-none">الإعدادات</h2>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-1">إدارة حسابك</p>
            </div>

            {/* معلومات الحساب */}
            <div className={`${cardClass} p-6 rounded-[2.5rem] border`}>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 bg-yellow-400 rounded-2xl flex items-center justify-center">
                  <User size={32} className="text-black" />
                </div>
                <div>
                  <h3 className="font-black text-lg">{user?.name}</h3>
                  <p className="text-gray-500 text-sm">متدرب</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-600">البريد الإلكتروني</span>
                  <span className="font-bold">{user?.email || 'غير محدد'}</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-600">الكابتن</span>
                  <span className="font-bold">{coachInfo.name}</span>
                </div>
              </div>
            </div>

            {/* زر تسجيل الخروج */}
            <button
              onClick={logout}
              className="w-full bg-red-500 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-red-600 transition-colors"
              data-testid="button-logout"
            >
              <LogOut size={20} />
              تسجيل الخروج
            </button>

            <button
              onClick={() => setActiveTab('home')}
              className="w-full bg-gray-100 text-gray-700 py-4 rounded-2xl font-bold flex items-center justify-center gap-2"
              data-testid="button-back-home"
            >
              <ArrowRight size={18} />
              العودة للرئيسية
            </button>
          </div>
        )}

        {/* قسم التقدم */}
        {activeTab === 'progress' && (
          <div className="space-y-6">
            <div className="px-2">
              <h2 className="text-3xl font-black leading-none">سجل التقدم</h2>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-1">تتبع تطورك</p>
            </div>

            {/* رفع الصور */}
            <div className={`${cardClass} p-6 rounded-[2.5rem] border`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Camera className="text-purple-500" size={24} />
                  <span className="font-black">صور التقدم</span>
                </div>
                <Badge className={`${(photoCount?.count || 0) >= 2 ? 'bg-red-500' : 'bg-purple-500'} text-white`}>
                  {photoCount?.count || 0}/2 اليوم
                </Badge>
              </div>
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
              />
              
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={(photoCount?.count || 0) >= 2}
                className={`w-full py-6 border-2 border-dashed rounded-2xl font-bold text-sm flex flex-col items-center gap-2 transition-all ${
                  (photoCount?.count || 0) >= 2 
                    ? 'border-gray-300 text-gray-400 cursor-not-allowed' 
                    : 'border-purple-500 text-purple-500 hover:bg-purple-500/10'
                }`}
                data-testid="button-upload-photo"
              >
                <Upload size={24} />
                {(photoCount?.count || 0) >= 2 ? 'وصلت الحد اليومي' : 'ارفع صورة تقدم'}
              </button>
            </div>

            {/* صور التقدم */}
            {progressPhotos.length > 0 && (
              <div className={`${cardClass} p-5 rounded-[2.5rem] border`}>
                <h3 className="font-black text-sm mb-4 flex items-center gap-2">
                  <Image size={18} className="text-purple-500" />
                  صوري ({progressPhotos.length})
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {progressPhotos.slice(0, 6).map((photo) => (
                    <div key={photo.id} className="relative rounded-2xl overflow-hidden">
                      <img 
                        src={photo.photo_url} 
                        alt="Progress" 
                        className="w-full h-32 object-cover"
                      />
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                        <p className="text-white text-[10px] font-bold">
                          {new Date(photo.created_at).toLocaleDateString('ar-IQ')}
                        </p>
                        {photo.weight && (
                          <p className="text-yellow-400 text-xs font-black">{photo.weight} كغم</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* إحصائيات */}
            <div className={`${cardClass} p-6 rounded-[2.5rem] border`}>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-3xl font-black text-yellow-500">{completedWorkouts}</p>
                  <p className="text-xs text-gray-500">تمارين مكتملة اليوم</p>
                </div>
                <div>
                  <p className="text-3xl font-black text-orange-500">{completedMeals}</p>
                  <p className="text-xs text-gray-500">وجبات مكتملة اليوم</p>
                </div>
                <div>
                  <p className="text-3xl font-black text-blue-500">{waterCups}</p>
                  <p className="text-xs text-gray-500">أكواب ماء</p>
                </div>
                <div>
                  <p className="text-3xl font-black text-emerald-500">{steps.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">خطوة</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Dialog إضافة/تعديل أكلة يدوياً */}
      <Dialog open={isManualMealOpen} onOpenChange={(open) => {
        setIsManualMealOpen(open);
        if (!open) {
          setEditingExtraMeal(null);
          setManualMealName('');
          setManualMealCalories('');
        }
      }}>
        <DialogContent className="rounded-[2rem] max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle className="font-black text-xl">
              {editingExtraMeal ? 'تعديل أكلة خارجية' : 'سجل أكلة خارجية'}
            </DialogTitle>
            <DialogDescription>
              {editingExtraMeal ? 'تعديل بيانات الأكلة' : 'أكلة خارج خطة الكابتن'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="font-bold">اسم الأكلة</Label>
              <Input
                type="text"
                placeholder="مثال: بيتزا، برغر، شاورما..."
                value={manualMealName}
                onChange={(e) => setManualMealName(e.target.value)}
                className="rounded-xl"
                data-testid="input-manual-meal-name"
              />
            </div>

            <div className="space-y-2">
              <Label className="font-bold">السعرات الحرارية (تقريباً)</Label>
              <Input
                type="number"
                placeholder="مثال: 500"
                value={manualMealCalories}
                onChange={(e) => setManualMealCalories(e.target.value)}
                className="rounded-xl"
                data-testid="input-manual-meal-calories"
              />
            </div>

            <Button
              onClick={() => {
                if (editingExtraMeal) {
                  if (!manualMealName.trim()) {
                    toast({ title: 'تنبيه', description: 'ادخل اسم الأكلة', variant: 'destructive' });
                    return;
                  }
                  updateExtraMealMutation.mutate({
                    id: editingExtraMeal.id,
                    name: manualMealName.trim(),
                    calories: Number(manualMealCalories) || 0
                  });
                } else {
                  handleAddManualMeal();
                }
              }}
              disabled={addExtraMealMutation.isPending || updateExtraMealMutation.isPending}
              className="w-full bg-yellow-400 text-black rounded-2xl font-black"
              size="lg"
              data-testid="button-confirm-manual-meal"
            >
              {editingExtraMeal ? <Edit3 size={18} className="mr-2" /> : <Plus size={18} className="mr-2" />}
              {addExtraMealMutation.isPending || updateExtraMealMutation.isPending 
                ? 'جاري الحفظ...' 
                : editingExtraMeal ? 'حفظ التعديلات' : 'إضافة للسجل'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog تسجيل الوزن */}
      <Dialog open={isWeightDialogOpen} onOpenChange={setIsWeightDialogOpen}>
        <DialogContent className="rounded-[2rem] max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle className="font-black text-xl">سجل وزنك</DialogTitle>
            <DialogDescription>تتبع وزنك لمتابعة تقدمك</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="font-bold">الوزن (كيلوغرام)</Label>
              <Input
                type="number"
                step="0.1"
                placeholder="مثال: 75.5"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="rounded-xl text-xl font-bold text-center"
                data-testid="input-weight"
              />
            </div>

            <Button
              onClick={() => {
                const weight = parseFloat(weightInput);
                if (!weight || weight < 20 || weight > 300) {
                  toast({ title: 'تنبيه', description: 'ادخل وزن صحيح (20-300 كجم)', variant: 'destructive' });
                  return;
                }
                addWeightMutation.mutate(weight);
              }}
              disabled={addWeightMutation.isPending}
              className="w-full bg-purple-500 hover:bg-purple-600 text-white rounded-2xl font-black"
              size="lg"
              data-testid="button-confirm-weight"
            >
              <Scale size={18} className="mr-2" />
              {addWeightMutation.isPending ? 'جاري الحفظ...' : 'حفظ الوزن'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog رفع الصورة */}
      <Dialog open={isUploadingPhoto} onOpenChange={setIsUploadingPhoto}>
        <DialogContent className="rounded-[2rem] max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle className="font-black text-xl">رفع صورة التقدم</DialogTitle>
            <DialogDescription>اختر صورة لتوثيق تقدمك</DialogDescription>
          </DialogHeader>
          
          {selectedPhoto && (
            <div className="relative rounded-2xl overflow-hidden mb-4">
              <img src={selectedPhoto} alt="Preview" className="w-full h-48 object-cover" />
              <button
                onClick={() => setSelectedPhoto(null)}
                className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <button
            onClick={handleUploadPhoto}
            disabled={uploadPhotoMutation.isPending || !selectedPhoto}
            className="w-full bg-purple-500 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2"
            data-testid="button-confirm-upload"
          >
            <Upload size={18} />
            {uploadPhotoMutation.isPending ? 'جاري الرفع...' : 'رفع الصورة'}
          </button>
        </DialogContent>
      </Dialog>

      {/* شريط التنقل السفلي */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="max-w-md mx-auto h-16 flex items-center justify-around px-4">
          <button 
            onClick={() => setActiveTab('home')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'home' ? 'text-yellow-500' : 'text-gray-400'}`}
            data-testid="tab-home"
          >
            <Home size={22} strokeWidth={activeTab === 'home' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الرئيسية</span>
          </button>
          <button 
            onClick={() => setActiveTab('food')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'food' ? 'text-yellow-500' : 'text-gray-400'}`}
            data-testid="tab-food"
          >
            <Utensils size={22} strokeWidth={activeTab === 'food' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الأكل</span>
          </button>
          <button 
            onClick={() => setIsWorkoutMode(true)} 
            className="bg-yellow-400 w-14 h-14 -mt-6 rounded-2xl shadow-xl text-black flex items-center justify-center transform transition-all active:scale-90"
            data-testid="button-start-workout"
          >
            <Dumbbell size={26} />
          </button>
          <button 
            onClick={() => setActiveTab('shop')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'shop' ? 'text-yellow-500' : 'text-gray-400'}`}
            data-testid="tab-shop"
          >
            <ShoppingBag size={22} strokeWidth={activeTab === 'shop' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">المتجر</span>
          </button>
          <button 
            onClick={() => setActiveTab('progress')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'progress' ? 'text-yellow-500' : 'text-gray-400'}`}
            data-testid="tab-progress"
          >
            <Trophy size={22} strokeWidth={activeTab === 'progress' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">التقدم</span>
          </button>
        </div>
      </nav>

      <style>{`.no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }`}</style>
    </div>
  );
}
