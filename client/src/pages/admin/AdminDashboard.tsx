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
  Dumbbell, Users, UserPlus, LogOut, Calendar, TrendingUp, Activity, Phone, 
  Settings, Bot, Key, Crown, ChevronLeft, Shield, Edit, Trash2, 
  RefreshCw, Home, Package, BarChart3, MessageCircle, CheckCircle2, XCircle, AlertTriangle
} from 'lucide-react';
import type { Coach, Product } from '@shared/types';
import { useLocation } from 'wouter';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('home');
  const [isAddingCoach, setIsAddingCoach] = useState(false);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [selectedCoach, setSelectedCoach] = useState<Coach | null>(null);
  const [isRenewingCoach, setIsRenewingCoach] = useState(false);
  const [renewMonths, setRenewMonths] = useState(1);
  const [newCoach, setNewCoach] = useState({
    name: '',
    phone: '',
    password: '',
    subscription_months: 1
  });
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    price: '',
    image_url: ''
  });

  const { data: coaches = [], isLoading: coachesLoading } = useQuery<Coach[]>({
    queryKey: ['/api/admin/coaches']
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['/api/products']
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
      toast({ title: 'تم بنجاح', description: 'تم إضافة الكابتن' });
    },
    onError: () => {
      toast({ title: 'خطأ', description: 'فشل في إضافة الكابتن', variant: 'destructive' });
    }
  });

  const renewCoachMutation = useMutation({
    mutationFn: async ({ id, months }: { id: string; months: number }) => {
      return apiRequest('POST', `/api/admin/coaches/${id}/renew`, { months });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/coaches'] });
      setIsRenewingCoach(false);
      setSelectedCoach(null);
      toast({ title: 'تم بنجاح', description: 'تم تجديد الاشتراك' });
    }
  });

  const deleteCoachMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest('DELETE', `/api/admin/coaches/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/coaches'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({ title: 'تم بنجاح', description: 'تم حذف الكابتن' });
    }
  });

  const addProductMutation = useMutation({
    mutationFn: async (data: typeof newProduct) => {
      return apiRequest('POST', '/api/admin/products', {
        ...data,
        price: parseFloat(data.price) || 0
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      setIsAddingProduct(false);
      setNewProduct({ name: '', description: '', price: '', image_url: '' });
      toast({ title: 'تم بنجاح', description: 'تم إضافة المنتج' });
    }
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest('DELETE', `/api/admin/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      toast({ title: 'تم بنجاح', description: 'تم حذف المنتج' });
    }
  });

  const handleAddCoach = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoach.name || !newCoach.phone || !newCoach.password) {
      toast({ title: 'خطأ', description: 'املي جميع الحقول المطلوبة', variant: 'destructive' });
      return;
    }
    addCoachMutation.mutate(newCoach);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) {
      toast({ title: 'خطأ', description: 'ادخل اسم المنتج والسعر', variant: 'destructive' });
      return;
    }
    addProductMutation.mutate(newProduct);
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

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let password = '';
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewCoach({ ...newCoach, password });
  };

  const totalCoaches = stats?.total_coaches || coaches.length || 0;
  const activeCoaches = stats?.active_coaches || coaches.filter(c => getDaysLeft(c.subscription_end || '') > 0).length || 0;
  const totalTrainees = stats?.total_trainees || 0;
  const activeTrainees = stats?.active_trainees || 0;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans" dir="rtl">
      {/* Header */}
      <header className="bg-gradient-to-l from-yellow-400 via-yellow-500 to-amber-500 text-black">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-black/10 backdrop-blur rounded-2xl flex items-center justify-center">
                <Crown className="h-8 w-8" />
              </div>
              <div>
                <h1 className="text-2xl font-black">IraqFit Admin</h1>
                <p className="text-black/60 text-sm font-bold">لوحة تحكم صاحب المشروع</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="bg-black/10 backdrop-blur px-4 py-2 rounded-2xl">
                <p className="text-xs font-bold text-black/60">مرحباً</p>
                <p className="font-black">{user?.name}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-6 pb-24">
        
        {/* Stats Cards */}
        {activeTab === 'home' && (
          <div className="space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-yellow-400 to-amber-500 p-6 rounded-3xl text-black shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-black/10 rounded-2xl flex items-center justify-center">
                    <Users size={24} />
                  </div>
                  <TrendingUp size={20} className="text-black/40" />
                </div>
                <p className="text-4xl font-black">{totalCoaches}</p>
                <p className="text-sm font-bold text-black/60">إجمالي الكباتن</p>
              </div>
              
              <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 p-6 rounded-3xl text-white shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                    <CheckCircle2 size={24} />
                  </div>
                  <Activity size={20} className="text-white/40" />
                </div>
                <p className="text-4xl font-black">{activeCoaches}</p>
                <p className="text-sm font-bold text-white/70">كباتن نشطين</p>
              </div>
              
              <div className="bg-gradient-to-br from-indigo-400 to-indigo-600 p-6 rounded-3xl text-white shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                    <Dumbbell size={24} />
                  </div>
                  <BarChart3 size={20} className="text-white/40" />
                </div>
                <p className="text-4xl font-black">{totalTrainees}</p>
                <p className="text-sm font-bold text-white/70">إجمالي المتدربين</p>
              </div>
              
              <div className="bg-gradient-to-br from-orange-400 to-orange-600 p-6 rounded-3xl text-white shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                    <Activity size={24} />
                  </div>
                  <TrendingUp size={20} className="text-white/40" />
                </div>
                <p className="text-4xl font-black">{activeTrainees}</p>
                <p className="text-sm font-bold text-white/70">متدربين نشطين</p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <h2 className="font-black text-xl mb-4">إجراءات سريعة</h2>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setIsAddingCoach(true)}
                  className="bg-yellow-400 text-black p-5 rounded-2xl font-black flex flex-col items-center gap-3 active:scale-95 transition-all shadow-lg"
                  data-testid="button-add-coach-quick"
                >
                  <UserPlus size={28} />
                  <span>إضافة كابتن</span>
                </button>
                <button
                  onClick={() => setIsAddingProduct(true)}
                  className="bg-indigo-500 text-white p-5 rounded-2xl font-black flex flex-col items-center gap-3 active:scale-95 transition-all shadow-lg"
                  data-testid="button-add-product-quick"
                >
                  <Package size={28} />
                  <span>إضافة منتج</span>
                </button>
              </div>
            </div>

            {/* Recent Coaches */}
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-black text-xl">آخر الكباتن</h2>
                <button 
                  onClick={() => setActiveTab('coaches')}
                  className="text-yellow-600 font-bold text-sm flex items-center gap-1"
                >
                  عرض الكل
                  <ChevronLeft size={16} />
                </button>
              </div>
              
              {coaches.slice(0, 3).map((coach) => {
                const daysLeft = getDaysLeft(coach.subscription_end || new Date().toISOString());
                return (
                  <div key={coach.id} className="flex items-center justify-between py-4 border-b border-gray-100 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center text-black font-black text-lg">
                        {coach.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-black">{coach.name}</p>
                        <p className="text-xs text-gray-500" dir="ltr">{coach.phone}</p>
                      </div>
                    </div>
                    <Badge className={`rounded-xl px-3 py-1 ${daysLeft <= 0 ? 'bg-red-500 text-white' : daysLeft <= 7 ? 'bg-yellow-400 text-black' : 'bg-emerald-500 text-white'}`}>
                      {daysLeft <= 0 ? 'منتهي' : `${daysLeft} يوم`}
                    </Badge>
                  </div>
                );
              })}
              
              {coaches.length === 0 && (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-400 font-bold">لا يوجد كباتن بعد</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Coaches Tab */}
        {activeTab === 'coaches' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black">إدارة الكباتن</h2>
                <p className="text-gray-500 text-sm">إضافة وتعديل حسابات الكباتن</p>
              </div>
              <button
                onClick={() => setIsAddingCoach(true)}
                className="bg-yellow-400 text-black px-5 py-3 rounded-2xl font-black flex items-center gap-2 shadow-lg active:scale-95 transition-all"
                data-testid="button-add-coach"
              >
                <UserPlus size={20} />
                إضافة كابتن
              </button>
            </div>

            {coachesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white h-24 rounded-3xl animate-pulse" />
                ))}
              </div>
            ) : coaches.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-200">
                <Users className="h-20 w-20 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500 font-black text-xl mb-2">لا يوجد كباتن</p>
                <p className="text-gray-400 text-sm mb-6">ابدأ بإضافة أول كابتن للمنصة</p>
                <button
                  onClick={() => setIsAddingCoach(true)}
                  className="bg-yellow-400 text-black px-6 py-3 rounded-2xl font-black inline-flex items-center gap-2"
                >
                  <UserPlus size={20} />
                  إضافة كابتن
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {coaches.map((coach) => {
                  const daysLeft = getDaysLeft(coach.subscription_end || new Date().toISOString());
                  const isExpired = daysLeft <= 0;
                  const isExpiringSoon = daysLeft > 0 && daysLeft <= 7;
                  
                  return (
                    <div key={coach.id} className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-xl ${
                            isExpired ? 'bg-gradient-to-br from-red-400 to-red-600' : 
                            isExpiringSoon ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-black' : 
                            'bg-gradient-to-br from-emerald-400 to-emerald-600'
                          }`}>
                            {coach.name.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-black text-lg">{coach.name}</p>
                              {isExpired && <XCircle size={16} className="text-red-500" />}
                              {isExpiringSoon && <AlertTriangle size={16} className="text-yellow-500" />}
                              {!isExpired && !isExpiringSoon && <CheckCircle2 size={16} className="text-emerald-500" />}
                            </div>
                            <div className="flex items-center gap-3 text-sm text-gray-500">
                              <span className="flex items-center gap-1" dir="ltr">
                                <Phone size={12} />
                                {coach.phone}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar size={12} />
                                {isExpired ? 'منتهي' : `${daysLeft} يوم متبقي`}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedCoach(coach);
                              setIsRenewingCoach(true);
                            }}
                            className="bg-emerald-100 text-emerald-600 p-3 rounded-xl hover:bg-emerald-200 transition-all"
                            title="تجديد الاشتراك"
                          >
                            <RefreshCw size={18} />
                          </button>
                          <button
                            onClick={() => {
                              const phone = coach.phone.replace(/^0/, '964');
                              const message = encodeURIComponent(`مرحباً كابتن ${coach.name}!`);
                              window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
                            }}
                            className="bg-green-100 text-green-600 p-3 rounded-xl hover:bg-green-200 transition-all"
                            title="واتساب"
                          >
                            <MessageCircle size={18} />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`هل أنت متأكد من حذف ${coach.name}؟`)) {
                                deleteCoachMutation.mutate(coach.id);
                              }
                            }}
                            className="bg-red-100 text-red-600 p-3 rounded-xl hover:bg-red-200 transition-all"
                            title="حذف"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Products Tab */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black">إدارة المنتجات</h2>
                <p className="text-gray-500 text-sm">إضافة منتجات ومكملات غذائية</p>
              </div>
              <button
                onClick={() => setIsAddingProduct(true)}
                className="bg-indigo-500 text-white px-5 py-3 rounded-2xl font-black flex items-center gap-2 shadow-lg active:scale-95 transition-all"
                data-testid="button-add-product"
              >
                <Package size={20} />
                إضافة منتج
              </button>
            </div>

            {products.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-200">
                <Package className="h-20 w-20 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500 font-black text-xl mb-2">لا يوجد منتجات</p>
                <p className="text-gray-400 text-sm mb-6">أضف منتجات ومكملات لعرضها للمتدربين</p>
                <button
                  onClick={() => setIsAddingProduct(true)}
                  className="bg-indigo-500 text-white px-6 py-3 rounded-2xl font-black inline-flex items-center gap-2"
                >
                  <Package size={20} />
                  إضافة منتج
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products.map((product) => (
                  <div key={product.id} className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        {product.image_url ? (
                          <img src={product.image_url} alt={product.name} className="w-16 h-16 rounded-2xl object-cover" />
                        ) : (
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center">
                            <Package className="text-white" size={24} />
                          </div>
                        )}
                        <div>
                          <p className="font-black text-lg">{product.name}</p>
                          <p className="text-indigo-600 font-black text-xl">${product.price}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          if (confirm(`هل أنت متأكد من حذف ${product.name}؟`)) {
                            deleteProductMutation.mutate(product.id);
                          }
                        }}
                        className="bg-red-100 text-red-600 p-2 rounded-xl hover:bg-red-200 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    {product.description && (
                      <p className="text-sm text-gray-500">{product.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black">الإعدادات</h2>
              <p className="text-gray-500 text-sm">إعدادات النظام والتطبيق</p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 bg-gradient-to-br from-indigo-400 to-indigo-600 rounded-2xl flex items-center justify-center">
                  <Bot className="text-white" size={28} />
                </div>
                <div>
                  <h3 className="font-black text-lg">الذكاء الاصطناعي</h3>
                  <p className="text-gray-500 text-sm">Gemini API لحساب السعرات</p>
                </div>
              </div>
              <div className="bg-gray-100 rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Key className="text-gray-400" size={20} />
                  <span className="font-mono text-sm text-gray-600">AIzaSy••••••••</span>
                </div>
                <Badge className="bg-emerald-500 text-white">مفعّل</Badge>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-2xl flex items-center justify-center">
                  <Shield className="text-black" size={28} />
                </div>
                <div>
                  <h3 className="font-black text-lg">معلومات النظام</h3>
                  <p className="text-gray-500 text-sm">تفاصيل التطبيق والإصدار</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-500">الإصدار</span>
                  <span className="font-black">2.0.0</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-500">قاعدة البيانات</span>
                  <Badge className="bg-emerald-500 text-white">Supabase</Badge>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-500">مزود AI</span>
                  <Badge className="bg-indigo-500 text-white">Gemini</Badge>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-gray-500">الحالة</span>
                  <Badge className="bg-emerald-500 text-white">نشط</Badge>
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full bg-red-500 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all"
              data-testid="button-logout"
            >
              <LogOut size={22} />
              تسجيل الخروج
            </button>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="max-w-4xl mx-auto h-16 flex items-center justify-around px-4">
          <button 
            onClick={() => setActiveTab('home')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'home' ? 'text-yellow-500' : 'text-gray-400'}`}
          >
            <Home size={22} strokeWidth={activeTab === 'home' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الرئيسية</span>
          </button>
          <button 
            onClick={() => setActiveTab('coaches')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'coaches' ? 'text-yellow-500' : 'text-gray-400'}`}
          >
            <Users size={22} strokeWidth={activeTab === 'coaches' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الكباتن</span>
          </button>
          <button 
            onClick={() => setActiveTab('products')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'products' ? 'text-yellow-500' : 'text-gray-400'}`}
          >
            <Package size={22} strokeWidth={activeTab === 'products' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">المنتجات</span>
          </button>
          <button 
            onClick={() => setActiveTab('settings')} 
            className={`flex flex-col items-center gap-1 py-2 px-4 transition-all ${activeTab === 'settings' ? 'text-yellow-500' : 'text-gray-400'}`}
          >
            <Settings size={22} strokeWidth={activeTab === 'settings' ? 2.5 : 2} />
            <span className="text-[10px] font-bold">الإعدادات</span>
          </button>
        </div>
      </nav>

      {/* Add Coach Dialog */}
      <Dialog open={isAddingCoach} onOpenChange={setIsAddingCoach}>
        <DialogContent className="rounded-3xl bg-white max-w-md">
          <DialogHeader>
            <DialogTitle className="font-black text-2xl flex items-center gap-2">
              <UserPlus className="text-yellow-500" />
              إضافة كابتن جديد
            </DialogTitle>
            <DialogDescription>أدخل معلومات الكابتن</DialogDescription>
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
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="كلمة المرور"
                  value={newCoach.password}
                  onChange={(e) => setNewCoach({ ...newCoach, password: e.target.value })}
                  className="rounded-2xl h-12"
                  data-testid="input-coach-password"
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
              className="w-full bg-yellow-400 text-black py-4 rounded-2xl font-black text-lg shadow-xl active:scale-95 transition-all"
              data-testid="button-submit-coach"
            >
              {addCoachMutation.isPending ? 'جاري الإضافة...' : 'إضافة الكابتن'}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Renew Coach Dialog */}
      <Dialog open={isRenewingCoach} onOpenChange={setIsRenewingCoach}>
        <DialogContent className="rounded-3xl bg-white max-w-md">
          <DialogHeader>
            <DialogTitle className="font-black text-2xl flex items-center gap-2">
              <RefreshCw className="text-emerald-500" />
              تجديد اشتراك {selectedCoach?.name}
            </DialogTitle>
            <DialogDescription>اختر مدة التجديد</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="font-bold">عدد الأشهر</Label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 3, 6, 12].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setRenewMonths(m)}
                    className={`py-3 rounded-2xl font-black transition-all ${
                      renewMonths === m 
                        ? 'bg-emerald-500 text-white' 
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => {
                if (selectedCoach) {
                  renewCoachMutation.mutate({ id: selectedCoach.id, months: renewMonths });
                }
              }}
              disabled={renewCoachMutation.isPending}
              className="w-full bg-emerald-500 text-white py-4 rounded-2xl font-black text-lg shadow-xl active:scale-95 transition-all"
            >
              {renewCoachMutation.isPending ? 'جاري التجديد...' : `تجديد ${renewMonths} شهر`}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Product Dialog */}
      <Dialog open={isAddingProduct} onOpenChange={setIsAddingProduct}>
        <DialogContent className="rounded-3xl bg-white max-w-md">
          <DialogHeader>
            <DialogTitle className="font-black text-2xl flex items-center gap-2">
              <Package className="text-indigo-500" />
              إضافة منتج جديد
            </DialogTitle>
            <DialogDescription>أدخل معلومات المنتج</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddProduct} className="space-y-4">
            <div className="space-y-2">
              <Label className="font-bold">اسم المنتج</Label>
              <Input
                placeholder="مثال: واي بروتين"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                className="rounded-2xl h-12"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-bold">الوصف</Label>
              <Input
                placeholder="وصف مختصر للمنتج"
                value={newProduct.description}
                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                className="rounded-2xl h-12"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-bold">السعر ($)</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={newProduct.price}
                onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                className="rounded-2xl h-12"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-bold">رابط الصورة (اختياري)</Label>
              <Input
                placeholder="https://..."
                value={newProduct.image_url}
                onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
                className="rounded-2xl h-12"
                dir="ltr"
              />
            </div>
            <button
              type="submit"
              disabled={addProductMutation.isPending}
              className="w-full bg-indigo-500 text-white py-4 rounded-2xl font-black text-lg shadow-xl active:scale-95 transition-all"
            >
              {addProductMutation.isPending ? 'جاري الإضافة...' : 'إضافة المنتج'}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
