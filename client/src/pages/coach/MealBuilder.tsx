import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight, Plus, Trash2, Utensils, Flame, Send, Calculator, Calendar, User, Zap, Beef, Wheat, Droplet } from 'lucide-react';
import { useLocation } from 'wouter';
import { MEAL_TYPES_AR, DAYS_AR } from '@shared/types';
import type { Meal } from '@shared/types';

export default function MealBuilder() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const params = new URLSearchParams(window.location.search);
  const traineeFromUrl = params.get('trainee');
  
  const [selectedTrainee, setSelectedTrainee] = useState<string>(traineeFromUrl || '');
  const [selectedDay, setSelectedDay] = useState<number>(new Date().getDay());
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isCalorieAssistantOpen, setIsCalorieAssistantOpen] = useState(false);
  const [calorieQuery, setCalorieQuery] = useState('');
  const [isSearchingCalories, setIsSearchingCalories] = useState(false);
  const [calorieResult, setCalorieResult] = useState<any>(null);
  
  const [newMeal, setNewMeal] = useState({
    meal_type: 'lunch' as keyof typeof MEAL_TYPES_AR,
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
      queryClient.invalidateQueries({ queryKey: [`/api/coach/trainee/${selectedTrainee}/meals`] });
      queryClient.invalidateQueries({ queryKey: [`/api/trainee/meals/week`] });
      queryClient.invalidateQueries({ queryKey: [`/api/trainee/meals/today`] });
      setNewMeal({
        meal_type: 'lunch',
        name: '',
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
        ingredients: '',
        alternative_name: '',
        alternative_calories: 0
      });
      setIsAddDialogOpen(false);
      toast({ title: 'تم بنجاح', description: 'تم إضافة الوجبة' });
    },
    onError: () => {
      toast({ title: 'خطأ', description: 'فشل إضافة الوجبة', variant: 'destructive' });
    }
  });

  const deleteMealMutation = useMutation({
    mutationFn: async (mealId: string) => {
      return apiRequest('DELETE', `/api/coach/meals/${mealId}`);
    },
    onSuccess: () => {
      refetchMeals();
      queryClient.invalidateQueries({ queryKey: [`/api/coach/trainee/${selectedTrainee}/meals`] });
      queryClient.invalidateQueries({ queryKey: [`/api/trainee/meals/week`] });
      queryClient.invalidateQueries({ queryKey: [`/api/trainee/meals/today`] });
      toast({ title: 'تم', description: 'تم حذف الوجبة' });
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
      toast({ title: 'تم', description: 'تم تعبئة بيانات الوجبة' });
    }
  };

  const handleAddMeal = () => {
    if (!newMeal.name.trim()) {
      toast({ title: 'خطأ', description: 'ادخل اسم الوجبة', variant: 'destructive' });
      return;
    }
    if (!selectedTrainee) {
      toast({ title: 'خطأ', description: 'اختر المتدرب أولاً', variant: 'destructive' });
      return;
    }
    addMealMutation.mutate(newMeal);
  };

  const iraqiMeals = [
    { name: 'تمن ومرق باميا', calories: 650, protein: 35, carbs: 80, fats: 18, icon: '🍛' },
    { name: 'كباب عراقي', calories: 580, protein: 40, carbs: 45, fats: 25, icon: '🍢' },
    { name: 'تشريب لحم', calories: 720, protein: 45, carbs: 65, fats: 28, icon: '🥘' },
    { name: 'دولمة', calories: 480, protein: 18, carbs: 55, fats: 20, icon: '🌿' },
    { name: 'فاصوليا حمرة', calories: 550, protein: 22, carbs: 85, fats: 10, icon: '🫘' },
    { name: 'شوربة عدس', calories: 320, protein: 18, carbs: 48, fats: 6, icon: '🥣' },
  ];

  const addQuickMeal = (meal: typeof iraqiMeals[0]) => {
    if (!selectedTrainee) {
      toast({ title: 'خطأ', description: 'اختر المتدرب أولاً', variant: 'destructive' });
      return;
    }
    addMealMutation.mutate({
      meal_type: 'lunch',
      name: meal.name,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fats: meal.fats,
      ingredients: '',
      alternative_name: '',
      alternative_calories: 0
    });
  };

  const selectedTraineeName = trainees.find(t => t.id === selectedTrainee)?.name || '';
  const mealsByDay = meals.filter(m => Number(m.day_of_week) === selectedDay);
  const totalCalories = mealsByDay.reduce((sum, m) => sum + (m.calories || 0), 0);
  const totalProtein = mealsByDay.reduce((sum, m) => sum + (m.protein || 0), 0);
  const totalCarbs = mealsByDay.reduce((sum, m) => sum + (m.carbs || 0), 0);
  const totalFats = mealsByDay.reduce((sum, m) => sum + (m.fats || 0), 0);

  const mealsByType = {
    breakfast: mealsByDay.filter(m => m.meal_type === 'breakfast'),
    lunch: mealsByDay.filter(m => m.meal_type === 'lunch'),
    dinner: mealsByDay.filter(m => m.meal_type === 'dinner'),
    snack: mealsByDay.filter(m => m.meal_type === 'snack')
  };

  const mealTypeColors = {
    breakfast: 'from-amber-400 to-orange-500',
    lunch: 'from-green-400 to-emerald-500',
    dinner: 'from-purple-400 to-indigo-500',
    snack: 'from-pink-400 to-rose-500'
  };

  return (
    <div className="min-h-screen font-sans bg-gray-50 text-gray-900" dir="rtl">
      {/* Gradient Header */}
      <header className="bg-gradient-to-l from-orange-400 via-orange-500 to-red-500">
        <div className="max-w-lg mx-auto px-4 py-5">
          <div className="flex items-center justify-between mb-4">
            <button 
              onClick={() => traineeFromUrl ? setLocation(`/coach/trainee/${traineeFromUrl}`) : setLocation('/coach')} 
              className="bg-white/20 backdrop-blur-sm p-2 rounded-xl"
            >
              <ArrowRight className="text-white" size={20} />
            </button>
            <button 
              onClick={() => setIsCalorieAssistantOpen(true)}
              className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl flex items-center gap-2"
            >
              <Calculator className="text-white" size={18} />
              <span className="text-white text-sm font-bold">حساب السعرات</span>
            </button>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg">
              <Utensils className="text-orange-500" size={32} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white">صانع الوجبات</h1>
              <p className="text-white/80 text-sm font-bold">
                {selectedTraineeName ? `إنشاء وجبات ${selectedTraineeName}` : 'اختر المتدرب للبدء'}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 -mt-4 pb-32">
        {/* Trainee Selection Card */}
        <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm mb-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-red-500 rounded-xl flex items-center justify-center">
              <User className="text-white" size={20} />
            </div>
            <div>
              <p className="font-black">اختيار المتدرب</p>
              <p className="text-xs text-gray-500">حدد المتدرب لإضافة وجباته</p>
            </div>
          </div>
          <Select value={selectedTrainee} onValueChange={setSelectedTrainee}>
            <SelectTrigger className="rounded-xl h-12 text-base border-gray-200">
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
            {/* Day Selector */}
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-3 px-1">
                <Calendar className="text-orange-500" size={18} />
                <span className="font-black text-sm">اختر اليوم</span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
                {DAYS_AR.map((day, index) => {
                  const dayMeals = meals.filter(m => Number(m.day_of_week) === index);
                  return (
                    <button
                      key={index}
                      onClick={() => setSelectedDay(index)}
                      className={`flex-shrink-0 px-4 py-3 rounded-2xl font-bold text-sm transition-all relative ${
                        selectedDay === index
                          ? 'bg-gradient-to-br from-orange-400 to-red-500 text-white shadow-lg'
                          : 'bg-white border border-gray-200 text-gray-700'
                      }`}
                    >
                      {day}
                      {selectedDay === index && dayMeals.length > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-white text-orange-500 text-xs rounded-full flex items-center justify-center font-black">
                          {dayMeals.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Macros Summary */}
            <div className="bg-white rounded-3xl p-4 border border-gray-200 shadow-sm mb-4">
              <div className="grid grid-cols-4 gap-2">
                <div className="text-center p-3 bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl">
                  <Flame className="mx-auto text-orange-500 mb-1" size={20} />
                  <p className="text-xl font-black text-orange-600">{totalCalories}</p>
                  <p className="text-[10px] text-gray-500 font-bold">سعرة</p>
                </div>
                <div className="text-center p-3 bg-gradient-to-br from-red-50 to-pink-50 rounded-2xl">
                  <Beef className="mx-auto text-red-500 mb-1" size={20} />
                  <p className="text-xl font-black text-red-600">{totalProtein}g</p>
                  <p className="text-[10px] text-gray-500 font-bold">بروتين</p>
                </div>
                <div className="text-center p-3 bg-gradient-to-br from-yellow-50 to-amber-50 rounded-2xl">
                  <Wheat className="mx-auto text-yellow-600 mb-1" size={20} />
                  <p className="text-xl font-black text-yellow-600">{totalCarbs}g</p>
                  <p className="text-[10px] text-gray-500 font-bold">كارب</p>
                </div>
                <div className="text-center p-3 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl">
                  <Droplet className="mx-auto text-blue-500 mb-1" size={20} />
                  <p className="text-xl font-black text-blue-600">{totalFats}g</p>
                  <p className="text-[10px] text-gray-500 font-bold">دهون</p>
                </div>
              </div>
            </div>

            {/* Meals by Type */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm mb-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Utensils className="text-orange-500" size={20} />
                  <span className="font-black text-lg">وجبات {DAYS_AR[selectedDay]}</span>
                </div>
                <span className="text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                  {mealsByDay.length} وجبة
                </span>
              </div>
              
              {mealsByDay.length === 0 ? (
                <div className="text-center py-10">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Utensils className="text-gray-300" size={40} />
                  </div>
                  <p className="text-gray-500 font-bold mb-2">لا يوجد وجبات لهذا اليوم</p>
                  <p className="text-gray-400 text-sm">اضغط على الزر أدناه لإضافة وجبة</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(mealsByType).map(([type, typeMeals]) => {
                    if (typeMeals.length === 0) return null;
                    return (
                      <div key={type}>
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${mealTypeColors[type as keyof typeof mealTypeColors]}`}></div>
                          <span className="text-sm font-bold text-gray-600">{MEAL_TYPES_AR[type as keyof typeof MEAL_TYPES_AR]}</span>
                        </div>
                        <div className="space-y-2">
                          {typeMeals.map((meal) => (
                            <div 
                              key={meal.id} 
                              className="flex items-center gap-3 p-4 bg-gradient-to-l from-gray-50 to-white rounded-2xl border border-gray-100"
                            >
                              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${mealTypeColors[type as keyof typeof mealTypeColors]} flex items-center justify-center`}>
                                <Utensils className="text-white" size={18} />
                              </div>
                              <div className="flex-1">
                                <p className="font-black">{meal.name}</p>
                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                  <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-lg font-bold">
                                    {meal.calories} سعرة
                                  </span>
                                  <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-lg font-bold">
                                    {meal.protein}g بروتين
                                  </span>
                                </div>
                              </div>
                              <button
                                onClick={() => deleteMealMutation.mutate(meal.id)}
                                className="bg-red-50 text-red-500 p-2.5 rounded-xl hover:bg-red-100 transition-colors"
                              >
                                <Trash2 size={18} />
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

            {/* Quick Add Section */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm mb-4">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="text-orange-500" size={20} />
                <span className="font-black text-lg">وجبات عراقية سريعة</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {iraqiMeals.map((meal, i) => (
                  <button
                    key={i}
                    onClick={() => addQuickMeal(meal)}
                    disabled={addMealMutation.isPending}
                    className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl font-bold text-sm hover:bg-orange-50 hover:border-orange-400 border border-transparent transition-all active:scale-95"
                  >
                    <span className="text-lg">{meal.icon}</span>
                    <div className="text-right">
                      <span className="block">{meal.name}</span>
                      <span className="text-[10px] text-gray-400">{meal.calories} سعرة</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add Meal Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="rounded-3xl bg-white max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-black text-xl flex items-center gap-2">
              <Plus className="text-orange-500" />
              إضافة وجبة جديدة
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label className="font-bold">نوع الوجبة</Label>
              <Select value={newMeal.meal_type} onValueChange={(v) => setNewMeal({ ...newMeal, meal_type: v as keyof typeof MEAL_TYPES_AR })}>
                <SelectTrigger className="rounded-xl h-12">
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
              <Label className="font-bold">اسم الوجبة</Label>
              <Input
                placeholder="مثال: تمن ومرق"
                value={newMeal.name}
                onChange={(e) => setNewMeal({ ...newMeal, name: e.target.value })}
                className="rounded-xl h-12"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="font-bold">السعرات</Label>
                <Input
                  type="number"
                  value={newMeal.calories || ''}
                  onChange={(e) => setNewMeal({ ...newMeal, calories: parseInt(e.target.value) || 0 })}
                  className="rounded-xl h-12"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">البروتين</Label>
                <Input
                  type="number"
                  value={newMeal.protein || ''}
                  onChange={(e) => setNewMeal({ ...newMeal, protein: parseInt(e.target.value) || 0 })}
                  className="rounded-xl h-12"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">الكارب</Label>
                <Input
                  type="number"
                  value={newMeal.carbs || ''}
                  onChange={(e) => setNewMeal({ ...newMeal, carbs: parseInt(e.target.value) || 0 })}
                  className="rounded-xl h-12"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">الدهون</Label>
                <Input
                  type="number"
                  value={newMeal.fats || ''}
                  onChange={(e) => setNewMeal({ ...newMeal, fats: parseInt(e.target.value) || 0 })}
                  className="rounded-xl h-12"
                />
              </div>
            </div>
            
            <button
              onClick={handleAddMeal}
              disabled={addMealMutation.isPending || !newMeal.name}
              className="w-full bg-gradient-to-l from-orange-400 to-red-500 text-white py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            >
              {addMealMutation.isPending ? 'جاري الإضافة...' : 'إضافة الوجبة'}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Calorie Assistant Dialog */}
      <Dialog open={isCalorieAssistantOpen} onOpenChange={setIsCalorieAssistantOpen}>
        <DialogContent className="rounded-3xl max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle className="font-black text-xl flex items-center gap-2">
              <Calculator className="text-indigo-500" />
              مساعد حساب السعرات
            </DialogTitle>
            <DialogDescription>اكتب اسم الوجبة وسيحسب السعرات والماكروز بالذكاء الاصطناعي</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div className="relative">
              <Input
                placeholder="مثال: صدر دجاج مشوي 200 جرام..."
                value={calorieQuery}
                onChange={(e) => setCalorieQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && searchCalories()}
                className="rounded-2xl h-14 pl-14"
              />
              <button
                onClick={searchCalories}
                disabled={isSearchingCalories || !calorieQuery.trim()}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-indigo-500 text-white p-3 rounded-xl disabled:opacity-50"
              >
                {isSearchingCalories ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </div>

            {calorieResult && (
              <div className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100">
                <p className="font-black text-lg mb-3 text-center">{calorieResult.name}</p>
                <div className="grid grid-cols-4 gap-2 text-center mb-4">
                  <div className="bg-white p-2 rounded-xl">
                    <p className="text-xl font-black text-orange-500">{calorieResult.calories}</p>
                    <p className="text-[10px] text-gray-500">سعرة</p>
                  </div>
                  <div className="bg-white p-2 rounded-xl">
                    <p className="text-xl font-black text-red-500">{calorieResult.protein || 0}</p>
                    <p className="text-[10px] text-gray-500">بروتين</p>
                  </div>
                  <div className="bg-white p-2 rounded-xl">
                    <p className="text-xl font-black text-yellow-500">{calorieResult.carbs || 0}</p>
                    <p className="text-[10px] text-gray-500">كارب</p>
                  </div>
                  <div className="bg-white p-2 rounded-xl">
                    <p className="text-xl font-black text-blue-500">{calorieResult.fats || 0}</p>
                    <p className="text-[10px] text-gray-500">دهون</p>
                  </div>
                </div>
                <button
                  onClick={applyCalorieResult}
                  className="w-full bg-indigo-500 text-white py-3 rounded-xl font-black"
                >
                  استخدام هذه القيم
                </button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Fixed Bottom Button */}
      {selectedTrainee && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
          <div className="max-w-lg mx-auto">
            <button
              onClick={() => setIsAddDialogOpen(true)}
              className="w-full bg-gradient-to-l from-orange-400 to-red-500 text-white py-4 rounded-2xl font-black text-lg shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <Plus size={24} />
              إضافة وجبة جديدة
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
