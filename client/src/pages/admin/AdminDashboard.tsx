import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Dumbbell, Users, UserPlus, LogOut, Calendar, TrendingUp, Activity, Phone, Lock, Settings, Bot, Key, Save } from 'lucide-react';
import type { Coach } from '@shared/types';
import { useLocation } from 'wouter';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isAddingCoach, setIsAddingCoach] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [newCoach, setNewCoach] = useState({
    name: '',
    phone: '',
    password: '',
    subscription_months: 1
  });

  const { data: coaches = [], isLoading: coachesLoading } = useQuery<Coach[]>({
    queryKey: ['/api/admin/coaches']
  });

  const { data: stats } = useQuery<{
    total_coaches: number;
    active_coaches: number;
    total_trainees: number;
    active_trainees: number;
  }>({
    queryKey: ['/api/admin/stats']
  });

  const addCoachMutation = useMutation({
    mutationFn: async (data: typeof newCoach) => {
      return apiRequest('POST', '/api/admin/coaches', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/coaches'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      setIsAddingCoach(false);
      setNewCoach({ name: '', phone: '', password: '', subscription_months: 1 });
      toast({
        title: 'تمام!',
        description: 'تم إضافة الكابتن بنجاح'
      });
    },
    onError: () => {
      toast({
        title: 'خطأ',
        description: 'فشل في إضافة الكابتن',
        variant: 'destructive'
      });
    }
  });

  const handleAddCoach = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoach.name || !newCoach.phone || !newCoach.password) {
      toast({
        title: 'خطأ',
        description: 'املي جميع الحقول المطلوبة',
        variant: 'destructive'
      });
      return;
    }
    addCoachMutation.mutate(newCoach);
  };

  const getDaysLeft = (endDate: string) => {
    const end = new Date(endDate);
    const now = new Date();
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const handleLogout = () => {
    logout();
    setLocation('/');
  };

  const cardClass = 'bg-white border-gray-200 shadow-sm';

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900" dir="rtl">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-yellow-400 flex items-center justify-center">
              <Dumbbell className="h-6 w-6 text-black" />
            </div>
            <div>
              <h1 className="font-black text-lg">IraqFit Admin</h1>
              <p className="text-xs text-gray-500 font-bold">مرحباً {user?.name}</p>
            </div>
          </div>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className={`${cardClass} p-2.5 rounded-xl border`}
            data-testid="button-settings"
          >
            <Settings size={20} className="text-gray-500" />
          </button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className={`${cardClass} p-5 rounded-[2rem] border text-center`}>
            <div className="bg-yellow-400 text-black w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Users size={24} />
            </div>
            <p className="text-3xl font-black">{stats?.total_coaches || coaches.length}</p>
            <p className="text-xs text-gray-500 font-bold">إجمالي الكباتن</p>
          </div>
          <div className={`${cardClass} p-5 rounded-[2rem] border text-center`}>
            <div className="bg-emerald-500 text-white w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Activity size={24} />
            </div>
            <p className="text-3xl font-black text-emerald-500">{stats?.active_coaches || 0}</p>
            <p className="text-xs text-gray-500 font-bold">كباتن نشطين</p>
          </div>
          <div className={`${cardClass} p-5 rounded-[2rem] border text-center`}>
            <div className="bg-indigo-500 text-white w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <TrendingUp size={24} />
            </div>
            <p className="text-3xl font-black text-indigo-500">{stats?.total_trainees || 0}</p>
            <p className="text-xs text-gray-500 font-bold">إجمالي المتدربين</p>
          </div>
          <div className={`${cardClass} p-5 rounded-[2rem] border text-center`}>
            <div className="bg-orange-500 text-white w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Users size={24} />
            </div>
            <p className="text-3xl font-black text-orange-500">{stats?.active_trainees || 0}</p>
            <p className="text-xs text-gray-500 font-bold">متدربين نشطين</p>
          </div>
        </div>

        <div className={`${cardClass} p-6 rounded-[2.5rem] border`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="bg-yellow-400 text-black w-12 h-12 rounded-2xl flex items-center justify-center">
                <Users size={24} />
              </div>
              <div>
                <h2 className="font-black text-xl">الكباتن</h2>
                <p className="text-xs text-gray-500">إدارة حسابات الكباتن</p>
              </div>
            </div>
            <button
              onClick={() => setIsAddingCoach(true)}
              className="bg-yellow-400 text-black px-4 py-2 rounded-2xl font-bold flex items-center gap-2"
              data-testid="button-add-coach"
            >
              <UserPlus size={18} />
              إضافة كابتن
            </button>
          </div>

          {coachesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : coaches.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-16 w-16 mx-auto mb-4 text-gray-400 opacity-50" />
              <p className="text-gray-500 font-bold">لا يوجد كباتن</p>
            </div>
          ) : (
            <div className="space-y-3">
              {coaches.map((coach) => {
                const daysLeft = getDaysLeft(coach.subscription_end || new Date().toISOString());
                return (
                  <div key={coach.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-yellow-400 flex items-center justify-center text-black font-black text-lg">
                        {coach.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-black">{coach.name}</p>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <Phone size={12} />
                          <span dir="ltr">{coach.phone}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`rounded-xl px-3 py-1 ${daysLeft <= 0 ? 'bg-red-500 text-white' : daysLeft <= 7 ? 'bg-yellow-400 text-black' : 'bg-emerald-500 text-white'}`}>
                        {daysLeft <= 0 ? 'منتهي' : `${daysLeft} يوم`}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Dialog open={isAddingCoach} onOpenChange={setIsAddingCoach}>
        <DialogContent className="rounded-[2rem] bg-white">
          <DialogHeader>
            <DialogTitle className="font-black text-xl">إضافة كابتن جديد</DialogTitle>
            <DialogDescription>ادخل معلومات الكابتن</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddCoach} className="space-y-4">
            <div className="space-y-2">
              <Label className="font-bold">الاسم</Label>
              <Input
                placeholder="اسم الكابتن"
                value={newCoach.name}
                onChange={(e) => setNewCoach({ ...newCoach, name: e.target.value })}
                className="rounded-2xl h-12"
                data-testid="input-coach-name"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-bold">رقم الهاتف</Label>
              <Input
                type="tel"
                placeholder="07xxxxxxxxx"
                value={newCoach.phone}
                onChange={(e) => setNewCoach({ ...newCoach, phone: e.target.value })}
                dir="ltr"
                className="rounded-2xl h-12"
                data-testid="input-coach-phone"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-bold">كلمة المرور</Label>
              <Input
                type="text"
                placeholder="كلمة المرور"
                value={newCoach.password}
                onChange={(e) => setNewCoach({ ...newCoach, password: e.target.value })}
                className="rounded-2xl h-12"
                data-testid="input-coach-password"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-bold">مدة الاشتراك (بالأشهر)</Label>
              <Input
                type="number"
                min="1"
                value={newCoach.subscription_months}
                onChange={(e) => setNewCoach({ ...newCoach, subscription_months: parseInt(e.target.value) || 1 })}
                className="rounded-2xl h-12"
                data-testid="input-coach-months"
              />
            </div>
            <button
              type="submit"
              disabled={addCoachMutation.isPending}
              className="w-full bg-yellow-400 text-black py-4 rounded-[2rem] font-black text-lg shadow-xl active:scale-95 transition-all"
              data-testid="button-submit-coach"
            >
              {addCoachMutation.isPending ? 'جاري الإضافة...' : 'إضافة الكابتن'}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="rounded-[2rem] bg-white">
          <DialogHeader>
            <DialogTitle className="font-black text-xl flex items-center gap-2">
              <Settings className="text-yellow-500" />
              إعدادات النظام
            </DialogTitle>
            <DialogDescription>إعدادات عامة للتطبيق</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className={`${cardClass} p-4 rounded-2xl border`}>
              <div className="flex items-center gap-3 mb-3">
                <Bot className="text-indigo-500" size={24} />
                <div>
                  <h3 className="font-black">مفتاح الذكاء الاصطناعي</h3>
                  <p className="text-xs text-gray-500">Gemini API Key</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-gray-100 rounded-xl">
                <Key size={16} className="text-gray-400" />
                <span className="text-sm font-mono text-gray-500">AIzaSy...النEك</span>
                <Badge className="bg-emerald-500 text-white ml-auto">مفعّل</Badge>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">
                يُستخدم لمساعد حساب السعرات الحرارية
              </p>
            </div>

            <div className={`${cardClass} p-4 rounded-2xl border`}>
              <h3 className="font-black mb-2">معلومات النظام</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">الإصدار</span>
                  <span className="font-bold">2.0.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">قاعدة البيانات</span>
                  <Badge className="bg-emerald-500 text-white">Supabase</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">AI Provider</span>
                  <Badge className="bg-indigo-500 text-white">Gemini</Badge>
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full bg-red-500 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2"
              data-testid="button-logout"
            >
              <LogOut size={20} />
              تسجيل الخروج
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
