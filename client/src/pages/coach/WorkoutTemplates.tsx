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
import { ArrowRight, Plus, Trash2, Copy, Dumbbell, Save, Youtube, X, User, Calendar } from 'lucide-react';
import { useLocation } from 'wouter';
import type { WorkoutTemplate, Trainee } from '@shared/types';
import { DAYS_AR } from '@shared/types';

interface Exercise {
  name: string;
  sets: number;
  reps: number;
  youtube_url?: string;
}

export default function WorkoutTemplates() {
  const { coachTheme } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isCreating, setIsCreating] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<WorkoutTemplate | null>(null);
  const [selectedTrainee, setSelectedTrainee] = useState('');
  const [selectedDay, setSelectedDay] = useState(0);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    exercises: [] as Exercise[]
  });
  const [newExercise, setNewExercise] = useState({ name: '', sets: 3, reps: 10, youtube_url: '' });

  const { data: templates = [], isLoading } = useQuery<WorkoutTemplate[]>({
    queryKey: ['/api/coach/workout-templates']
  });

  const { data: trainees = [] } = useQuery<Trainee[]>({
    queryKey: ['/api/coach/trainees']
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof newTemplate) => {
      return apiRequest('POST', '/api/coach/workout-templates', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/workout-templates'] });
      setIsCreating(false);
      setNewTemplate({ name: '', description: '', exercises: [] });
      toast({ title: 'تمام!', description: 'تم حفظ القالب' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest('DELETE', `/api/coach/workout-templates/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/workout-templates'] });
      toast({ title: 'تم!', description: 'تم حذف القالب' });
    }
  });

  const applyTemplateMutation = useMutation({
    mutationFn: async (data: { templateId: string; traineeId: string; dayOfWeek: number }) => {
      return apiRequest('POST', '/api/coach/workout-templates/apply', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coach/trainees'] });
      setIsApplying(false);
      setSelectedTemplate(null);
      setSelectedTrainee('');
      toast({ title: 'تمام!', description: 'تم تطبيق القالب على المتدرب' });
    },
    onError: () => {
      toast({ title: 'خطأ', description: 'فشل تطبيق القالب', variant: 'destructive' });
    }
  });

  const handleApplyTemplate = (template: WorkoutTemplate) => {
    setSelectedTemplate(template);
    setIsApplying(true);
  };

  const confirmApplyTemplate = () => {
    if (!selectedTemplate || !selectedTrainee) {
      toast({ title: 'خطأ', description: 'اختر متدرب أولاً', variant: 'destructive' });
      return;
    }
    applyTemplateMutation.mutate({
      templateId: selectedTemplate.id,
      traineeId: selectedTrainee,
      dayOfWeek: selectedDay
    });
  };

  const addExercise = () => {
    if (!newExercise.name) return;
    setNewTemplate({
      ...newTemplate,
      exercises: [...newTemplate.exercises, { ...newExercise }]
    });
    setNewExercise({ name: '', sets: 3, reps: 10, youtube_url: '' });
  };

  const removeExercise = (index: number) => {
    setNewTemplate({
      ...newTemplate,
      exercises: newTemplate.exercises.filter((_, i) => i !== index)
    });
  };

  const addQuickExercise = (exercise: { name: string; sets: number; reps: number }) => {
    setNewTemplate({
      ...newTemplate,
      exercises: [...newTemplate.exercises, { ...exercise, youtube_url: '' }]
    });
  };

  const handleSaveTemplate = () => {
    if (!newTemplate.name || newTemplate.exercises.length === 0) {
      toast({
        title: 'خطأ',
        description: 'ادخل اسم القالب وأضف تمرين واحد على الأقل',
        variant: 'destructive'
      });
      return;
    }
    createMutation.mutate(newTemplate);
  };

  const cardClass = 'bg-white border-gray-200 shadow-sm';

  const commonExercises = [
    { name: 'بنش برس', sets: 4, reps: 10 },
    { name: 'سكوات', sets: 4, reps: 12 },
    { name: 'ديدليفت', sets: 3, reps: 8 },
    { name: 'شولدر برس', sets: 4, reps: 10 },
    { name: 'بايسبس كيرل', sets: 3, reps: 12 },
    { name: 'ترايسبس بوش داون', sets: 3, reps: 12 },
    { name: 'لات بول داون', sets: 4, reps: 10 },
    { name: 'ليج برس', sets: 4, reps: 12 },
    { name: 'كابل كروس', sets: 3, reps: 15 },
    { name: 'دمبل فلاي', sets: 3, reps: 12 },
    { name: 'ليج كيرل', sets: 3, reps: 12 },
    { name: 'ليج اكستنشن', sets: 3, reps: 12 },
    { name: 'كالف رايز', sets: 4, reps: 15 },
    { name: 'بلانك', sets: 3, reps: 60 },
    { name: 'كرنش', sets: 3, reps: 20 },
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
              <h1 className="font-black text-xl">قوالب التمارين</h1>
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
            <Dumbbell className="h-16 w-16 mx-auto mb-4 text-gray-400 opacity-50" />
            <p className="text-gray-500 font-bold">لا يوجد قوالب</p>
            <p className="text-xs text-gray-400 mt-1">اضغط + لإنشاء قالب جديد</p>
          </div>
        ) : (
          <div className="space-y-4">
            {templates.map((template) => (
              <div key={template.id} className={`${cardClass} p-5 rounded-[2.5rem] border`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-yellow-400 text-black w-12 h-12 rounded-2xl flex items-center justify-center">
                      <Dumbbell size={24} />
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
                
                {template.exercises && Array.isArray(template.exercises) && (
                  <div className="space-y-2">
                    {(template.exercises as Exercise[]).slice(0, 3).map((ex, i) => (
                      <div key={i} className="flex items-center gap-3 p-2 bg-gray-100 rounded-xl">
                        <span className="bg-yellow-400/20 text-yellow-600 w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black">
                          {i + 1}
                        </span>
                        <span className="text-sm font-bold">{ex.name}</span>
                        <span className="text-[10px] text-gray-500">{ex.sets}×{ex.reps}</span>
                      </div>
                    ))}
                    {(template.exercises as Exercise[]).length > 3 && (
                      <p className="text-xs text-gray-500 text-center">+{(template.exercises as Exercise[]).length - 3} تمارين أخرى</p>
                    )}
                  </div>
                )}

                <button
                  onClick={() => handleApplyTemplate(template)}
                  className="w-full mt-4 bg-gray-100 py-3 rounded-2xl font-black text-sm flex items-center justify-center gap-2 hover:bg-yellow-400 hover:text-black transition-colors"
                  data-testid={`button-apply-${template.id}`}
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
            <DialogTitle className="font-black text-xl">إنشاء قالب تمارين</DialogTitle>
            <DialogDescription>أنشئ قالب يمكنك تطبيقه على أي متدرب بسرعة</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="font-bold">اسم القالب</Label>
              <Input
                placeholder="مثال: برنامج تضخيم - صدر"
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
                {commonExercises.map((ex, i) => (
                  <button
                    key={i}
                    onClick={() => addQuickExercise(ex)}
                    className="text-xs bg-gray-100 px-3 py-2 rounded-xl font-bold hover:bg-yellow-400 hover:text-black transition-colors"
                  >
                    {ex.name}
                  </button>
                ))}
              </div>
            </div>

            {newTemplate.exercises.length > 0 && (
              <div className="space-y-2">
                <Label className="font-bold">التمارين المضافة ({newTemplate.exercises.length})</Label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {newTemplate.exercises.map((ex, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-gray-100 rounded-xl">
                      <span className="bg-yellow-400 text-black w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black">
                        {i + 1}
                      </span>
                      <span className="flex-1 font-bold text-sm">{ex.name}</span>
                      <span className="text-xs text-gray-500">{ex.sets}×{ex.reps}</span>
                      <button onClick={() => removeExercise(i)} className="text-red-500">
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2 p-4 bg-gray-100 rounded-2xl">
              <Label className="font-bold text-sm">أو أضف تمرين مخصص</Label>
              <div className="grid grid-cols-3 gap-2">
                <Input
                  placeholder="اسم التمرين"
                  value={newExercise.name}
                  onChange={(e) => setNewExercise({ ...newExercise, name: e.target.value })}
                  className="col-span-3 rounded-xl h-10"
                  data-testid="input-exercise-name"
                />
                <Input
                  type="number"
                  placeholder="جولات"
                  value={newExercise.sets}
                  onChange={(e) => setNewExercise({ ...newExercise, sets: parseInt(e.target.value) || 0 })}
                  className="rounded-xl h-10"
                />
                <Input
                  type="number"
                  placeholder="تكرار"
                  value={newExercise.reps}
                  onChange={(e) => setNewExercise({ ...newExercise, reps: parseInt(e.target.value) || 0 })}
                  className="rounded-xl h-10"
                />
                <button
                  onClick={addExercise}
                  className="bg-yellow-400 text-black rounded-xl font-black flex items-center justify-center gap-1"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <button
              onClick={handleSaveTemplate}
              disabled={createMutation.isPending}
              className="w-full bg-yellow-400 text-black py-4 rounded-2xl font-black flex items-center justify-center gap-2"
              data-testid="button-save-template"
            >
              <Save size={18} />
              {createMutation.isPending ? 'جاري الحفظ...' : 'حفظ القالب'}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isApplying} onOpenChange={setIsApplying}>
        <DialogContent className="rounded-[2rem] max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="font-black text-xl">تطبيق القالب</DialogTitle>
            <DialogDescription>اختر المتدرب واليوم لتطبيق هذا القالب</DialogDescription>
          </DialogHeader>
          
          {selectedTemplate && (
            <div className="space-y-4">
              <div className="p-4 bg-yellow-50 rounded-2xl border border-yellow-200">
                <div className="flex items-center gap-3">
                  <div className="bg-yellow-400 text-black w-10 h-10 rounded-xl flex items-center justify-center">
                    <Dumbbell size={20} />
                  </div>
                  <div>
                    <h3 className="font-black">{selectedTemplate.name}</h3>
                    <p className="text-xs text-gray-500">
                      {selectedTemplate.exercises ? (selectedTemplate.exercises as Exercise[]).length : 0} تمرين
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="font-bold flex items-center gap-2">
                  <User size={16} />
                  اختر المتدرب
                </Label>
                <Select value={selectedTrainee} onValueChange={setSelectedTrainee}>
                  <SelectTrigger className="rounded-2xl h-12" data-testid="select-trainee">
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

              <div className="space-y-2">
                <Label className="font-bold flex items-center gap-2">
                  <Calendar size={16} />
                  اختر اليوم
                </Label>
                <Select value={String(selectedDay)} onValueChange={(v) => setSelectedDay(Number(v))}>
                  <SelectTrigger className="rounded-2xl h-12" data-testid="select-day">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS_AR.map((day, index) => (
                      <SelectItem key={index} value={String(index)}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <button
                onClick={confirmApplyTemplate}
                disabled={applyTemplateMutation.isPending || !selectedTrainee}
                className="w-full bg-yellow-400 text-black py-4 rounded-2xl font-black flex items-center justify-center gap-2 disabled:opacity-50"
                data-testid="button-confirm-apply"
              >
                <Copy size={18} />
                {applyTemplateMutation.isPending ? 'جاري التطبيق...' : 'تطبيق القالب'}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <div className="fixed bottom-6 left-6 right-6 max-w-md mx-auto">
        <button
          onClick={() => setIsCreating(true)}
          className="w-full bg-yellow-400 text-black py-5 rounded-[2rem] font-black text-lg shadow-2xl flex items-center justify-center gap-2 active:scale-95 transition-all"
          data-testid="button-create-template"
        >
          <Plus size={24} />
          إنشاء قالب جديد
        </button>
      </div>
    </div>
  );
}
