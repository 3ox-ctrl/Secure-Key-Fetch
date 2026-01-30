import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight, Plus, Trash2, Dumbbell, Youtube, GripVertical, User, Calendar, Zap } from 'lucide-react';
import { useLocation } from 'wouter';
import { DAYS_AR } from '@shared/types';
import type { Workout } from '@shared/types';

export default function WorkoutBuilder() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const params = new URLSearchParams(window.location.search);
  const traineeFromUrl = params.get('trainee');
  
  const [selectedTrainee, setSelectedTrainee] = useState<string>(traineeFromUrl || '');
  const [selectedDay, setSelectedDay] = useState<number>(new Date().getDay());
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  
  const [newWorkout, setNewWorkout] = useState({
    exercise_name: '',
    sets: 3,
    reps: 10,
    youtube_url: '',
    notes: ''
  });

  const { data: trainees = [] } = useQuery<any[]>({
    queryKey: ['/api/coach/trainees']
  });

  const { data: workouts = [], refetch: refetchWorkouts } = useQuery<Workout[]>({
    queryKey: [`/api/coach/workouts?trainee_id=${selectedTrainee}&day_of_week=${selectedDay}`],
    enabled: !!selectedTrainee
  });

  const addWorkoutMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest('POST', '/api/coach/workouts', {
        ...data,
        trainee_id: selectedTrainee,
        day_of_week: selectedDay
      });
    },
    onSuccess: () => {
      refetchWorkouts();
      queryClient.invalidateQueries({ queryKey: [`/api/coach/trainee/${selectedTrainee}/workouts`] });
      setNewWorkout({ exercise_name: '', sets: 3, reps: 10, youtube_url: '', notes: '' });
      setIsAddDialogOpen(false);
      toast({ title: 'تم بنجاح', description: 'تم إضافة التمرين' });
    },
    onError: () => {
      toast({ title: 'خطأ', description: 'فشل إضافة التمرين', variant: 'destructive' });
    }
  });

  const deleteWorkoutMutation = useMutation({
    mutationFn: async (workoutId: string) => {
      return apiRequest('DELETE', `/api/coach/workouts/${workoutId}`);
    },
    onSuccess: () => {
      refetchWorkouts();
      queryClient.invalidateQueries({ queryKey: [`/api/coach/trainee/${selectedTrainee}/workouts`] });
      toast({ title: 'تم', description: 'تم حذف التمرين' });
    }
  });

  const handleAddWorkout = () => {
    if (!newWorkout.exercise_name.trim()) {
      toast({ title: 'خطأ', description: 'ادخل اسم التمرين', variant: 'destructive' });
      return;
    }
    if (!selectedTrainee) {
      toast({ title: 'خطأ', description: 'اختر المتدرب أولاً', variant: 'destructive' });
      return;
    }
    addWorkoutMutation.mutate(newWorkout);
  };

  const addQuickExercise = (name: string) => {
    if (!selectedTrainee) {
      toast({ title: 'خطأ', description: 'اختر المتدرب أولاً', variant: 'destructive' });
      return;
    }
    addWorkoutMutation.mutate({ exercise_name: name, sets: 3, reps: 10, youtube_url: '', notes: '' });
  };

  const commonExercises = [
    { name: 'بنش برس', icon: '🏋️' },
    { name: 'سكوات', icon: '🦵' },
    { name: 'ديدليفت', icon: '💪' },
    { name: 'شولدر برس', icon: '🙆' },
    { name: 'بايسبس كيرل', icon: '💪' },
    { name: 'ترايسبس', icon: '🦾' },
    { name: 'لات بول داون', icon: '🔙' },
    { name: 'ليج برس', icon: '🦿' },
  ];

  const selectedTraineeName = trainees.find(t => t.id === selectedTrainee)?.name || '';

  return (
    <div className="min-h-screen font-sans bg-gray-50 text-gray-900" dir="rtl">
      {/* Gradient Header */}
      <header className="bg-gradient-to-l from-slate-800 via-slate-900 to-slate-900">
        <div className="max-w-lg mx-auto px-4 py-5">
          <div className="flex items-center justify-between mb-4">
            <button 
              onClick={() => traineeFromUrl ? setLocation(`/coach/trainee/${traineeFromUrl}`) : setLocation('/coach')} 
              className="bg-white/20 backdrop-blur-sm p-2 rounded-xl"
            >
              <ArrowRight className="text-white" size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className="bg-amber-500 backdrop-blur-sm px-3 py-1 rounded-full">
                <span className="text-slate-900 text-sm font-bold">{workouts.length} تمرين</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center shadow-lg">
              <Dumbbell className="text-slate-900" size={32} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white">صانع التمارين</h1>
              <p className="text-white/70 text-sm font-bold">
                {selectedTraineeName ? `إنشاء تمارين ${selectedTraineeName}` : 'اختر المتدرب للبدء'}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 -mt-4 pb-32">
        {/* Trainee Selection Card */}
        <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm mb-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl flex items-center justify-center">
              <User className="text-amber-500" size={20} />
            </div>
            <div>
              <p className="font-black">اختيار المتدرب</p>
              <p className="text-xs text-gray-500">حدد المتدرب لإضافة تمارينه</p>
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
                <Calendar className="text-amber-500" size={18} />
                <span className="font-black text-sm">اختر اليوم</span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
                {DAYS_AR.map((day, index) => {
                  const dayWorkouts = workouts.filter(w => w.day_of_week === index);
                  return (
                    <button
                      key={index}
                      onClick={() => setSelectedDay(index)}
                      className={`flex-shrink-0 px-4 py-3 rounded-2xl font-bold text-sm transition-all relative ${
                        selectedDay === index
                          ? 'bg-gradient-to-br from-slate-800 to-slate-900 text-amber-500 shadow-lg'
                          : 'bg-white border border-gray-200 text-gray-700'
                      }`}
                    >
                      {day}
                      {selectedDay === index && dayWorkouts.length > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-black text-white text-xs rounded-full flex items-center justify-center">
                          {dayWorkouts.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Current Workouts */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm mb-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Dumbbell className="text-amber-500" size={20} />
                  <span className="font-black text-lg">تمارين {DAYS_AR[selectedDay]}</span>
                </div>
                <span className="text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                  {workouts.length} تمرين
                </span>
              </div>
              
              {workouts.length === 0 ? (
                <div className="text-center py-10">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Dumbbell className="text-gray-300" size={40} />
                  </div>
                  <p className="text-gray-500 font-bold mb-2">لا يوجد تمارين لهذا اليوم</p>
                  <p className="text-gray-400 text-sm">اضغط على الزر أدناه لإضافة تمرين</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {workouts.map((workout, i) => (
                    <div 
                      key={workout.id} 
                      className="flex items-center gap-3 p-4 bg-gradient-to-l from-gray-50 to-white rounded-2xl border border-gray-100"
                    >
                      <div className="flex items-center gap-2">
                        <GripVertical className="text-gray-300" size={16} />
                        <span className="bg-gradient-to-br from-slate-800 to-slate-900 text-amber-500 w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shadow">
                          {i + 1}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="font-black">{workout.exercise_name}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg font-bold">
                            {workout.sets} جولات
                          </span>
                          <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-lg font-bold">
                            {workout.reps} تكرار
                          </span>
                        </div>
                      </div>
                      {workout.youtube_url && (
                        <button 
                          onClick={() => window.open(workout.youtube_url, '_blank')}
                          className="bg-red-50 text-red-500 p-2.5 rounded-xl hover:bg-red-100 transition-colors"
                        >
                          <Youtube size={18} />
                        </button>
                      )}
                      <button
                        onClick={() => deleteWorkoutMutation.mutate(workout.id)}
                        className="bg-red-50 text-red-500 p-2.5 rounded-xl hover:bg-red-100 transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Add Section */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm mb-4">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="text-amber-500" size={20} />
                <span className="font-black text-lg">إضافة سريعة</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {commonExercises.map((ex, i) => (
                  <button
                    key={i}
                    onClick={() => addQuickExercise(ex.name)}
                    disabled={addWorkoutMutation.isPending}
                    className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl font-bold text-sm hover:bg-slate-100 hover:border-slate-300 border border-transparent transition-all active:scale-95"
                  >
                    <span className="text-lg">{ex.icon}</span>
                    <span>{ex.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add Workout Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="rounded-3xl bg-white max-w-md">
          <DialogHeader>
            <DialogTitle className="font-black text-xl flex items-center gap-2">
              <Plus className="text-amber-500" />
              إضافة تمرين جديد
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label className="font-bold">اسم التمرين</Label>
              <Input
                placeholder="مثال: بنش برس"
                value={newWorkout.exercise_name}
                onChange={(e) => setNewWorkout({ ...newWorkout, exercise_name: e.target.value })}
                className="rounded-xl h-12"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="font-bold">عدد الجولات</Label>
                <Input
                  type="number"
                  value={newWorkout.sets}
                  onChange={(e) => setNewWorkout({ ...newWorkout, sets: parseInt(e.target.value) || 0 })}
                  className="rounded-xl h-12"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">عدد التكرار</Label>
                <Input
                  type="number"
                  value={newWorkout.reps}
                  onChange={(e) => setNewWorkout({ ...newWorkout, reps: parseInt(e.target.value) || 0 })}
                  className="rounded-xl h-12"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label className="font-bold">رابط يوتيوب (اختياري)</Label>
              <Input
                placeholder="https://youtube.com/..."
                value={newWorkout.youtube_url}
                onChange={(e) => setNewWorkout({ ...newWorkout, youtube_url: e.target.value })}
                className="rounded-xl h-12"
                dir="ltr"
              />
            </div>
            
            <div className="space-y-2">
              <Label className="font-bold">ملاحظات (اختياري)</Label>
              <Input
                placeholder="أي ملاحظات إضافية..."
                value={newWorkout.notes}
                onChange={(e) => setNewWorkout({ ...newWorkout, notes: e.target.value })}
                className="rounded-xl h-12"
              />
            </div>
            
            <button
              onClick={handleAddWorkout}
              disabled={addWorkoutMutation.isPending || !newWorkout.exercise_name}
              className="w-full bg-gradient-to-l from-slate-800 to-slate-900 text-white py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            >
              {addWorkoutMutation.isPending ? 'جاري الإضافة...' : 'إضافة التمرين'}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Fixed Bottom Button */}
      {selectedTrainee && (
        <div className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-700 p-4">
          <div className="max-w-lg mx-auto">
            <button
              onClick={() => setIsAddDialogOpen(true)}
              className="w-full bg-gradient-to-l from-amber-500 to-amber-600 text-slate-900 py-4 rounded-2xl font-black text-lg shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <Plus size={24} />
              إضافة تمرين جديد
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
