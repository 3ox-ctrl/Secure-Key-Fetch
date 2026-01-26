import { useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Dumbbell, UserCog, User, Eye, EyeOff } from 'lucide-react';
import type { UserRole } from '@shared/types';

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>('trainee');
  const [adminTapCount, setAdminTapCount] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || !password) {
      toast({
        title: 'خطأ',
        description: 'ادخل رقم الهاتف وكلمة المرور',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    const success = await login(phone, password, selectedRole);
    setIsLoading(false);

    if (success) {
      toast({
        title: 'مرحباً بيك!',
        description: 'تم تسجيل الدخول بنجاح'
      });
      if (selectedRole === 'admin') {
        setLocation('/admin');
      } else if (selectedRole === 'coach') {
        setLocation('/coach');
      } else {
        setLocation('/trainee');
      }
    } else {
      toast({
        title: 'خطأ',
        description: 'رقم الهاتف أو كلمة المرور غلط',
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col" dir="rtl">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <div className="mx-auto mb-6 h-20 w-20 rounded-[2rem] bg-yellow-400 flex items-center justify-center shadow-xl">
              <Dumbbell className="h-10 w-10 text-black" />
            </div>
            <h1 className="text-3xl font-black text-gray-900">IraqFit</h1>
            <p className="text-gray-500 text-sm mt-2 font-bold">منصة إدارة الجيم والتدريب</p>
          </div>

          <div className="bg-white p-6 rounded-[2.5rem] border border-gray-200 shadow-sm">
            <div className="flex gap-3 mb-8">
              <button
                onClick={() => setSelectedRole('trainee')}
                className={`flex-1 py-4 rounded-2xl font-black text-sm transition-all flex flex-col items-center gap-2 ${
                  selectedRole === 'trainee'
                    ? 'bg-yellow-400 text-black shadow-lg'
                    : 'bg-gray-100 text-gray-500'
                }`}
                data-testid="tab-trainee"
              >
                <User size={24} />
                متدرب
              </button>
              <button
                onClick={() => setSelectedRole('coach')}
                className={`flex-1 py-4 rounded-2xl font-black text-sm transition-all flex flex-col items-center gap-2 ${
                  selectedRole === 'coach'
                    ? 'bg-yellow-400 text-black shadow-lg'
                    : 'bg-gray-100 text-gray-500'
                }`}
                data-testid="tab-coach"
              >
                <UserCog size={24} />
                كابتن
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label className="font-bold text-sm text-gray-700">رقم الهاتف</Label>
                <Input
                  type="tel"
                  placeholder="07xxxxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="rounded-2xl h-14 text-base border-gray-200 bg-gray-50"
                  dir="ltr"
                  data-testid="input-phone"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold text-sm text-gray-700">كلمة المرور</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="ادخل كلمة المرور"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="rounded-2xl h-14 text-base border-gray-200 bg-gray-50 pl-12"
                    data-testid="input-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    data-testid="button-toggle-password"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-yellow-400 text-black py-5 rounded-[2rem] font-black text-lg shadow-xl active:scale-95 transition-all disabled:opacity-50"
                data-testid="button-login"
              >
                {isLoading ? 'جاري التسجيل...' : 'دخول'}
              </button>
            </form>
          </div>

          <p 
            onClick={() => {
              const newCount = adminTapCount + 1;
              setAdminTapCount(newCount);
              if (newCount >= 5) {
                setSelectedRole('admin');
                setAdminTapCount(0);
              }
            }}
            className="text-center text-gray-400 text-xs mt-8 font-bold cursor-default select-none"
            data-testid="text-login-mode"
          >
            {selectedRole === 'admin' ? 'دخول صاحب المشروع' : selectedRole === 'coach' ? 'دخول الكابتن' : 'دخول المتدرب'}
          </p>
        </div>
      </div>
    </div>
  );
}
