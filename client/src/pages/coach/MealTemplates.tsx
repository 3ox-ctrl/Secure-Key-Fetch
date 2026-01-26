import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight, Plus, Trash2, Copy, Utensils, Save, X, Flame } from 'lucide-react';
import { useLocation } from 'wouter';
import { MEAL_TYPES_AR } from '@shared/types';
import type { MealTemplate } from '@shared/types';

interface MealItem {
  name: string;
  meal_type: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export default function MealTemplates() {
  const { coachTheme } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isCreating, setIsCreating] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    meals: [] as MealItem[]
  });
  const [newMeal, setNewMeal] = useState<MealItem>({ 
    name: '', 
    meal_type: 'lunch', 
    calories: 0, 
    protein: 0, 
    carbs: 0, 
    fats: 0 
  });

  const { data: templates = [], isLoading } = useQuery<MealTemplate[]>({
    queryKey: ['/api/coach/meal-templates']
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof newTemplate) => {
      return apiRequest('POST', '/api/coach/meal-templates', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/meal-templates'] });
      setIsCreating(false);
      setNewTemplate({ name: '', description: '', meals: [] });
      toast({ title: 'تمام!', description: 'تم حفظ القالب' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest('DELETE', `/api/coach/meal-templates/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/meal-templates'] });
      toast({ title: 'تم!', description: 'تم حذف القالب' });
    }
  });

  const addMeal = () => {
    if (!newMeal.name) return;
    setNewTemplate({
      ...newTemplate,
      meals: [...newTemplate.meals, { ...newMeal }]
    });
    setNewMeal({ name: '', meal_type: 'lunch', calories: 0, protein: 0, carbs: 0, fats: 0 });
  };

  const removeMeal = (index: number) => {
    setNewTemplate({
      ...newTemplate,
      meals: newTemplate.meals.filter((_, i) => i !== index)
    });
  };

  const addQuickMeal = (meal: MealItem) => {
    setNewTemplate({
      ...newTemplate,
      meals: [...newTemplate.meals, { ...meal }]
    });
  };

  const handleSaveTemplate = () => {
    if (!newTemplate.name || newTemplate.meals.length === 0) {
      toast({
        title: 'خطأ',
        description: 'ادخل اسم القالب وأضف وجبة واحدة على الأقل',
        variant: 'destructive'
      });
      return;
    }
    createMutation.mutate(newTemplate);
  };

  const cardClass = 'bg-white border-gray-200 shadow-sm';

  const iraqiMeals: MealItem[] = [
    { name: 'تمن ومرق باميا', meal_type: 'lunch', calories: 650, protein: 35, carbs: 80, fats: 18 },
    { name: 'كباب عراقي', meal_type: 'lunch', calories: 580, protein: 40, carbs: 45, fats: 25 },
    { name: 'تشريب لحم', meal_type: 'lunch', calories: 720, protein: 45, carbs: 65, fats: 28 },
    { name: 'دولمة عراقية', meal_type: 'lunch', calories: 480, protein: 18, carbs: 55, fats: 20 },
    { name: 'فاصوليا حمرة', meal_type: 'lunch', calories: 550, protein: 22, carbs: 85, fats: 10 },
    { name: 'شوربة عدس', meal_type: 'dinner', calories: 320, protein: 18, carbs: 48, fats: 6 },
    { name: 'بيض مسلوق', meal_type: 'breakfast', calories: 155, protein: 13, carbs: 1, fats: 11 },
    { name: 'شوفان بالحليب', meal_type: 'breakfast', calories: 280, protein: 12, carbs: 45, fats: 6 },
    { name: 'صدر دجاج مشوي', meal_type: 'lunch', calories: 165, protein: 31, carbs: 0, fats: 4 },
    { name: 'سلطة خضار', meal_type: 'snack', calories: 85, protein: 2, carbs: 12, fats: 4 },
    { name: 'زبادي يوناني', meal_type: 'snack', calories: 130, protein: 17, carbs: 6, fats: 4 },
    { name: 'موز', meal_type: 'snack', calories: 105, protein: 1, carbs: 27, fats: 0 },
  ];

  const getTotalCalories = (meals: MealItem[]) => {
    return meals.reduce((sum, m) => sum + (m.calories || 0), 0);
  };

  const getTotalProtein = (meals: MealItem[]) => {
    return meals.reduce((sum, m) => sum + (m.protein || 0), 0);
  };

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
              <h1 className="font-black text-xl">قوالب الوجبات</h1>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">إنشاء وإدارة القوالب</p>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`${cardClass} h-32 rounded-[2.5rem] border animate-pulse`} />
            ))}
          </div>
        ) : templates.length === 0 ? (
          <div className={`${cardClass} p-12 rounded-[2.5rem] border text-center`}>
            <Utensils className="h-16 w-16 mx-auto mb-4 text-gray-400 opacity-50" />
            <p className="text-gray-500 font-bold">لا يوجد قوالب</p>
            <p className="text-xs text-gray-400 mt-1">اضغط + لإنشاء قالب جديد</p>
          </div>
        ) : (
          <div className="space-y-4">
            {templates.map((template) => (
              <div key={template.id} className={`${cardClass} p-5 rounded-[2.5rem] border`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-orange-500 text-white w-12 h-12 rounded-2xl flex items-center justify-center">
                      <Utensils size={24} />
                    </div>
                    <div>
                      <h3 className="font-black text-lg">{template.name}</h3>
                      {template.description && (
                        <p className="text-xs text-gray-500">{template.description}</p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteMutation.mutate(template.id)}
                    className="bg-red-500/20 text-red-500 p-2.5 rounded-xl"
                    data-testid={`button-delete-${template.id}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                
                {template.meals && Array.isArray(template.meals) && (
                  <>
                    <div className="flex items-center gap-4 mb-3">
                      <Badge className="bg-orange-500/20 text-orange-600 rounded-xl px-3 py-1">
                        <Flame size={12} className="ml-1" />
                        {getTotalCalories(template.meals as MealItem[])} سعرة
                      </Badge>
                      <Badge className="bg-red-500/20 text-red-600 rounded-xl px-3 py-1">
                        {getTotalProtein(template.meals as MealItem[])}غ بروتين
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      {(template.meals as MealItem[]).slice(0, 3).map((meal, i) => (
                        <div key={i} className="flex items-center gap-3 p-2 bg-gray-100 rounded-xl">
                          <span className="bg-orange-500/20 text-orange-600 w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black">
                            {i + 1}
                          </span>
                          <span className="text-sm font-bold flex-1">{meal.name}</span>
                          <span className="text-[10px] text-gray-500">{meal.calories} سعرة</span>
                        </div>
                      ))}
                      {(template.meals as MealItem[]).length > 3 && (
                        <p className="text-xs text-gray-500 text-center">+{(template.meals as MealItem[]).length - 3} وجبات أخرى</p>
                      )}
                    </div>
                  </>
                )}

                <button
                  className="w-full mt-4 bg-gray-100 py-3 rounded-2xl font-black text-sm flex items-center justify-center gap-2"
                  data-testid={`button-copy-${template.id}`}
                >
                  <Copy size={16} />
                  تطبيق على متدرب
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent className="rounded-[2rem] max-w-lg max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="font-black text-xl">إنشاء قالب وجبات</DialogTitle>
            <DialogDescription>أنشئ قالب يمكنك تطبيقه على أي متدرب بسرعة</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="font-bold">اسم القالب</Label>
              <Input
                placeholder="مثال: خطة تضخيم - 2500 سعرة"
                value={newTemplate.name}
                onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                className="rounded-2xl h-12"
                data-testid="input-template-name"
              />
            </div>
            
            <div className="space-y-2">
              <Label className="font-bold">الوصف (اختياري)</Label>
              <Textarea
                placeholder="وصف مختصر للقالب..."
                value={newTemplate.description}
                onChange={(e) => setNewTemplate({ ...newTemplate, description: e.target.value })}
                className="rounded-2xl"
              />
            </div>

            <div className="space-y-2">
              <Label className="font-bold">إضافة سريعة</Label>
              <div className="flex flex-wrap gap-2">
                {iraqiMeals.map((meal, i) => (
                  <button
                    key={i}
                    onClick={() => addQuickMeal(meal)}
                    className="text-xs bg-gray-100 px-3 py-2 rounded-xl font-bold hover:bg-orange-500 hover:text-white transition-colors"
                  >
                    {meal.name}
                  </button>
                ))}
              </div>
            </div>

            {newTemplate.meals.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="font-bold">الوجبات المضافة ({newTemplate.meals.length})</Label>
                  <div className="flex gap-2">
                    <Badge className="bg-orange-500/20 text-orange-600 rounded-lg px-2 py-1 text-xs">
                      {getTotalCalories(newTemplate.meals)} سعرة
                    </Badge>
                    <Badge className="bg-red-500/20 text-red-600 rounded-lg px-2 py-1 text-xs">
                      {getTotalProtein(newTemplate.meals)}غ بروتين
                    </Badge>
                  </div>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {newTemplate.meals.map((meal, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-gray-100 rounded-xl">
                      <span className="bg-orange-500 text-white w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black">
                        {i + 1}
                      </span>
                      <span className="flex-1 font-bold text-sm">{meal.name}</span>
                      <span className="text-xs text-gray-500">{meal.calories} سعرة</span>
                      <button onClick={() => removeMeal(i)} className="text-red-500">
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3 p-4 bg-gray-100 rounded-2xl">
              <Label className="font-bold text-sm">أو أضف وجبة مخصصة</Label>
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="اسم الوجبة"
                    value={newMeal.name}
                    onChange={(e) => setNewMeal({ ...newMeal, name: e.target.value })}
                    className="col-span-2 rounded-xl h-10"
                    data-testid="input-meal-name"
                  />
                  <Select value={newMeal.meal_type} onValueChange={(v) => setNewMeal({ ...newMeal, meal_type: v })}>
                    <SelectTrigger className="rounded-xl h-10 col-span-2">
                      <SelectValue placeholder="نوع الوجبة" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(MEAL_TYPES_AR).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <Input
                    type="number"
                    placeholder="سعرات"
                    value={newMeal.calories || ''}
                    onChange={(e) => setNewMeal({ ...newMeal, calories: parseInt(e.target.value) || 0 })}
                    className="rounded-xl h-10"
                  />
                  <Input
                    type="number"
                    placeholder="بروتين"
                    value={newMeal.protein || ''}
                    onChange={(e) => setNewMeal({ ...newMeal, protein: parseInt(e.target.value) || 0 })}
                    className="rounded-xl h-10"
                  />
                  <Input
                    type="number"
                    placeholder="كارب"
                    value={newMeal.carbs || ''}
                    onChange={(e) => setNewMeal({ ...newMeal, carbs: parseInt(e.target.value) || 0 })}
                    className="rounded-xl h-10"
                  />
                  <Input
                    type="number"
                    placeholder="دهون"
                    value={newMeal.fats || ''}
                    onChange={(e) => setNewMeal({ ...newMeal, fats: parseInt(e.target.value) || 0 })}
                    className="rounded-xl h-10"
                  />
                </div>
                <button
                  onClick={addMeal}
                  className="w-full bg-orange-500 text-white rounded-xl h-10 font-black flex items-center justify-center gap-1"
                >
                  <Plus size={16} />
                  إضافة
                </button>
              </div>
            </div>

            <button
              onClick={handleSaveTemplate}
              disabled={createMutation.isPending}
              className="w-full bg-orange-500 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2"
              data-testid="button-save-template"
            >
              <Save size={18} />
              {createMutation.isPending ? 'جاري الحفظ...' : 'حفظ القالب'}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="fixed bottom-6 left-6 right-6 max-w-md mx-auto">
        <button
          onClick={() => setIsCreating(true)}
          className="w-full bg-orange-500 text-white py-5 rounded-[2rem] font-black text-lg shadow-2xl flex items-center justify-center gap-2 active:scale-95 transition-all"
          data-testid="button-create-template"
        >
          <Plus size={24} />
          إنشاء قالب جديد
        </button>
      </div>
    </div>
  );
}
