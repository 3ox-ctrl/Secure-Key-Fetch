import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight, Plus, Copy, Trash2, Save, Search, Dumbbell, Youtube, Calendar, X } from 'lucide-react';
import { useLocation } from 'wouter';
import { DAYS_AR } from '@shared/types';
import type { Trainee, Workout, WorkoutTemplate } from '@shared/types';

export default function WorkoutBuilder() {
  const { user, coachTheme } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  // Light mode only
  
  const params = new URLSearchParams(window.location.search);
  const traineeFromUrl = params.get('trainee');
  
  const [selectedTrainee, setSelectedTrainee] = useState<string>(traineeFromUrl || '');
  const [selectedDay, setSelectedDay] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  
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

  const { data: templates = [] } = useQuery<WorkoutTemplate[]>({
    queryKey: ['/api/coach/workout-templates']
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
      setNewWorkout({ exercise_name: '', sets: 3, reps: 10, youtube_url: '', notes: '' });
      toast({ title: 'تمام!', description: 'تم إضافة التمرين' });
    }
  });

  const deleteWorkoutMutation = useMutation({
    mutationFn: async (workoutId: string) => {
      return apiRequest('DELETE', `/api/coach/workouts/${workoutId}`);
    },
    onSuccess: () => {
      refetchWorkouts();
      toast({ title: 'تم!', description: 'تم حذف التمرين' });
    }
  });

  const handleAddWorkout = () => {
    if (!newWorkout.exercise_name) {
      toast({ title: 'خطأ', description: 'ادخل اسم التمرين', variant: 'destructive' });
      return;
    }
    addWorkoutMutation.mutate(newWorkout);
  };

  const addQuickExercise = (name: string) => {
    addWorkoutMutation.mutate({ exercise_name: name, sets: 3, reps: 10, youtube_url: '', notes: '' });
  };

  const themeClass = 'bg-gray-50 text-gray-900';
  const cardClass = 'bg-white border-gray-200 shadow-sm';

  const commonExercises = [
    'بنش برس', 'سكوات', 'ديدليفت', 'شولدر برس', 'بايسبس كيرل',
    'ترايسبس بوش داون', 'لات بول داون', 'ليج برس', 'كابل كروس', 'دمبل فلاي',
    'ليج كيرل', 'ليج اكستنشن', 'كالف رايز', 'بلانك', 'كرنش'
  ];

  const filteredExercises = commonExercises.filter(ex =>
    ex.includes(searchQuery)
  );

  const selectedTraineeName = trainees.find(t => t.id === selectedTrainee)?.name || '';

  return (
    <div className={`min-h-screen font-sans transition-colors duration-500 ${themeClass}`} dir="rtl">
      <div className="max-w-md mx-auto px-5 pt-6 min-h-screen overflow-y-auto pb-32">
        
        {/* Header */}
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
              <h1 className="font-black text-xl">صانع التمارين</h1>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">إنشاء خطة تمارين</p>
            </div>
          </div>
        </div>

        {/* Trainee Selection */}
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
            {/* Days Selection */}
            <div className="mb-6">
              <Label className="font-black text-sm mb-3 block">اختر اليوم</Label>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                {DAYS_AR.map((day, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedDay(index)}
                    className={`px-5 py-3 rounded-2xl font-black text-sm whitespace-nowrap transition-all ${selectedDay === index ? 'bg-yellow-400 text-black' : `${cardClass} border`}`}
                    data-testid={`button-day-${index}`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* Current Workouts */}
            <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
              <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                <Calendar className="text-yellow-400" size={20} />
                تمارين {DAYS_AR[selectedDay]}
                {selectedTraineeName && <span className="text-gray-500 text-sm">- {selectedTraineeName}</span>}
              </h3>
              
              {workouts.length === 0 ? (
                <div className="text-center py-8">
                  <Dumbbell className="h-12 w-12 mx-auto mb-3 text-gray-400 opacity-50" />
                  <p className="text-gray-500 font-bold text-sm">لا يوجد تمارين لهذا اليوم</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {workouts.map((workout, i) => (
                    <div key={workout.id} className="flex items-center gap-3 p-3 bg-gray-100 rounded-2xl">
                      <span className="bg-yellow-400 text-black w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm">
                        {i + 1}
                      </span>
                      <div className="flex-1">
                        <p className="font-black text-sm">{workout.exercise_name}</p>
                        <p className="text-[10px] text-gray-500">{workout.sets} جولات × {workout.reps}</p>
                      </div>
                      {workout.youtube_url && (
                        <button 
                          onClick={() => window.open(workout.youtube_url, '_blank')}
                          className="bg-red-500/10 text-red-500 p-2 rounded-xl"
                        >
                          <Youtube size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => deleteWorkoutMutation.mutate(workout.id)}
                        className="bg-red-500/20 text-red-500 p-2 rounded-xl"
                        data-testid={`button-delete-${workout.id}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add New Workout */}
            <div className={`${cardClass} p-5 rounded-[2.5rem] border mb-6`}>
              <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                <Plus className="text-yellow-400" size={20} />
                إضافة تمرين
              </h3>

              {/* Quick Add */}
              <div className="mb-4">
                <Label className="font-bold text-sm mb-2 block">إضافة سريعة</Label>
                <div className="flex flex-wrap gap-2">
                  {filteredExercises.slice(0, 8).map((ex, i) => (
                    <button
                      key={i}
                      onClick={() => addQuickExercise(ex)}
                      className="text-xs bg-gray-100 px-3 py-2 rounded-xl font-bold hover:bg-yellow-400 hover:text-black transition-colors"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Add */}
              <div className="space-y-3 p-4 bg-gray-100 rounded-2xl">
                <div className="space-y-2">
                  <Label className="font-bold text-sm">اسم التمرين</Label>
                  <Input
                    placeholder="مثال: بنش برس"
                    value={newWorkout.exercise_name}
                    onChange={(e) => setNewWorkout({ ...newWorkout, exercise_name: e.target.value })}
                    className="rounded-xl h-11"
                    data-testid="input-exercise-name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="font-bold text-sm">الجولات</Label>
                    <Input
                      type="number"
                      value={newWorkout.sets}
                      onChange={(e) => setNewWorkout({ ...newWorkout, sets: parseInt(e.target.value) || 0 })}
                      className="rounded-xl h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold text-sm">التكرار</Label>
                    <Input
                      type="number"
                      value={newWorkout.reps}
                      onChange={(e) => setNewWorkout({ ...newWorkout, reps: parseInt(e.target.value) || 0 })}
                      className="rounded-xl h-11"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-sm">رابط يوتيوب (اختياري)</Label>
                  <Input
                    placeholder="https://youtube.com/..."
                    value={newWorkout.youtube_url}
                    onChange={(e) => setNewWorkout({ ...newWorkout, youtube_url: e.target.value })}
                    className="rounded-xl h-11"
                    dir="ltr"
                    data-testid="input-youtube-url"
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Fixed Bottom Button */}
      {selectedTrainee && (
        <div className="fixed bottom-6 left-6 right-6 max-w-md mx-auto">
          <button
            onClick={handleAddWorkout}
            disabled={addWorkoutMutation.isPending || !newWorkout.exercise_name}
            className="w-full bg-yellow-400 text-black py-5 rounded-[2rem] font-black text-lg shadow-2xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            data-testid="button-add-workout"
          >
            <Plus size={24} />
            {addWorkoutMutation.isPending ? 'جاري الإضافة...' : 'إضافة التمرين'}
          </button>
        </div>
      )}

      <style>{`.no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }`}</style>
    </div>
  );
}
