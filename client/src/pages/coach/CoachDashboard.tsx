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
  Copy, Search, Trophy, Home, ChevronLeft, ChevronRight,
  Calendar, TrendingUp, Zap, Medal, CheckCircle2, Star,
  BarChart3, Target, RefreshCw, AlertTriangle, XCircle, Eye
} from 'lucide-react';
import type { TraineeStatus } from '@shared/types';
import { useLocation } from 'wouter';

export default function CoachDashboard() {
  const { user, coachTheme } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('home');
  const [isAddingTrainee, setIsAddingTrainee] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'active' | 'expiring' | 'expired'>('all');
  const [newTrainee, setNewTrainee] = useState({
    name: '',
    phone: '',
    password: '',
    subscription_months: 1
  });

  const { data: trainees = [], isLoading: traineesLoading, refetch: refetchTrainees } = useQuery<TraineeStatus[]>({
    queryKey: ['/api/coach/trainees']
  });

  const { data: stats, refetch: refetchStats } = useQuery<{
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
        title: 'تم بنجاح!',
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

  const getFilteredTrainees = () => {
    let filtered = trainees.filter(t =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.phone.includes(searchQuery)
    );
    
    switch (selectedFilter) {
      case 'active':
        return filtered.filter(t => t.subscription_days_left > 7);
      case 'expiring':
        return filtered.filter(t => t.subscription_days_left > 0 && t.subscription_days_left <= 7);
      case 'expired':
        return filtered.filter(t => t.subscription_days_left <= 0);
      default:
        return filtered;
    }
  };

  const filteredTrainees = getFilteredTrainees();

  const sendPaymentReminder = (trainee: TraineeStatus) => {
    const message = encodeURIComponent(
      `مرحباً ${trainee.name}!\n` +
      `اشتراكك في IraqFit راح ينتهي بعد ${trainee.subscription_days_left} يوم.\n` +
      `لا تنسى تجدد الاشتراك عشان تستمر بالتدريب`
    );
    window.open(`https://wa.me/${trainee.phone.replace(/^0/, '964')}?text=${message}`, '_blank');
  };

  const primaryColor = coachTheme?.primary_color || '#EAB308';
  const coachName = coachTheme?.brand_name || user?.name || 'Coach';
  const coachImage = coachTheme?.logo_url || '';

  const totalTrainees = stats?.total_trainees || trainees.length || 0;
  const activeTrainees = stats?.active_trainees || trainees.filter(t => t.subscription_days_left > 0).length || 0;
  const expiringSoon = stats?.expiring_soon || trainees.filter(t => t.subscription_days_left > 0 && t.subscription_days_left <= 7).length || 0;
  const expiredTrainees = trainees.filter(t => t.subscription_days_left <= 0).length;

  const handleRefresh = () => {
    refetchTrainees();
    refetchStats();
    toast({ title: 'تم التحديث', description: 'تم تحديث البيانات بنجاح' });
  };

  return (
    <div className="min-h-screen font-sans bg-gray-50 text-gray-900" dir="rtl">
      {/* Header */}
      <header className="bg-gradient-to-l from-slate-800 via-slate-900 to-slate-900 text-white">
        <div className="max-w-lg mx-auto px-4 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                {coachImage ? (
                  <img src={coachImage} className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-500/50" alt="Coach" />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-amber-500 flex items-center justify-center border-2 border-amber-400">
                    <Trophy className="h-7 w-7 text-slate-900" />
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 bg-amber-500 text-slate-900 p-1 rounded-lg">
                  <Star size={10} fill="currentColor" />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-white/60">مرحباً كابتن</p>
                <h1 className="text-xl font-black">{coachName}</h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRefresh}
                className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center active:scale-95 transition-all"
              >
                <RefreshCw size={18} />
              </button>
              <button
                onClick={() => setLocation('/coach/settings')}
                className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center active:scale-95 transition-all"
              >
                <Settings size={18} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-lg mx-auto px-4 py-6 pb-24">
        
        {/* Home Tab */}
        {activeTab === 'home' && (
          <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-5 rounded-3xl text-white shadow-lg border border-slate-700">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center">
                    <Users size={20} className="text-slate-900" />
                  </div>
                  <TrendingUp size={16} className="text-amber-500" />
                </div>
                <p className="text-3xl font-black">{totalTrainees}</p>
                <p className="text-xs font-bold text-white/60">إجمالي المتدربين</p>
              </div>
              
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 p-5 rounded-3xl text-white shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    <CheckCircle2 size={20} />
                  </div>
                  <Activity size={16} className="text-white/40" />
                </div>
                <p className="text-3xl font-black">{activeTrainees}</p>
                <p className="text-xs font-bold text-white/70">متدربين نشطين</p>
              </div>
              
              <div className="bg-gradient-to-br from-amber-500 to-amber-600 p-5 rounded-3xl text-slate-900 shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-slate-900/20 rounded-xl flex items-center justify-center">
                    <AlertTriangle size={20} />
                  </div>
                  <Calendar size={16} className="text-slate-900/40" />
                </div>
                <p className="text-3xl font-black">{expiringSoon}</p>
                <p className="text-xs font-bold text-slate-900/70">ينتهي قريباً</p>
              </div>
              
              <div className="bg-gradient-to-br from-red-500 to-red-700 p-5 rounded-3xl text-white shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    <XCircle size={20} />
                  </div>
                  <Target size={16} className="text-white/40" />
                </div>
                <p className="text-3xl font-black">{expiredTrainees}</p>
                <p className="text-xs font-bold text-white/70">اشتراك منتهي</p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
              <h2 className="font-black text-lg mb-4">الأدوات</h2>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setLocation('/coach/workout-builder')}
                  className="bg-gradient-to-br from-slate-800 to-slate-900 text-white p-4 rounded-2xl flex flex-col items-center gap-2 active:scale-95 transition-all shadow-lg border border-slate-700"
                >
                  <ClipboardList size={24} className="text-amber-500" />
                  <span className="text-sm font-black">صانع الخطط</span>
                </button>
                <button 
                  onClick={() => setLocation('/coach/meal-builder')}
                  className="bg-gradient-to-br from-slate-800 to-slate-900 text-white p-4 rounded-2xl flex flex-col items-center gap-2 active:scale-95 transition-all shadow-lg border border-slate-700"
                >
                  <Utensils size={24} className="text-amber-500" />
                  <span className="text-sm font-black">صانع الوجبات</span>
                </button>
                <button 
                  onClick={() => setLocation('/coach/templates')}
                  className="bg-gradient-to-br from-slate-800 to-slate-900 text-white p-4 rounded-2xl flex flex-col items-center gap-2 active:scale-95 transition-all shadow-lg border border-slate-700"
                >
                  <Copy size={24} className="text-amber-500" />
                  <span className="text-sm font-black">قوالب التمارين</span>
                </button>
                <button 
                  onClick={() => setLocation('/coach/meal-templates')}
                  className="bg-gradient-to-br from-slate-800 to-slate-900 text-white p-4 rounded-2xl flex flex-col items-center gap-2 active:scale-95 transition-all shadow-lg border border-slate-700"
                >
                  <Utensils size={24} className="text-amber-500" />
                  <span className="text-sm font-black">أكلات عراقية</span>
                </button>
              </div>
            </div>

            {/* Recent Trainees */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-black text-lg">آخر المتدربين</h2>
                <button 
                  onClick={() => setActiveTab('trainees')}
                  className="text-amber-600 font-bold text-sm flex items-center gap-1"
                >
                  عرض الكل
                  <ChevronLeft size={16} />
                </button>
              </div>
              
              {trainees.slice(0, 3).map((trainee) => (
                <div 
                  key={trainee.id}
                  onClick={() => setLocation(`/coach/trainee/${trainee.id}`)}
                  className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0 cursor-pointer active:bg-gray-50 transition-all rounded-xl px-2 -mx-2"
                >
                  <div className="flex items-center gap-3">
                    <div 
                      className={`w-11 h-11 rounded-xl flex items-center justify-center text-white font-black text-lg ${
                        trainee.subscription_days_left <= 0 ? 'bg-gradient-to-br from-red-400 to-red-600' :
                        trainee.subscription_days_left <= 7 ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-black' :
                        'bg-gradient-to-br from-emerald-400 to-emerald-600'
                      }`}
                    >
                      {trainee.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-black text-sm">{trainee.name}</p>
                      <p className="text-xs text-gray-500" dir="ltr">{trainee.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={`rounded-lg px-2 py-1 text-xs ${
                      trainee.subscription_days_left <= 0 ? 'bg-red-100 text-red-600' : 
                      trainee.subscription_days_left <= 7 ? 'bg-yellow-100 text-yellow-700' : 
                      'bg-emerald-100 text-emerald-600'
                    }`}>
                      {trainee.subscription_days_left <= 0 ? 'منتهي' : `${trainee.subscription_days_left} يوم`}
                    </Badge>
                    <ChevronLeft size={16} className="text-gray-400" />
                  </div>
                </div>
              ))}
              
              {trainees.length === 0 && (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-400 font-bold">لا يوجد متدربين بعد</p>
                </div>
              )}
            </div>

            {/* Add Trainee Button */}
            <button 
              onClick={() => setIsAddingTrainee(true)}
              className="w-full bg-gradient-to-r from-slate-800 to-slate-900 text-white py-4 rounded-2xl font-black text-lg shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all border border-slate-700"
            >
              <UserPlus size={22} className="text-amber-500" />
              إضافة متدرب جديد
            </button>
          </div>
        )}

        {/* Trainees Tab */}
        {activeTab === 'trainees' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black">المتدربين</h2>
                <p className="text-gray-500 text-sm">إدارة متدربينك ({totalTrainees})</p>
              </div>
              <button
                onClick={() => setIsAddingTrainee(true)}
                className="bg-slate-800 text-amber-500 p-3 rounded-xl shadow-lg active:scale-95 transition-all border border-slate-700"
              >
                <UserPlus size={20} />
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder="ابحث عن متدرب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-white pr-12 rounded-2xl border border-gray-200 h-12"
              />
            </div>

            {/* Filters */}
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {[
                { key: 'all', label: 'الكل', count: totalTrainees },
                { key: 'active', label: 'نشط', count: trainees.filter(t => t.subscription_days_left > 7).length },
                { key: 'expiring', label: 'ينتهي قريباً', count: expiringSoon },
                { key: 'expired', label: 'منتهي', count: expiredTrainees },
              ].map((filter) => (
                <button
                  key={filter.key}
                  onClick={() => setSelectedFilter(filter.key as any)}
                  className={`px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${
                    selectedFilter === filter.key
                      ? 'bg-slate-800 text-amber-500'
                      : 'bg-white text-gray-500 border border-gray-200'
                  }`}
                >
                  {filter.label} ({filter.count})
                </button>
              ))}
            </div>

            {/* Trainees List */}
            {traineesLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white h-20 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : filteredTrainees.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-gray-200">
                <Users className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500 font-black text-lg mb-2">لا يوجد متدربين</p>
                <p className="text-gray-400 text-sm mb-5">ابدأ بإضافة أول متدرب لك</p>
                <button
                  onClick={() => setIsAddingTrainee(true)}
                  className="bg-slate-800 text-white px-6 py-3 rounded-xl font-black inline-flex items-center gap-2"
                >
                  <UserPlus size={18} className="text-amber-500" />
                  إضافة متدرب
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTrainees.map((trainee) => {
                  const isExpired = trainee.subscription_days_left <= 0;
                  const isExpiring = trainee.subscription_days_left > 0 && trainee.subscription_days_left <= 7;
                  
                  return (
                    <div
                      key={trainee.id}
                      className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div 
                            className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-lg ${
                              isExpired ? 'bg-gradient-to-br from-red-400 to-red-600' :
                              isExpiring ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-black' :
                              'bg-gradient-to-br from-emerald-400 to-emerald-600'
                            }`}
                          >
                            {trainee.name.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-black">{trainee.name}</p>
                              {isExpired && <XCircle size={14} className="text-red-500" />}
                              {isExpiring && <AlertTriangle size={14} className="text-yellow-500" />}
                              {!isExpired && !isExpiring && <CheckCircle2 size={14} className="text-emerald-500" />}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-gray-500">
                              <span dir="ltr" className="flex items-center gap-1">
                                <Phone size={10} />
                                {trainee.phone}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar size={10} />
                                {isExpired ? 'منتهي' : `${trainee.subscription_days_left} يوم`}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setLocation(`/coach/trainee/${trainee.id}`)}
                          className="flex-1 bg-slate-800 text-white py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
                        >
                          <Eye size={16} className="text-amber-500" />
                          عرض التفاصيل
                        </button>
                        <button
                          onClick={() => {
                            const phone = trainee.phone.replace(/^0/, '964');
                            window.open(`https://wa.me/${phone}`, '_blank');
                          }}
                          className="bg-green-100 text-green-600 p-2.5 rounded-xl active:scale-95 transition-all"
                        >
                          <MessageCircle size={18} />
                        </button>
                        {(isExpiring || isExpired) && (
                          <button
                            onClick={() => sendPaymentReminder(trainee)}
                            className="bg-orange-100 text-orange-600 p-2.5 rounded-xl active:scale-95 transition-all"
                          >
                            <RefreshCw size={18} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Stats Tab */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black">الإحصائيات</h2>
              <p className="text-gray-500 text-sm">تحليل أداء المتدربين</p>
            </div>

            {/* Overview Cards */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl flex items-center justify-center">
                  <BarChart3 size={20} className="text-amber-500" />
                </div>
                <span className="font-black text-lg">نظرة عامة</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 p-4 rounded-2xl text-center">
                  <p className="text-3xl font-black text-slate-800">{totalTrainees}</p>
                  <p className="text-xs text-gray-500 font-bold mt-1">إجمالي المتدربين</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-2xl text-center">
                  <p className="text-3xl font-black text-emerald-500">{activeTrainees}</p>
                  <p className="text-xs text-gray-500 font-bold mt-1">متدربين نشطين</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-2xl text-center">
                  <p className="text-3xl font-black text-orange-500">{expiringSoon}</p>
                  <p className="text-xs text-gray-500 font-bold mt-1">ينتهي قريباً</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-2xl text-center">
                  <p className="text-3xl font-black text-red-500">{expiredTrainees}</p>
                  <p className="text-xs text-gray-500 font-bold mt-1">اشتراك منتهي</p>
                </div>
              </div>
            </div>

            {/* Subscription Rate */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl flex items-center justify-center">
                  <TrendingUp size={20} className="text-amber-500" />
                </div>
                <span className="font-black text-lg">نسبة النشاط</span>
              </div>
              <div className="relative pt-1">
                <div className="flex mb-2 items-center justify-between">
                  <div>
                    <span className="text-xs font-bold inline-block text-emerald-600">
                      {totalTrainees > 0 ? Math.round((activeTrainees / totalTrainees) * 100) : 0}%
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold inline-block text-gray-400">
                      {activeTrainees} من {totalTrainees}
                    </span>
                  </div>
                </div>
                <div className="overflow-hidden h-3 text-xs flex rounded-full bg-gray-200">
                  <div 
                    style={{ width: `${totalTrainees > 0 ? (activeTrainees / totalTrainees) * 100 : 0}%` }} 
                    className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-500"
                  />
                </div>
              </div>
            </div>

            {/* Top Performers */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl flex items-center justify-center">
                  <Medal size={20} className="text-amber-500" />
                </div>
                <span className="font-black text-lg">أفضل المتدربين</span>
              </div>
              {trainees.filter(t => t.status === 'green').length > 0 ? (
                trainees.filter(t => t.status === 'green').slice(0, 5).map((trainee, index) => (
                  <div 
                    key={trainee.id} 
                    className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                    onClick={() => setLocation(`/coach/trainee/${trainee.id}`)}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm ${
                        index === 0 ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-black' : 
                        index === 1 ? 'bg-gray-300 text-gray-700' :
                        index === 2 ? 'bg-orange-300 text-orange-800' :
                        'bg-gray-100 text-gray-500'
                      }`}>
                        {index + 1}
                      </span>
                      <span className="font-bold">{trainee.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">{trainee.subscription_days_left} يوم</span>
                      <Medal className={index === 0 ? 'text-yellow-500' : 'text-gray-300'} size={18} />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6">
                  <Medal className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                  <p className="text-gray-400 text-sm">لا يوجد متدربين نشطين حالياً</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Trainee Dialog */}
      <Dialog open={isAddingTrainee} onOpenChange={setIsAddingTrainee}>
        <DialogContent className="rounded-3xl bg-white max-w-md">
          <DialogHeader>
            <DialogTitle className="font-black text-2xl flex items-center gap-2">
              <UserPlus className="text-amber-500" />
              إضافة متدرب جديد
            </DialogTitle>
            <DialogDescription>أدخل معلومات المتدرب وسيتم إرسالها عبر الواتساب</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddTrainee} className="space-y-4">
            <div className="space-y-2">
              <Label className="font-bold">الاسم</Label>
              <Input
                placeholder="اسم المتدرب"
                value={newTrainee.name}
                onChange={(e) => setNewTrainee({ ...newTrainee, name: e.target.value })}
                className="rounded-2xl h-12"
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
                />
                <button 
                  type="button" 
                  onClick={generatePassword} 
                  className="px-4 rounded-2xl bg-gray-100 font-bold text-sm hover:bg-gray-200 transition-all"
                >
                  توليد
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="font-bold">مدة الاشتراك (بالأشهر)</Label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 3, 6, 12].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setNewTrainee({ ...newTrainee, subscription_months: m })}
                    className={`py-3 rounded-xl font-black transition-all ${
                      newTrainee.subscription_months === m 
                        ? 'bg-slate-800 text-amber-500' 
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <button 
              type="submit" 
              disabled={addTraineeMutation.isPending}
              className="w-full bg-gradient-to-r from-slate-800 to-slate-900 text-white py-4 rounded-2xl font-black text-lg shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all border border-slate-700"
            >
              {addTraineeMutation.isPending ? (
                'جاري الإضافة...'
              ) : (
                <>
                  <MessageCircle size={20} />
                  إضافة وإرسال للواتساب
                </>
              )}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-700 z-50">
        <div className="max-w-lg mx-auto h-16 flex items-center justify-around px-4">
          <button 
            onClick={() => setActiveTab('home')} 
            className={`flex flex-col items-center gap-1 py-2 px-5 transition-all ${activeTab === 'home' ? 'text-amber-500' : 'text-gray-400'}`}
          >
            <Home size={22} strokeWidth={activeTab === 'home' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الرئيسية</span>
          </button>
          <button 
            onClick={() => setActiveTab('trainees')} 
            className={`flex flex-col items-center gap-1 py-2 px-5 transition-all ${activeTab === 'trainees' ? 'text-amber-500' : 'text-gray-400'}`}
          >
            <Users size={22} strokeWidth={activeTab === 'trainees' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">المتدربين</span>
          </button>
          <button 
            onClick={() => setActiveTab('stats')} 
            className={`flex flex-col items-center gap-1 py-2 px-5 transition-all ${activeTab === 'stats' ? 'text-amber-500' : 'text-gray-400'}`}
          >
            <BarChart3 size={22} strokeWidth={activeTab === 'stats' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الإحصائيات</span>
          </button>
          <button 
            onClick={() => setLocation('/coach/settings')} 
            className="flex flex-col items-center gap-1 py-2 px-5 text-gray-400"
          >
            <Settings size={22} strokeWidth={2} />
            <span className="text-[10px] font-bold">الإعدادات</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
