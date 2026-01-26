import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight, Palette, Save, Dumbbell, Check, LogOut } from 'lucide-react';
import { useLocation } from 'wouter';

export default function CoachSettings() {
  const { user, coachTheme, logout } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const [settings, setSettings] = useState({
    brand_name: coachTheme?.brand_name || '',
    primary_color: coachTheme?.primary_color || '#10B981',
    secondary_color: coachTheme?.secondary_color || '#059669',
    logo_url: coachTheme?.logo_url || ''
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: typeof settings) => {
      return apiRequest('PUT', '/api/coach/settings', data);
    },
    onSuccess: () => {
      toast({ title: 'تم!', description: 'تم حفظ الإعدادات' });
      const stored = localStorage.getItem('iraqfit_user');
      if (stored) {
        const user = JSON.parse(stored);
        user.coach = { ...user.coach, ...settings };
        localStorage.setItem('iraqfit_user', JSON.stringify(user));
      }
    },
    onError: () => {
      toast({ title: 'خطأ', description: 'فشل حفظ الإعدادات', variant: 'destructive' });
    }
  });

  const handleSave = () => {
    updateSettingsMutation.mutate(settings);
  };

  const handleLogout = () => {
    logout();
    setLocation('/');
  };

  const cardClass = 'bg-white border-gray-200 shadow-sm';

  const presetColors = [
    { name: 'أخضر', value: '#10B981' },
    { name: 'أزرق', value: '#3B82F6' },
    { name: 'بنفسجي', value: '#8B5CF6' },
    { name: 'أحمر', value: '#EF4444' },
    { name: 'برتقالي', value: '#F97316' },
    { name: 'أصفر', value: '#EAB308' },
  ];

  return (
    <div className="min-h-screen font-sans bg-gray-50 text-gray-900" dir="rtl">
      <div className="max-w-md mx-auto px-5 pt-6 min-h-screen overflow-y-auto pb-32">
        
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
              <h1 className="font-black text-xl">الإعدادات</h1>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">تخصيص مظهر التطبيق</p>
            </div>
          </div>
        </div>

        <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-yellow-400 text-black w-12 h-12 rounded-2xl flex items-center justify-center">
              <Dumbbell size={24} />
            </div>
            <div>
              <h3 className="font-black text-lg">اسم البراند</h3>
              <p className="text-[10px] text-gray-500">اسم الجيم أو اسمك كمدرب</p>
            </div>
          </div>
          <Input
            placeholder="مثال: فتنس أكاديمي"
            value={settings.brand_name}
            onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })}
            className="rounded-2xl h-14 text-lg font-bold"
            data-testid="input-brand-name"
          />
        </div>

        <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: settings.primary_color }}>
              <Palette size={24} className="text-white" />
            </div>
            <div>
              <h3 className="font-black text-lg">اللون الرئيسي</h3>
              <p className="text-[10px] text-gray-500">لون البراند الخاص بك</p>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 mb-4">
            {presetColors.map((color) => (
              <button
                key={color.value}
                onClick={() => setSettings({ ...settings, primary_color: color.value })}
                className="w-full aspect-square rounded-2xl flex items-center justify-center transition-transform hover:scale-110"
                style={{ backgroundColor: color.value }}
              >
                {settings.primary_color === color.value && (
                  <Check size={20} className="text-white" />
                )}
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <Input
              type="color"
              value={settings.primary_color}
              onChange={(e) => setSettings({ ...settings, primary_color: e.target.value })}
              className="w-14 h-14 p-1 cursor-pointer rounded-2xl"
              data-testid="input-primary-color"
            />
            <Input
              value={settings.primary_color}
              onChange={(e) => setSettings({ ...settings, primary_color: e.target.value })}
              className="flex-1 rounded-2xl h-14 font-mono"
              dir="ltr"
            />
          </div>
        </div>

        <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: settings.secondary_color }}>
              <Palette size={24} className="text-white" />
            </div>
            <div>
              <h3 className="font-black text-lg">اللون الثانوي</h3>
              <p className="text-[10px] text-gray-500">لون مكمل للتصميم</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Input
              type="color"
              value={settings.secondary_color}
              onChange={(e) => setSettings({ ...settings, secondary_color: e.target.value })}
              className="w-14 h-14 p-1 cursor-pointer rounded-2xl"
              data-testid="input-secondary-color"
            />
            <Input
              value={settings.secondary_color}
              onChange={(e) => setSettings({ ...settings, secondary_color: e.target.value })}
              className="flex-1 rounded-2xl h-14 font-mono"
              dir="ltr"
            />
          </div>
        </div>

        <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
          <Label className="font-black text-sm mb-3 block">رابط اللوغو (اختياري)</Label>
          <Input
            placeholder="https://..."
            value={settings.logo_url}
            onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
            className="rounded-2xl h-14"
            dir="ltr"
            data-testid="input-logo-url"
          />
          {settings.logo_url && (
            <div className="mt-4 flex justify-center">
              <img 
                src={settings.logo_url} 
                alt="Logo preview" 
                className="h-20 w-20 rounded-2xl object-cover"
                onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
              />
            </div>
          )}
        </div>

        <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
          <Label className="font-black text-sm mb-4 block">معاينة</Label>
          <div className="flex items-center gap-4 p-4 rounded-2xl" style={{ backgroundColor: settings.primary_color + '20' }}>
            {settings.logo_url ? (
              <img 
                src={settings.logo_url} 
                alt="Logo" 
                className="h-14 w-14 rounded-xl object-cover"
              />
            ) : (
              <div 
                className="h-14 w-14 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: settings.primary_color }}
              >
                <Dumbbell className="text-white" size={28} />
              </div>
            )}
            <div>
              <p className="font-black text-xl" style={{ color: settings.primary_color }}>
                {settings.brand_name || 'IraqFit'}
              </p>
              <p className="text-xs text-gray-500">تطبيق المتدرب الخاص بك</p>
            </div>
          </div>
        </div>

        <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
          <button
            onClick={handleLogout}
            className="w-full bg-red-500 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2"
            data-testid="button-logout"
          >
            <LogOut size={20} />
            تسجيل الخروج
          </button>
        </div>
      </div>

      <div className="fixed bottom-6 left-6 right-6 max-w-md mx-auto">
        <button
          onClick={handleSave}
          disabled={updateSettingsMutation.isPending}
          className="w-full py-5 rounded-[2rem] font-black text-lg shadow-2xl flex items-center justify-center gap-2 active:scale-95 transition-all text-white"
          style={{ backgroundColor: settings.primary_color }}
          data-testid="button-save-settings"
        >
          <Save size={24} />
          {updateSettingsMutation.isPending ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
        </button>
      </div>
    </div>
  );
}
