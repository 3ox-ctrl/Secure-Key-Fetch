import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowRight, Phone, Calendar, Dumbbell, Utensils, Camera,
  MessageCircle, Trash2, Plus, CheckCircle2,
  Droplets, Footprints, TrendingUp, RefreshCw, Youtube, AlertTriangle, Scale, Settings, User, Key
} from 'lucide-react';
import { useLocation, useParams } from 'wouter';
import { DAYS_AR, MEAL_TYPES_AR } from '@shared/types';
import type { Trainee, Workout, Meal, DailyLog, ProgressPhoto } from '@shared/types';

export default function TraineeDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, coachTheme } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  // isDark removed - light mode only
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedMealDay, setSelectedMealDay] = useState(new Date().getDay());
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isEditingCalories, setIsEditingCalories] = useState(false);
  const [calorieLimit, setCalorieLimit] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [renewMonths, setRenewMonths] = useState(1);
  const [detailsTab, setDetailsTab] = useState<'info' | 'renew' | 'delete'>('info');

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
      setIsDetailsOpen(false);
      toast({ title: 'تمام!', description: 'تم تجديد الاشتراك' });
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
      setIsEditingCalories(false);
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
  const primaryColor = coachTheme?.primary_color || '#10B981';
  const themeClass = 'bg-gray-50 text-gray-900';
  const cardClass = 'bg-white border-gray-200 shadow-sm';

  const workoutsByDay = DAYS_AR.map((_, index) => 
    workouts.filter(w => w.day_of_week === index)
  );

  const mealsByType = {
    breakfast: meals.filter(m => m.meal_type === 'breakfast'),
    lunch: meals.filter(m => m.meal_type === 'lunch'),
    dinner: meals.filter(m => m.meal_type === 'dinner'),
    snack: meals.filter(m => m.meal_type === 'snack')
  };

  const totalCalories = meals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const totalProtein = meals.reduce((sum, m) => sum + (m.protein || 0), 0);

  const todayLog = trainee?.daily_logs?.[0];

  if (isLoading) {
    return (
      <div className={`min-h-screen ${themeClass} flex items-center justify-center`}>
        <div className="text-center">
          <div className="h-16 w-16 rounded-[2rem] bg-yellow-400 animate-pulse mx-auto mb-4" />
          <p className="text-gray-500 font-bold">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!trainee) {
    return (
      <div className={`min-h-screen ${themeClass} flex items-center justify-center`}>
        <div className="text-center">
          <p className="text-gray-500 font-bold">المتدرب غير موجود</p>
          <button 
            onClick={() => setLocation('/coach')} 
            className="mt-4 bg-yellow-400 text-black px-6 py-3 rounded-2xl font-black"
          >
            رجوع
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans transition-colors duration-500 ${themeClass}`} dir="rtl">
      <div className="max-w-md mx-auto px-5 pt-6 min-h-screen overflow-y-auto pb-32">
        
        {/* Header */}
        <div className="flex justify-between items-center pt-2 px-1 mb-6">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setLocation('/coach')} 
              className={`${cardClass} p-3 rounded-2xl border`}
              data-testid="button-back"
            >
              <ArrowRight size={20} />
            </button>
            <div>
              <h1 className="font-black text-xl">{trainee.name}</h1>
              <p className="text-[10px] text-gray-500 font-bold flex items-center gap-1">
                <Phone size={10} />
                <span dir="ltr">{trainee.phone}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Profile Card */}
        <div className={`${cardClass} p-6 rounded-[2.5rem] border mb-6`}>
          <div className="flex items-center gap-4 mb-4">
            <div 
              className="w-20 h-20 rounded-[2rem] flex items-center justify-center text-white font-black text-3xl border-4 border-yellow-400"
              style={{ backgroundColor: primaryColor }}
            >
              {trainee.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h2 className="font-black text-2xl mb-1">{trainee.name}</h2>
              <div className="flex items-center gap-2">
                <Badge className={`rounded-xl px-3 py-1 ${daysLeft <= 0 ? 'bg-red-500' : daysLeft <= 7 ? 'bg-yellow-400 text-black' : 'bg-emerald-500'} text-white`}>
                  {daysLeft <= 0 ? 'منتهي' : `${daysLeft} يوم متبقي`}
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3 mb-4">
            <button
              onClick={() => sendWhatsApp(`مرحباً ${trainee.name}!`)}
              className="bg-green-500 text-white p-4 rounded-2xl flex flex-col items-center gap-2"
              data-testid="button-whatsapp"
            >
              <MessageCircle size={24} />
              <span className="text-[10px] font-black">واتساب</span>
            </button>
            
            <Dialog open={isDetailsOpen} onOpenChange={(open) => {
              setIsDetailsOpen(open);
              if (open) {
                setEditName(trainee.name);
                setEditPhone(trainee.phone);
                setEditPassword('');
                setDetailsTab('info');
              }
            }}>
              <DialogTrigger asChild>
                <button className="bg-yellow-400 text-black p-4 rounded-2xl flex flex-col items-center gap-2" data-testid="button-details">
                  <Settings size={24} />
                  <span className="text-[10px] font-black">التفاصيل</span>
                </button>
              </DialogTrigger>
              <DialogContent className="rounded-[2rem] bg-white max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="font-black text-xl">تفاصيل المتدرب</DialogTitle>
                  <DialogDescription>تعديل بيانات المتدرب</DialogDescription>
                </DialogHeader>
                
                {/* Tabs */}
                <div className="flex bg-gray-100 p-1 rounded-xl gap-1 mb-4">
                  <button
                    onClick={() => setDetailsTab('info')}
                    className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${detailsTab === 'info' ? 'bg-white shadow-sm' : 'text-gray-500'}`}
                  >
                    البيانات
                  </button>
                  <button
                    onClick={() => setDetailsTab('renew')}
                    className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${detailsTab === 'renew' ? 'bg-white shadow-sm' : 'text-gray-500'}`}
                  >
                    التجديد
                  </button>
                  <button
                    onClick={() => setDetailsTab('delete')}
                    className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${detailsTab === 'delete' ? 'bg-red-100 text-red-600' : 'text-gray-500'}`}
                  >
                    الحذف
                  </button>
                </div>

                {/* Info Tab */}
                {detailsTab === 'info' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="font-bold flex items-center gap-2">
                        <User size={16} />
                        اسم المتدرب
                      </Label>
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="rounded-2xl h-12"
                        data-testid="input-edit-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold flex items-center gap-2">
                        <Phone size={16} />
                        رقم الهاتف
                      </Label>
                      <Input
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="rounded-2xl h-12"
                        dir="ltr"
                        data-testid="input-edit-phone"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold flex items-center gap-2">
                        <Key size={16} />
                        كلمة المرور الجديدة
                      </Label>
                      <Input
                        type="password"
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        placeholder="اتركه فارغاً للإبقاء على القديمة"
                        className="rounded-2xl h-12"
                        data-testid="input-edit-password"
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
                      }}
                      disabled={updateTraineeMutation.isPending}
                      className="w-full bg-yellow-400 text-black py-4 rounded-2xl font-black"
                      data-testid="button-save-info"
                    >
                      {updateTraineeMutation.isPending ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                    </button>
                  </div>
                )}

                {/* Renew Tab */}
                {detailsTab === 'renew' && (
                  <div className="space-y-4">
                    <div className="bg-yellow-50 p-4 rounded-2xl text-center mb-4">
                      <p className="text-sm text-gray-600">الاشتراك الحالي ينتهي في</p>
                      <p className="font-black text-xl">{new Date(trainee.subscription_end).toLocaleDateString('ar-IQ')}</p>
                      <Badge className={`mt-2 ${daysLeft <= 0 ? 'bg-red-500' : daysLeft <= 7 ? 'bg-yellow-400 text-black' : 'bg-emerald-500'} text-white`}>
                        {daysLeft <= 0 ? 'منتهي' : `${daysLeft} يوم متبقي`}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold flex items-center gap-2">
                        <RefreshCw size={16} />
                        عدد أشهر التجديد
                      </Label>
                      <Input
                        type="number"
                        min="1"
                        value={renewMonths}
                        onChange={(e) => setRenewMonths(parseInt(e.target.value) || 1)}
                        className="rounded-2xl h-12"
                        data-testid="input-renew-months"
                      />
                    </div>
                    <button
                      onClick={() => renewMutation.mutate(renewMonths)}
                      disabled={renewMutation.isPending}
                      className="w-full bg-emerald-500 text-white py-4 rounded-2xl font-black"
                      data-testid="button-confirm-renew"
                    >
                      {renewMutation.isPending ? 'جاري التجديد...' : 'تجديد الاشتراك'}
                    </button>
                  </div>
                )}

                {/* Delete Tab */}
                {detailsTab === 'delete' && (
                  <div className="space-y-4">
                    <div className="bg-red-50 p-4 rounded-2xl text-center">
                      <AlertTriangle className="mx-auto text-red-500 mb-2" size={40} />
                      <p className="font-black text-red-600 text-lg">تحذير!</p>
                      <p className="text-sm text-gray-600 mt-2">سيتم حذف جميع بيانات المتدرب بما في ذلك:</p>
                      <ul className="text-xs text-gray-500 mt-2 space-y-1">
                        <li>• التمارين والوجبات</li>
                        <li>• صور التقدم</li>
                        <li>• السجل اليومي</li>
                      </ul>
                    </div>
                    <button
                      onClick={() => deleteMutation.mutate()}
                      disabled={deleteMutation.isPending}
                      className="w-full bg-red-500 text-white py-4 rounded-2xl font-black"
                      data-testid="button-confirm-delete"
                    >
                      {deleteMutation.isPending ? 'جاري الحذف...' : `حذف ${trainee.name} نهائياً`}
                    </button>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-gray-100 p-1.5 rounded-2xl gap-2 mb-6">
          {[
            { id: 'overview', label: 'نظرة عامة' },
            { id: 'workout', label: 'التمارين' },
            { id: 'meals', label: 'الوجبات' },
            { id: 'photos', label: 'الصور' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-3 rounded-xl font-black text-sm transition-all ${activeTab === tab.id ? 'bg-yellow-400 text-black shadow-md' : 'text-gray-500'}`}
              data-testid={`tab-${tab.id}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* نظرة عامة */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {todayLog && (
              <div className={`${cardClass} p-5 rounded-[2.5rem] border`}>
                <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                  <TrendingUp className="text-yellow-400" size={20} />
                  نشاط اليوم
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-500/10 p-4 rounded-2xl text-center">
                    <Droplets className="mx-auto text-blue-500 mb-2" size={24} />
                    <p className="text-2xl font-black">{((todayLog.water_intake || 0) / 1000).toFixed(1)}</p>
                    <p className="text-[10px] text-gray-500 font-bold">لتر ماء</p>
                  </div>
                  <div className="bg-emerald-500/10 p-4 rounded-2xl text-center">
                    <Footprints className="mx-auto text-emerald-500 mb-2" size={24} />
                    <p className="text-2xl font-black">{(todayLog.steps || 0).toLocaleString()}</p>
                    <p className="text-[10px] text-gray-500 font-bold">خطوة</p>
                  </div>
                  <div className="bg-yellow-500/10 p-4 rounded-2xl text-center">
                    <Dumbbell className="mx-auto text-yellow-500 mb-2" size={24} />
                    <p className="text-2xl font-black">{todayLog.workout_completed ? 'مكتمل' : 'غير مكتمل'}</p>
                    <p className="text-[10px] text-gray-500 font-bold">التمرين</p>
                  </div>
                  <div className="bg-orange-500/10 p-4 rounded-2xl text-center">
                    <Utensils className="mx-auto text-orange-500 mb-2" size={24} />
                    <p className="text-2xl font-black">{todayLog.meals_completed || 0}</p>
                    <p className="text-[10px] text-gray-500 font-bold">وجبات</p>
                  </div>
                </div>
              </div>
            )}

            <div className={`${cardClass} p-5 rounded-[2.5rem] border`}>
              <h3 className="font-black text-lg mb-4">ملخص الخطة</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-500">عدد التمارين</span>
                  <span className="font-black">{workouts.length} تمرين</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-500">عدد الوجبات</span>
                  <span className="font-black">{meals.length} وجبة</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-500">السعرات اليومية</span>
                  <span className="font-black text-orange-500">{totalCalories} سعرة</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-500">البروتين اليومي</span>
                  <span className="font-black text-red-500">{totalProtein} غرام</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-500">الحد اليومي للسعرات</span>
                  <div className="flex items-center gap-2">
                    {trainee.daily_calorie_limit ? (
                      <span className="font-black text-emerald-500">{trainee.daily_calorie_limit} سعرة</span>
                    ) : (
                      <span className="text-gray-400">غير محدد</span>
                    )}
                    <Dialog open={isEditingCalories} onOpenChange={(open) => {
                      setIsEditingCalories(open);
                      if (open) setCalorieLimit(trainee.daily_calorie_limit || null);
                    }}>
                      <DialogTrigger asChild>
                        <button className="text-yellow-500 hover:text-yellow-600 text-xs font-bold" data-testid="button-edit-calorie-limit">
                          تعديل
                        </button>
                      </DialogTrigger>
                      <DialogContent className="rounded-[2rem] bg-white">
                        <DialogHeader>
                          <DialogTitle className="font-black text-xl">الحد اليومي للسعرات</DialogTitle>
                          <DialogDescription>حدد الحد الأقصى للسعرات اليومية للمتدرب</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label className="font-bold">الحد الأقصى (سعرة)</Label>
                            <Input
                              type="number"
                              min="0"
                              placeholder="مثال: 2000"
                              value={calorieLimit || ''}
                              onChange={(e) => setCalorieLimit(e.target.value ? parseInt(e.target.value) : null)}
                              className="rounded-2xl h-12"
                              data-testid="input-calorie-limit"
                            />
                            <p className="text-xs text-gray-500">اتركه فارغاً لإزالة الحد</p>
                          </div>
                          <button
                            onClick={() => calorieLimitMutation.mutate(calorieLimit)}
                            disabled={calorieLimitMutation.isPending}
                            className="w-full bg-yellow-400 text-black py-4 rounded-2xl font-black"
                            data-testid="button-save-calorie-limit"
                          >
                            {calorieLimitMutation.isPending ? 'جاري الحفظ...' : 'حفظ'}
                          </button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </div>
            </div>

            {/* سجل الوزن */}
            <div className={`${cardClass} p-5 rounded-[2.5rem] border`}>
              <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                <Scale className="text-purple-500" size={20} />
                سجل الوزن
              </h3>
              {weightLogs.length > 0 ? (
                <div className="space-y-3">
                  {weightLogs.slice(0, 5).map((log, idx) => (
                    <div key={log.id} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${idx === 0 ? 'bg-purple-500 text-white' : 'bg-purple-100 text-purple-600'}`}>
                          <Scale size={18} />
                        </div>
                        <div>
                          <p className="font-black text-lg">{log.weight} <span className="text-xs text-gray-500">كجم</span></p>
                          <p className="text-[10px] text-gray-400">{new Date(log.logged_at).toLocaleDateString('ar-IQ')}</p>
                        </div>
                      </div>
                      {idx === 0 && <Badge className="bg-purple-100 text-purple-700 border-0">الأحدث</Badge>}
                    </div>
                  ))}
                  {weightLogs.length > 1 && (
                    <div className="pt-2 border-t border-gray-100">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500">التغيير</span>
                        {(() => {
                          const change = weightLogs[0].weight - weightLogs[weightLogs.length > 5 ? 4 : weightLogs.length - 1].weight;
                          const isPositive = change > 0;
                          return (
                            <span className={`font-black ${isPositive ? 'text-red-500' : 'text-green-500'}`}>
                              {isPositive ? '+' : ''}{change.toFixed(1)} كجم
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  )}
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

        {/* التمارين */}
        {activeTab === 'workout' && (
          <div className="space-y-4">
            {workouts.length === 0 ? (
              <div className={`${cardClass} p-12 rounded-[2.5rem] border text-center`}>
                <Dumbbell className="h-16 w-16 mx-auto mb-4 text-gray-400 opacity-50" />
                <p className="text-gray-500 font-bold">لا يوجد تمارين</p>
                <button 
                  onClick={() => setLocation(`/coach/workout-builder?trainee=${id}`)}
                  className="mt-4 bg-yellow-400 text-black px-6 py-3 rounded-2xl font-black inline-flex items-center gap-2"
                  data-testid="button-add-workout"
                >
                  <Plus size={18} />
                  إضافة تمارين
                </button>
              </div>
            ) : (
              DAYS_AR.map((day, index) => {
                const dayWorkouts = workoutsByDay[index];
                if (dayWorkouts.length === 0) return null;
                return (
                  <div key={index} className={`${cardClass} p-5 rounded-[2.5rem] border`}>
                    <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                      <Calendar className="text-yellow-400" size={20} />
                      {day}
                    </h3>
                    <div className="space-y-3">
                      {dayWorkouts.map((workout, i) => (
                        <div key={workout.id} className="flex items-center gap-4 p-3 bg-gray-100 rounded-2xl">
                          <span className="bg-yellow-400 text-black w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm">
                            {i + 1}
                          </span>
                          <div className="flex-1">
                            <p className="font-black">{workout.exercise_name}</p>
                            <p className="text-[10px] text-gray-500">{workout.sets} جولات × {workout.reps}</p>
                          </div>
                          {workout.youtube_url && (
                            <button 
                              onClick={() => window.open(workout.youtube_url, '_blank')}
                              className="bg-red-500/10 text-red-500 p-2 rounded-xl"
                            >
                              <Youtube size={16} />
                            </button>
                          )}
                          {workout.is_completed && <CheckCircle2 className="text-green-500" size={20} />}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* الوجبات */}
        {activeTab === 'meals' && (
          <div className="space-y-4">
            {/* أيام الأسبوع */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {DAYS_AR.map((day, index) => {
                const dayMeals = meals.filter(m => m.day_of_week === index);
                const isToday = index === new Date().getDay();
                const isSelected = index === selectedMealDay;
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
                          {dayMeals.length} وجبة
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* ملخص اليوم */}
            {(() => {
              const selectedDayMeals = meals.filter(m => m.day_of_week === selectedMealDay);
              const dayExtraMeals = extraMeals.filter(em => {
                const dateStr = em.logged_at || em.created_at;
                if (!dateStr) return false;
                const date = new Date(dateStr);
                return date.getDay() === selectedMealDay;
              });
              const totalCalories = selectedDayMeals.reduce((sum, m) => sum + (m.calories || 0), 0);
              const extraCalories = dayExtraMeals.reduce((sum, m) => sum + (m.calories || 0), 0);

              return (
                <>
                  <div className="bg-white rounded-3xl p-4 border border-gray-200 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-500 text-xs">وجبات يوم {DAYS_AR[selectedMealDay]}</p>
                        <p className="text-gray-800 font-black text-2xl">{selectedDayMeals.length} وجبة</p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-500 text-xs">السعرات المخططة</p>
                        <p className="text-orange-500 font-black text-2xl">{totalCalories}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-gray-500 text-xs">سعرات إضافية</p>
                        <p className="text-red-500 font-black text-2xl">{extraCalories}</p>
                      </div>
                    </div>
                  </div>

                  {/* وجبات اليوم المختار */}
                  {selectedDayMeals.length === 0 ? (
                    <div className={`${cardClass} p-12 rounded-[2.5rem] border text-center`}>
                      <Utensils className="h-16 w-16 mx-auto mb-4 text-gray-400 opacity-50" />
                      <p className="text-gray-500 font-bold">لا يوجد وجبات ليوم {DAYS_AR[selectedMealDay]}</p>
                      <button 
                        onClick={() => setLocation(`/coach/meal-builder?trainee=${id}`)}
                        className="mt-4 bg-yellow-400 text-black px-6 py-3 rounded-2xl font-black inline-flex items-center gap-2"
                        data-testid="button-add-meals"
                      >
                        <Plus size={18} />
                        إضافة وجبات
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedDayMeals.map((meal, index) => (
                        <div key={meal.id} className={`${cardClass} p-5 rounded-3xl border ${meal.is_completed ? 'border-green-200 bg-green-50' : ''}`}>
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${
                              meal.is_completed ? 'bg-green-500 text-white' : 'bg-yellow-400 text-black'
                            }`}>
                              {meal.is_completed ? <CheckCircle2 size={20} /> : index + 1}
                            </div>
                            <div className="flex-1">
                              <div className="flex justify-between items-start mb-1">
                                <p className="font-black text-lg">{meal.name}</p>
                                <Badge className="bg-orange-500 text-white rounded-xl">{meal.calories} سعرة</Badge>
                              </div>
                              <Badge className="bg-yellow-400 text-black text-[10px]">
                                {MEAL_TYPES_AR[meal.meal_type as keyof typeof MEAL_TYPES_AR]}
                              </Badge>
                              {meal.ingredients && (
                                <p className="text-[11px] text-gray-500 mt-2">{meal.ingredients}</p>
                              )}
                              <div className="flex gap-4 mt-2 text-[10px]">
                                <span className="text-red-500 font-bold">بروتين: {meal.protein}غ</span>
                                <span className="text-yellow-500 font-bold">كارب: {meal.carbs}غ</span>
                                <span className="text-blue-500 font-bold">دهون: {meal.fats}غ</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* الأكلات الخارجية لليوم */}
                  <div className={`${cardClass} p-5 rounded-[2.5rem] border border-orange-500/30`}>
                    <h3 className="font-black text-lg mb-4 flex items-center gap-2 text-orange-500">
                      <AlertTriangle size={20} />
                      أكلات خارجية ليوم {DAYS_AR[selectedMealDay]} ({dayExtraMeals.length})
                    </h3>
                    <p className="text-[11px] text-gray-500 mb-4">أكلات سجلها المتدرب خارج الخطة</p>
                    {dayExtraMeals.length === 0 ? (
                      <p className="text-gray-400 text-center py-4">لا يوجد أكلات خارجية لهذا اليوم</p>
                    ) : (
                      <div className="space-y-2">
                        {dayExtraMeals.map((meal) => {
                          const dateStr = meal.logged_at || meal.created_at;
                          const date = dateStr ? new Date(dateStr) : null;
                          const formattedDate = date && !isNaN(date.getTime()) 
                            ? date.toLocaleDateString('ar-IQ') 
                            : 'غير محدد';
                          return (
                            <div key={meal.id} className="flex justify-between items-center p-3 bg-orange-500/10 rounded-xl">
                              <div>
                                <p className="font-bold text-sm">{meal.name}</p>
                                <p className="text-[10px] text-gray-500">{formattedDate}</p>
                              </div>
                              <Badge className="bg-orange-500 text-white">{meal.calories} سعرة</Badge>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* صور التقدم */}
        {activeTab === 'photos' && (
          <div className="space-y-4">
            {progressPhotos.length === 0 ? (
              <div className={`${cardClass} p-12 rounded-[2.5rem] border text-center`}>
                <Camera className="h-16 w-16 mx-auto mb-4 text-gray-400 opacity-50" />
                <p className="text-gray-500 font-bold">لا يوجد صور تقدم</p>
                <p className="text-xs text-gray-400 mt-1">المتدرب لم يرفع صور بعد</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {progressPhotos.map((photo) => (
                  <div key={photo.id} className={`${cardClass} rounded-[2rem] border overflow-hidden`}>
                    <img 
                      src={photo.photo_url} 
                      alt="Progress" 
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-3">
                      <p className="text-[10px] text-gray-500 font-bold">
                        {new Date(photo.created_at).toLocaleDateString('ar-IQ')}
                      </p>
                      {photo.weight && (
                        <p className="font-black">{photo.weight} كغم</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Fixed Bottom Actions */}
      <div className="fixed bottom-6 left-6 right-6 max-w-md mx-auto">
        <div className={`${cardClass} border rounded-[2rem] p-3 flex gap-3 shadow-2xl backdrop-blur-2xl`}>
          <button
            onClick={() => setLocation(`/coach/workout-builder?trainee=${id}`)}
            className="flex-1 bg-yellow-400 text-black py-4 rounded-2xl font-black flex items-center justify-center gap-2"
            data-testid="button-edit-workouts"
          >
            <Dumbbell size={18} />
            تعديل التمارين
          </button>
          <button
            onClick={() => setLocation(`/coach/meal-builder?trainee=${id}`)}
            className="flex-1 bg-orange-500 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2"
            data-testid="button-edit-meals"
          >
            <Utensils size={18} />
            تعديل الوجبات
          </button>
        </div>
      </div>
    </div>
  );
}
