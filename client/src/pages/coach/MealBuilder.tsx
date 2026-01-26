import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight, Plus, Trash2, RefreshCw, Utensils, Flame, Save, Send, Calculator, Check, Calendar } from 'lucide-react';
import { useLocation } from 'wouter';
import { MEAL_TYPES_AR, DAYS_AR } from '@shared/types';
import type { Meal } from '@shared/types';

export default function MealBuilder() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const params = new URLSearchParams(window.location.search);
  const traineeFromUrl = params.get('trainee');
  
  const [selectedTrainee, setSelectedTrainee] = useState<string>(traineeFromUrl || '');
  const [selectedDay, setSelectedDay] = useState<number>(0);
  const [isCalorieAssistantOpen, setIsCalorieAssistantOpen] = useState(false);
  const [calorieQuery, setCalorieQuery] = useState('');
  const [isSearchingCalories, setIsSearchingCalories] = useState(false);
  const [calorieResult, setCalorieResult] = useState<any>(null);
  
  const [newMeal, setNewMeal] = useState({
    meal_type: 'lunch' as keyof typeof MEAL_TYPES_AR,
    day_of_week: 0,
    name: '',
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    ingredients: '',
    alternative_name: '',
    alternative_calories: 0
  });

  const { data: trainees = [] } = useQuery<any[]>({
    queryKey: ['/api/coach/trainees']
  });

  const { data: meals = [], refetch: refetchMeals } = useQuery<Meal[]>({
    queryKey: [`/api/coach/meals?trainee_id=${selectedTrainee}`],
    enabled: !!selectedTrainee
  });

  const addMealMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest('POST', '/api/coach/meals', {
        ...data,
        trainee_id: selectedTrainee,
        day_of_week: selectedDay
      });
    },
    onSuccess: () => {
      refetchMeals();
      setNewMeal({
        meal_type: 'lunch',
        day_of_week: selectedDay,
        name: '',
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
        ingredients: '',
        alternative_name: '',
        alternative_calories: 0
      });
      toast({ title: 'تمام!', description: 'تم إضافة الوجبة' });
    }
  });

  const deleteMealMutation = useMutation({
    mutationFn: async (mealId: string) => {
      return apiRequest('DELETE', `/api/coach/meals/${mealId}`);
    },
    onSuccess: () => {
      refetchMeals();
      toast({ title: 'تم!', description: 'تم حذف الوجبة' });
    }
  });

  const toggleMealCompletionMutation = useMutation({
    mutationFn: async ({ mealId, isCompleted }: { mealId: string; isCompleted: boolean }) => {
      return apiRequest('PATCH', `/api/coach/meals/${mealId}`, { is_completed: isCompleted });
    },
    onSuccess: () => {
      refetchMeals();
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

  const applyCalorieResult = () => {
    if (calorieResult) {
      setNewMeal({
        ...newMeal,
        name: calorieResult.name,
        calories: calorieResult.calories,
        protein: calorieResult.protein || 0,
        carbs: calorieResult.carbs || 0,
        fats: calorieResult.fats || 0
      });
      setIsCalorieAssistantOpen(false);
      setCalorieResult(null);
      setCalorieQuery('');
      toast({ title: 'تم!', description: 'تم تعبئة بيانات الوجبة' });
    }
  };

  const iraqiMeals = [
    { name: 'تمن ومرق باميا', calories: 650, protein: 35, carbs: 80, fats: 18 },
    { name: 'كباب عراقي', calories: 580, protein: 40, carbs: 45, fats: 25 },
    { name: 'تشريب لحم', calories: 720, protein: 45, carbs: 65, fats: 28 },
    { name: 'دولمة عراقية', calories: 480, protein: 18, carbs: 55, fats: 20 },
    { name: 'فاصوليا حمرة', calories: 550, protein: 22, carbs: 85, fats: 10 },
    { name: 'شوربة عدس', calories: 320, protein: 18, carbs: 48, fats: 6 },
  ];

  const addIraqiMeal = (meal: typeof iraqiMeals[0]) => {
    setNewMeal({
      ...newMeal,
      name: meal.name,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fats: meal.fats
    });
  };

  const cardClass = 'bg-white border-gray-200 shadow-sm';

  const selectedTraineeName = trainees.find(t => t.id === selectedTrainee)?.name || '';

  const mealsByDay = meals.filter(m => Number(m.day_of_week) === selectedDay);
  const mealsByType = {
    breakfast: mealsByDay.filter(m => m.meal_type === 'breakfast'),
    lunch: mealsByDay.filter(m => m.meal_type === 'lunch'),
    dinner: mealsByDay.filter(m => m.meal_type === 'dinner'),
    snack: mealsByDay.filter(m => m.meal_type === 'snack')
  };

  const totalCalories = mealsByDay.reduce((sum, m) => sum + (m.calories || 0), 0);
  const completedMeals = mealsByDay.filter(m => m.is_completed).length;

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
              <h1 className="font-black text-xl">صانع الوجبات</h1>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">إنشاء خطة تغذية يومية</p>
            </div>
          </div>
          <button 
            onClick={() => setIsCalorieAssistantOpen(true)}
            className="bg-indigo-500 text-white p-3 rounded-2xl"
            data-testid="button-calorie-assistant"
          >
            <Calculator size={20} />
          </button>
        </div>

        <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
          <Label className="font-black text-sm mb-3 block">اختر المتدرب</Label>
          <Select value={selectedTrainee} onValueChange={setSelectedTrainee}>
            <SelectTrigger className="rounded-2xl h-14 text-base" data-testid="select-trainee">
              <SelectValue placeholder="اختر متدرب..." />
            </SelectTrigger>
            <SelectContent>
              {trainees.map((trainee) => (
                <SelectItem key={trainee.id} value={trainee.id}>
                  {trainee.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedTrainee && (
          <>
            <div className="mb-6">
              <Label className="font-black text-sm mb-3 block">اختر اليوم</Label>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                {DAYS_AR.map((day, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedDay(index)}
                    className={`px-5 py-3 rounded-2xl font-black text-sm whitespace-nowrap transition-all ${selectedDay === index ? 'bg-orange-500 text-white' : `${cardClass} border`}`}
                    data-testid={`button-day-${index}`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            <div className={`${cardClass} p-4 rounded-[2rem] border mb-6`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-orange-500 text-white w-12 h-12 rounded-2xl flex items-center justify-center">
                    <Flame size={24} />
                  </div>
                  <div>
                    <p className="text-gray-500 text-[10px] font-bold">سعرات يوم {DAYS_AR[selectedDay]}</p>
                    <p className="font-black text-2xl">{totalCalories}</p>
                  </div>
                </div>
                <div className="text-left">
                  <p className="text-gray-500 text-[10px] font-bold">الإكمال</p>
                  <p className="font-black text-lg text-orange-500">{completedMeals}/{mealsByDay.length}</p>
                </div>
              </div>
            </div>

            <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
              <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                <Calendar className="text-orange-500" size={20} />
                وجبات {DAYS_AR[selectedDay]}
                {selectedTraineeName && <span className="text-gray-500 text-sm">- {selectedTraineeName}</span>}
              </h3>
              
              {mealsByDay.length === 0 ? (
                <div className="text-center py-8">
                  <Utensils className="h-12 w-12 mx-auto mb-3 text-gray-400 opacity-50" />
                  <p className="text-gray-500 font-bold text-sm">لا يوجد وجبات لهذا اليوم</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(mealsByType).map(([type, typeMeals]) => {
                    if (typeMeals.length === 0) return null;
                    return (
                      <div key={type}>
                        <p className="text-sm font-bold text-gray-500 mb-2">{MEAL_TYPES_AR[type as keyof typeof MEAL_TYPES_AR]}</p>
                        <div className="space-y-2">
                          {typeMeals.map((meal, i) => (
                            <div key={meal.id} className="flex items-center gap-3 p-3 bg-gray-100 rounded-2xl">
                              <button
                                onClick={() => toggleMealCompletionMutation.mutate({ mealId: meal.id, isCompleted: !meal.is_completed })}
                                className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm transition-all ${
                                  meal.is_completed 
                                    ? 'bg-green-500 text-white' 
                                    : 'bg-orange-500 text-white'
                                }`}
                                data-testid={`button-toggle-${meal.id}`}
                              >
                                {meal.is_completed ? <Check size={16} /> : (i + 1)}
                              </button>
                              <div className="flex-1">
                                <p className={`font-black text-sm ${meal.is_completed ? 'line-through text-gray-400' : ''}`}>{meal.name}</p>
                                <div className="flex gap-2 text-[10px]">
                                  <span className="text-orange-500">{meal.calories} سعرة</span>
                                  <span className="text-red-500">{meal.protein}غ بروتين</span>
                                </div>
                              </div>
                              <button
                                onClick={() => deleteMealMutation.mutate(meal.id)}
                                className="bg-red-500/20 text-red-500 p-2 rounded-xl"
                                data-testid={`button-delete-${meal.id}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
              <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                <Plus className="text-orange-500" size={20} />
                إضافة وجبة
              </h3>

              <div className="mb-4">
                <Label className="font-bold text-sm mb-2 block">إضافة سريعة</Label>
                <div className="flex flex-wrap gap-2">
                  {iraqiMeals.map((meal, i) => (
                    <button
                      key={i}
                      onClick={() => addIraqiMeal(meal)}
                      className="text-xs bg-gray-100 px-3 py-2 rounded-xl font-bold hover:bg-orange-500 hover:text-white transition-colors"
                    >
                      {meal.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 p-4 bg-gray-100 rounded-2xl">
                <div className="space-y-2">
                  <Label className="font-bold text-sm">نوع الوجبة</Label>
                  <Select value={newMeal.meal_type} onValueChange={(v) => setNewMeal({ ...newMeal, meal_type: v as keyof typeof MEAL_TYPES_AR })}>
                    <SelectTrigger className="rounded-xl h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(MEAL_TYPES_AR).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-sm">اسم الوجبة</Label>
                  <Input
                    placeholder="مثال: تمن ومرق"
                    value={newMeal.name}
                    onChange={(e) => setNewMeal({ ...newMeal, name: e.target.value })}
                    className="rounded-xl h-11"
                    data-testid="input-meal-name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="font-bold text-sm">السعرات</Label>
                    <Input
                      type="number"
                      value={newMeal.calories || ''}
                      onChange={(e) => setNewMeal({ ...newMeal, calories: parseInt(e.target.value) || 0 })}
                      className="rounded-xl h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold text-sm">البروتين</Label>
                    <Input
                      type="number"
                      value={newMeal.protein || ''}
                      onChange={(e) => setNewMeal({ ...newMeal, protein: parseInt(e.target.value) || 0 })}
                      className="rounded-xl h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold text-sm">الكارب</Label>
                    <Input
                      type="number"
                      value={newMeal.carbs || ''}
                      onChange={(e) => setNewMeal({ ...newMeal, carbs: parseInt(e.target.value) || 0 })}
                      className="rounded-xl h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold text-sm">الدهون</Label>
                    <Input
                      type="number"
                      value={newMeal.fats || ''}
                      onChange={(e) => setNewMeal({ ...newMeal, fats: parseInt(e.target.value) || 0 })}
                      className="rounded-xl h-11"
                    />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <Dialog open={isCalorieAssistantOpen} onOpenChange={setIsCalorieAssistantOpen}>
        <DialogContent className="rounded-[2rem] max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle className="font-black text-xl flex items-center gap-2">
              <Calculator className="text-indigo-500" />
              مساعد حساب السعرات
            </DialogTitle>
            <DialogDescription>اكتب اسم الوجبة وسيحسب السعرات والماكروز</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="relative">
              <Input
                placeholder="اكتب اسم الوجبة..."
                value={calorieQuery}
                onChange={(e) => setCalorieQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && searchCalories()}
                className="rounded-2xl h-14 pl-14"
                data-testid="input-calorie-query"
              />
              <button
                onClick={searchCalories}
                disabled={isSearchingCalories}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-indigo-500 text-white p-3 rounded-xl"
                data-testid="button-search-calories"
              >
                {isSearchingCalories ? <RefreshCw size={18} className="animate-spin" /> : <Send size={18} />}
              </button>
            </div>

            {calorieResult && (
              <div className="p-4 bg-indigo-500/10 rounded-2xl">
                <p className="font-black text-lg mb-3">{calorieResult.name}</p>
                <div className="grid grid-cols-4 gap-2 text-center mb-4">
                  <div>
                    <p className="text-xl font-black text-orange-500">{calorieResult.calories}</p>
                    <p className="text-[10px] text-gray-500">سعرة</p>
                  </div>
                  <div>
                    <p className="text-xl font-black text-red-500">{calorieResult.protein || 0}</p>
                    <p className="text-[10px] text-gray-500">بروتين</p>
                  </div>
                  <div>
                    <p className="text-xl font-black text-yellow-500">{calorieResult.carbs || 0}</p>
                    <p className="text-[10px] text-gray-500">كارب</p>
                  </div>
                  <div>
                    <p className="text-xl font-black text-blue-500">{calorieResult.fats || 0}</p>
                    <p className="text-[10px] text-gray-500">دهون</p>
                  </div>
                </div>
                <button
                  onClick={applyCalorieResult}
                  className="w-full bg-indigo-500 text-white py-3 rounded-xl font-black"
                  data-testid="button-apply-calories"
                >
                  استخدام هذه القيم
                </button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {selectedTrainee && (
        <div className="fixed bottom-6 left-6 right-6 max-w-md mx-auto">
          <button
            onClick={() => addMealMutation.mutate(newMeal)}
            disabled={addMealMutation.isPending || !newMeal.name}
            className="w-full bg-orange-500 text-white py-5 rounded-[2rem] font-black text-lg shadow-2xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            data-testid="button-add-meal"
          >
            <Plus size={24} />
            {addMealMutation.isPending ? 'جاري الإضافة...' : 'إضافة الوجبة'}
          </button>
        </div>
      )}

      <style>{`.no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }`}</style>
    </div>
  );
}
