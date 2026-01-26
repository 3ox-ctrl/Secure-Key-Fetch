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
  Dumbbell, Users, UserPlus, Activity, Phone,
  ClipboardList, Utensils, Settings, MessageCircle,
  Copy, Search, Trophy, Home, ChevronLeft,
  Calendar, TrendingUp, Zap, Medal, CheckCircle2, Star
} from 'lucide-react';
import type { TraineeStatus } from '@shared/types';
import { useLocation } from 'wouter';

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

export default function CoachDashboard() {
  const { user, coachTheme } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('home');
  const [isAddingTrainee, setIsAddingTrainee] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newTrainee, setNewTrainee] = useState({
    name: '',
    phone: '',
    password: '',
    subscription_months: 1
  });

  const { data: trainees = [], isLoading: traineesLoading } = useQuery<TraineeStatus[]>({
    queryKey: ['/api/coach/trainees']
  });

  const { data: stats } = useQuery<{
    total_trainees: number;
    active_trainees: number;
    expiring_soon: number;
  }>({
    queryKey: ['/api/coach/stats']
  });

  const addTraineeMutation = useMutation({
    mutationFn: async (data: typeof newTrainee) => {
      return apiRequest('POST', '/api/coach/trainees', data);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/trainees'] });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/stats'] });
      setIsAddingTrainee(false);
      
      const password = data.password || newTrainee.password;
      const whatsappMessage = encodeURIComponent(
        `مرحباً ${newTrainee.name}!\n` +
        `تم إنشاء حسابك في IraqFit\n` +
        `رقم الهاتف: ${newTrainee.phone}\n` +
        `كلمة المرور: ${password}\n` +
        `رابط الدخول: ${window.location.origin}`
      );
      
      window.open(`https://wa.me/${newTrainee.phone.replace(/^0/, '964')}?text=${whatsappMessage}`, '_blank');
      
      setNewTrainee({ name: '', phone: '', password: '', subscription_months: 1 });
      toast({
        title: 'تمام!',
        description: 'تم إضافة المتدرب وفتح الواتساب'
      });
    },
    onError: () => {
      toast({
        title: 'خطأ',
        description: 'فشل في إضافة المتدرب',
        variant: 'destructive'
      });
    }
  });

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let password = '';
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewTrainee({ ...newTrainee, password });
  };

  const handleAddTrainee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrainee.name || !newTrainee.phone) {
      toast({
        title: 'خطأ',
        description: 'ادخل الاسم ورقم الهاتف',
        variant: 'destructive'
      });
      return;
    }
    if (!newTrainee.password) {
      generatePassword();
    }
    addTraineeMutation.mutate(newTrainee);
  };

  const filteredTrainees = trainees.filter(t =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.phone.includes(searchQuery)
  );

  const sendPaymentReminder = (trainee: TraineeStatus) => {
    const message = encodeURIComponent(
      `مرحباً ${trainee.name}!\n` +
      `اشتراكك في IraqFit راح ينتهي بعد ${trainee.subscription_days_left} يوم.\n` +
      `لا تنسى تجدد الاشتراك عشان تستمر بالتدريب`
    );
    window.open(`https://wa.me/${trainee.phone.replace(/^0/, '964')}?text=${message}`, '_blank');
  };

  const statusColors = {
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    red: 'bg-red-500'
  };

  const cardClass = 'bg-white border-gray-200 shadow-sm';
  const primaryColor = coachTheme?.primary_color || '#10B981';

  const coachInfo = {
    name: coachTheme?.brand_name || 'IraqFit Coach',
    image: coachTheme?.logo_url || ''
  };

  const totalTrainees = stats?.total_trainees || trainees.length || 0;
  const activeTrainees = stats?.active_trainees || trainees.filter(t => t.subscription_days_left > 0).length || 0;
  const expiringSoon = stats?.expiring_soon || trainees.filter(t => t.subscription_days_left > 0 && t.subscription_days_left <= 7).length || 0;

  return (
    <div className="min-h-screen font-sans bg-gray-50 text-gray-900" dir="rtl">
      <div className="max-w-md mx-auto px-5 pt-6 pb-24 min-h-screen overflow-y-auto">
        
        {activeTab === 'home' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center pt-2 px-1">
              <div className="flex items-center gap-3">
                <div className="relative">
                  {coachInfo.image ? (
                    <img src={coachInfo.image} className="w-14 h-14 rounded-2xl bg-zinc-800 border-2 border-yellow-400 shadow-xl" alt="Coach" />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white border-2 border-yellow-400" style={{ backgroundColor: primaryColor }}>
                      <Trophy className="h-6 w-6" />
                    </div>
                  )}
                  <div className="absolute -top-1 -left-1 bg-yellow-400 text-black p-1 rounded-lg">
                    <Star size={10} />
                  </div>
                </div>
                <div>
                  <h2 className="font-black text-sm leading-tight">{coachInfo.name}</h2>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">كابتن {user?.name}</p>
                </div>
              </div>
              <button onClick={() => setLocation('/coach/settings')} className={`${cardClass} p-3 rounded-2xl border`} data-testid="button-settings">
                <Settings size={20} className="text-gray-400" />
              </button>
            </div>

            <div className="px-1">
              <h1 className="text-gray-400 text-lg leading-none">مرحباً كابتن</h1>
              <p className="text-2xl font-black mt-1 uppercase tracking-tighter">لوحة التحكم</p>
            </div>

            <div className="space-y-4">
              <ProgressBar 
                label="المتدربين الكلي" 
                current={totalTrainees} 
                target={50} 
                unit="متدرب" 
                progress={(totalTrainees / 50) * 100} 
                colorClass="bg-yellow-400" 
              />
              <ProgressBar 
                label="المتدربين النشطين" 
                current={activeTrainees} 
                target={totalTrainees || 1} 
                unit="نشط" 
                progress={(activeTrainees / (totalTrainees || 1)) * 100} 
                colorClass="bg-emerald-500" 
              />
              <ProgressBar 
                label="ينتهي اشتراكهم" 
                current={expiringSoon} 
                target={totalTrainees || 1} 
                unit="متدرب" 
                progress={(expiringSoon / (totalTrainees || 1)) * 100} 
                colorClass="bg-orange-500" 
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className={`${cardClass} p-4 rounded-[2rem] border text-center`}>
                <div className="bg-yellow-400 text-black w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Users size={20} />
                </div>
                <p className="text-2xl font-black">{totalTrainees}</p>
                <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">الكلي</p>
              </div>
              <div className={`${cardClass} p-4 rounded-[2rem] border text-center`}>
                <div className="bg-emerald-500 text-white w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <CheckCircle2 size={20} />
                </div>
                <p className="text-2xl font-black text-emerald-500">{activeTrainees}</p>
                <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">نشط</p>
              </div>
              <div className={`${cardClass} p-4 rounded-[2rem] border text-center`}>
                <div className="bg-orange-500 text-white w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Calendar size={20} />
                </div>
                <p className="text-2xl font-black text-orange-500">{expiringSoon}</p>
                <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">ينتهي</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setLocation('/coach/workout-builder')}
                className={`${cardClass} p-6 rounded-[2.5rem] border flex flex-col items-center gap-3 active:scale-95 transition-all`}
                data-testid="button-workout-builder"
              >
                <div className="bg-yellow-400 text-black p-4 rounded-[1.5rem] shadow-xl">
                  <ClipboardList size={28} />
                </div>
                <span className="font-black text-sm">صانع الخطط</span>
              </button>
              <button 
                onClick={() => setLocation('/coach/meal-builder')}
                className={`${cardClass} p-6 rounded-[2.5rem] border flex flex-col items-center gap-3 active:scale-95 transition-all`}
                data-testid="button-meal-builder"
              >
                <div className="bg-orange-500 text-white p-4 rounded-[1.5rem] shadow-xl">
                  <Utensils size={28} />
                </div>
                <span className="font-black text-sm">صانع الوجبات</span>
              </button>
              <button 
                onClick={() => setLocation('/coach/templates')}
                className={`${cardClass} p-6 rounded-[2.5rem] border flex flex-col items-center gap-3 active:scale-95 transition-all`}
                data-testid="button-templates"
              >
                <div className="bg-indigo-500 text-white p-4 rounded-[1.5rem] shadow-xl">
                  <Copy size={28} />
                </div>
                <span className="font-black text-sm">قوالب التمارين</span>
              </button>
              <button 
                onClick={() => setLocation('/coach/meal-templates')}
                className={`${cardClass} p-6 rounded-[2.5rem] border flex flex-col items-center gap-3 active:scale-95 transition-all`}
                data-testid="button-meal-templates"
              >
                <div className="bg-emerald-500 text-white p-4 rounded-[1.5rem] shadow-xl">
                  <Utensils size={28} />
                </div>
                <span className="font-black text-sm">أكلات عراقية</span>
              </button>
            </div>

            <button 
              onClick={() => setIsAddingTrainee(true)}
              className="w-full bg-yellow-400 text-black py-4 rounded-[2rem] font-black text-base shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
              data-testid="button-add-trainee-main"
            >
              <UserPlus size={22} />
              إضافة متدرب جديد
            </button>
          </div>
        )}

        {activeTab === 'radar' && (
          <div className="space-y-6">
            <div className="px-2">
              <h2 className="text-3xl font-black leading-none">شاشة الرادار</h2>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-1">حالة المتدربين اليوم</p>
            </div>

            <div className={`${cardClass} p-4 rounded-[2rem] border`}>
              <div className="flex items-center justify-around text-[10px] font-bold">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
                  <span>ملتزم</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]" />
                  <span>متأخر</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" />
                  <span>غائب</span>
                </div>
              </div>
            </div>

            {traineesLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className={`${cardClass} h-24 rounded-[2rem] border animate-pulse`} />
                ))}
              </div>
            ) : filteredTrainees.length === 0 ? (
              <div className={`${cardClass} p-12 rounded-[2.5rem] border text-center`}>
                <Activity className="h-16 w-16 mx-auto mb-4 text-gray-400 opacity-50" />
                <p className="text-gray-500 font-bold">لا يوجد متدربين</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTrainees.map((trainee) => (
                  <div
                    key={trainee.id}
                    onClick={() => setLocation(`/coach/trainee/${trainee.id}`)}
                    className={`${cardClass} p-5 rounded-[2rem] border flex items-center justify-between cursor-pointer active:scale-[0.98] transition-all`}
                    data-testid={`radar-trainee-${trainee.id}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <div 
                          className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-xl border-2"
                          style={{ backgroundColor: primaryColor }}
                        >
                          {trainee.name.charAt(0)}
                        </div>
                        <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white ${statusColors[trainee.status]} shadow-lg`} />
                      </div>
                      <div>
                        <h4 className="font-black text-sm">{trainee.name}</h4>
                        <p className="text-[10px] text-gray-500 font-bold" dir="ltr">{trainee.phone}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {trainee.subscription_days_left <= 7 && trainee.subscription_days_left > 0 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            sendPaymentReminder(trainee);
                          }}
                          className="bg-yellow-400/20 text-yellow-500 p-2.5 rounded-xl"
                          data-testid={`button-remind-${trainee.id}`}
                        >
                          <MessageCircle size={16} />
                        </button>
                      )}
                      <Badge className={`rounded-xl px-3 py-1 ${trainee.subscription_days_left <= 0 ? 'bg-red-500 text-white' : trainee.subscription_days_left <= 7 ? 'bg-yellow-400 text-black' : 'bg-emerald-500 text-white'}`}>
                        {trainee.subscription_days_left <= 0 ? 'منتهي' : `${trainee.subscription_days_left} يوم`}
                      </Badge>
                      <ChevronLeft size={18} className="text-gray-500" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'trainees' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="px-2">
                <h2 className="text-3xl font-black leading-none">المتدربين</h2>
                <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-1">إدارة المتدربين</p>
              </div>
            </div>

            <div className="relative">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder="ابحث عن متدرب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${cardClass} pr-12 rounded-[2rem] border h-14 text-sm`}
                data-testid="input-search-trainee"
              />
            </div>

            {traineesLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className={`${cardClass} h-24 rounded-[2rem] border animate-pulse`} />
                ))}
              </div>
            ) : filteredTrainees.length === 0 ? (
              <div className={`${cardClass} p-12 rounded-[2.5rem] border text-center`}>
                <Users className="h-16 w-16 mx-auto mb-4 text-gray-400 opacity-50" />
                <p className="text-gray-500 font-bold">لا يوجد متدربين</p>
                <p className="text-xs text-gray-400 mt-1">اضغط + لإضافة متدرب جديد</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTrainees.map((trainee) => (
                  <div
                    key={trainee.id}
                    onClick={() => setLocation(`/coach/trainee/${trainee.id}`)}
                    className={`${cardClass} p-5 rounded-[2rem] border flex items-center justify-between cursor-pointer active:scale-[0.98] transition-all`}
                    data-testid={`trainee-card-${trainee.id}`}
                  >
                    <div className="flex items-center gap-4">
                      <div 
                        className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-xl"
                        style={{ backgroundColor: primaryColor }}
                      >
                        {trainee.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-black">{trainee.name}</h4>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <Phone size={12} />
                          <span dir="ltr">{trainee.phone}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${statusColors[trainee.status]} shadow-lg`} />
                      <Badge className={`rounded-xl px-3 py-1 ${trainee.subscription_days_left <= 0 ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-700'}`}>
                        {trainee.subscription_days_left <= 0 ? 'منتهي' : `${trainee.subscription_days_left} يوم`}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-6">
            <div className="px-2">
              <h2 className="text-3xl font-black leading-none">الإحصائيات</h2>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-1">تحليل الأداء</p>
            </div>

            <div className={`${cardClass} p-6 rounded-[2.5rem] border`}>
              <div className="flex items-center gap-3 mb-4">
                <TrendingUp className="text-yellow-400" size={24} />
                <span className="font-black">نظرة عامة</span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="p-4 bg-gray-100 rounded-2xl">
                  <p className="text-3xl font-black text-yellow-500">{totalTrainees}</p>
                  <p className="text-xs text-gray-500 mt-1">إجمالي المتدربين</p>
                </div>
                <div className="p-4 bg-gray-100 rounded-2xl">
                  <p className="text-3xl font-black text-emerald-500">{activeTrainees}</p>
                  <p className="text-xs text-gray-500 mt-1">متدربين نشطين</p>
                </div>
                <div className="p-4 bg-gray-100 rounded-2xl">
                  <p className="text-3xl font-black text-orange-500">{expiringSoon}</p>
                  <p className="text-xs text-gray-500 mt-1">ينتهي قريباً</p>
                </div>
                <div className="p-4 bg-gray-100 rounded-2xl">
                  <p className="text-3xl font-black text-red-500">{trainees.filter(t => t.subscription_days_left <= 0).length}</p>
                  <p className="text-xs text-gray-500 mt-1">اشتراك منتهي</p>
                </div>
              </div>
            </div>

            <div className={`${cardClass} p-6 rounded-[2.5rem] border`}>
              <div className="flex items-center gap-3 mb-4">
                <Zap className="text-indigo-500" size={24} />
                <span className="font-black">أفضل المتدربين</span>
              </div>
              {trainees.filter(t => t.status === 'green').slice(0, 3).map((trainee, index) => (
                <div key={trainee.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm ${index === 0 ? 'bg-yellow-400 text-black' : 'bg-gray-200'}`}>
                      {index + 1}
                    </span>
                    <span className="font-bold">{trainee.name}</span>
                  </div>
                  <Medal className={index === 0 ? 'text-yellow-400' : 'text-gray-400'} size={20} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <Dialog open={isAddingTrainee} onOpenChange={setIsAddingTrainee}>
        <DialogContent className="rounded-[2rem] bg-white">
          <DialogHeader>
            <DialogTitle className="font-black text-xl">إضافة متدرب جديد</DialogTitle>
            <DialogDescription>ادخل معلومات المتدرب وسيتم إرسالها عبر الواتساب</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddTrainee} className="space-y-4">
            <div className="space-y-2">
              <Label className="font-bold">الاسم</Label>
              <Input
                placeholder="اسم المتدرب"
                value={newTrainee.name}
                onChange={(e) => setNewTrainee({ ...newTrainee, name: e.target.value })}
                className="rounded-2xl h-12"
                data-testid="input-trainee-name"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-bold">رقم الهاتف</Label>
              <Input
                type="tel"
                placeholder="07xxxxxxxxx"
                value={newTrainee.phone}
                onChange={(e) => setNewTrainee({ ...newTrainee, phone: e.target.value })}
                dir="ltr"
                className="rounded-2xl h-12"
                data-testid="input-trainee-phone"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-bold">كلمة المرور</Label>
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="كلمة المرور"
                  value={newTrainee.password}
                  onChange={(e) => setNewTrainee({ ...newTrainee, password: e.target.value })}
                  className="rounded-2xl h-12"
                  data-testid="input-trainee-password"
                />
                <button 
                  type="button" 
                  onClick={generatePassword} 
                  className="px-4 rounded-2xl bg-gray-100 font-bold text-sm"
                  data-testid="button-generate-password"
                >
                  توليد
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="font-bold">مدة الاشتراك (بالأشهر)</Label>
              <Input
                type="number"
                min="1"
                value={newTrainee.subscription_months}
                onChange={(e) => setNewTrainee({ ...newTrainee, subscription_months: parseInt(e.target.value) || 1 })}
                className="rounded-2xl h-12"
                data-testid="input-trainee-months"
              />
            </div>
            <button 
              type="submit" 
              disabled={addTraineeMutation.isPending}
              className="w-full bg-yellow-400 text-black py-4 rounded-[2rem] font-black text-lg shadow-xl active:scale-95 transition-all"
              data-testid="button-submit-trainee"
            >
              {addTraineeMutation.isPending ? 'جاري الإضافة...' : 'إضافة وإرسال للواتساب'}
            </button>
          </form>
        </DialogContent>
      </Dialog>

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
            onClick={() => setActiveTab('radar')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'radar' ? 'text-yellow-500' : 'text-gray-400'}`}
            data-testid="tab-radar"
          >
            <Activity size={22} strokeWidth={activeTab === 'radar' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الرادار</span>
          </button>
          <button 
            onClick={() => setActiveTab('trainees')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'trainees' ? 'text-yellow-500' : 'text-gray-400'}`}
            data-testid="tab-trainees"
          >
            <Users size={22} strokeWidth={activeTab === 'trainees' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">المتدربين</span>
          </button>
          <button 
            onClick={() => setActiveTab('stats')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'stats' ? 'text-yellow-500' : 'text-gray-400'}`}
            data-testid="tab-stats"
          >
            <TrendingUp size={22} strokeWidth={activeTab === 'stats' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الإحصائيات</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
