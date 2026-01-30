import type { Express } from "express";
import { createServer, type Server } from "http";
import { supabase } from "./supabase";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ==================== AUTH ROUTES ====================
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { phone, password, role } = req.body;

      if (!phone || !password || !role) {
        return res.status(400).json({ error: "رقم الهاتف وكلمة المرور مطلوبين" });
      }

      let user = null;
      let coach = null;

      if (role === "admin") {
        const { data, error } = await supabase
          .from("admins")
          .select("*")
          .eq("phone", phone)
          .eq("password", password)
          .single();

        if (error || !data) {
          return res.status(401).json({ error: "بيانات غلط" });
        }
        user = { id: data.id, phone: data.phone, name: data.name, role: "admin" };
      } else if (role === "coach") {
        const { data, error } = await supabase
          .from("coaches")
          .select("*")
          .eq("phone", phone)
          .eq("password", password)
          .single();

        if (error || !data) {
          return res.status(401).json({ error: "بيانات غلط" });
        }
        user = { id: data.id, phone: data.phone, name: data.name, role: "coach", coach: data };
      } else if (role === "trainee") {
        const { data, error } = await supabase
          .from("trainees")
          .select("*, coaches(*)")
          .eq("phone", phone)
          .eq("password", password)
          .single();

        if (error || !data) {
          return res.status(401).json({ error: "بيانات غلط" });
        }
        coach = data.coaches;
        user = { id: data.id, phone: data.phone, name: data.name, role: "trainee", coach };
      }

      res.json({ user });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "خطأ بالسيرفر" });
    }
  });

  // ==================== ADMIN ROUTES ====================
  app.get("/api/admin/stats", async (req, res) => {
    try {
      const { count: totalCoaches } = await supabase
        .from("coaches")
        .select("*", { count: "exact", head: true });

      const { count: activeCoaches } = await supabase
        .from("coaches")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true)
        .gte("subscription_end", new Date().toISOString().split("T")[0]);

      const { count: totalTrainees } = await supabase
        .from("trainees")
        .select("*", { count: "exact", head: true });

      const { count: activeTrainees } = await supabase
        .from("trainees")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true)
        .gte("subscription_end", new Date().toISOString().split("T")[0]);

      res.json({
        total_coaches: totalCoaches || 0,
        active_coaches: activeCoaches || 0,
        total_trainees: totalTrainees || 0,
        active_trainees: activeTrainees || 0,
      });
    } catch (error) {
      console.error("Stats error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.get("/api/admin/coaches", async (req, res) => {
    try {
      const { data, error } = await supabase
        .from("coaches")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get coaches error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/admin/coaches", async (req, res) => {
    try {
      const { name, phone, password, subscription_months } = req.body;

      if (!name || !phone || !password) {
        return res.status(400).json({ error: "جميع الحقول مطلوبة" });
      }

      const subscriptionEnd = new Date();
      subscriptionEnd.setMonth(subscriptionEnd.getMonth() + (subscription_months || 1));

      const { data, error } = await supabase
        .from("coaches")
        .insert({
          name,
          phone,
          password,
          subscription_end: subscriptionEnd.toISOString().split("T")[0],
        })
        .select()
        .single();

      if (error) {
        if (error.code === "23505") {
          return res.status(400).json({ error: "رقم الهاتف مستخدم" });
        }
        throw error;
      }

      res.status(201).json(data);
    } catch (error) {
      console.error("Add coach error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // ==================== COACH ROUTES ====================
  app.get("/api/coach/stats", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      
      const { count: totalTrainees } = await supabase
        .from("trainees")
        .select("*", { count: "exact", head: true })
        .eq("coach_id", coachId);

      const today = new Date().toISOString().split("T")[0];
      
      const { count: activeTrainees } = await supabase
        .from("trainees")
        .select("*", { count: "exact", head: true })
        .eq("coach_id", coachId)
        .eq("is_active", true)
        .gte("subscription_end", today);

      const threeDaysLater = new Date();
      threeDaysLater.setDate(threeDaysLater.getDate() + 3);
      
      const { count: expiringSoon } = await supabase
        .from("trainees")
        .select("*", { count: "exact", head: true })
        .eq("coach_id", coachId)
        .gte("subscription_end", today)
        .lte("subscription_end", threeDaysLater.toISOString().split("T")[0]);

      res.json({
        total_trainees: totalTrainees || 0,
        active_trainees: activeTrainees || 0,
        expiring_soon: expiringSoon || 0,
      });
    } catch (error) {
      console.error("Coach stats error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.get("/api/coach/trainees", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      
      const { data: trainees, error } = await supabase
        .from("trainees")
        .select("*")
        .eq("coach_id", coachId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const today = new Date().toISOString().split("T")[0];
      
      const traineeStatuses = await Promise.all(
        (trainees || []).map(async (trainee) => {
          const { data: dailyLog } = await supabase
            .from("daily_logs")
            .select("*")
            .eq("trainee_id", trainee.id)
            .eq("log_date", today)
            .single();

          let status: "green" | "yellow" | "red" = "red";
          if (dailyLog) {
            if (dailyLog.workout_completed && dailyLog.meals_completed >= 3) {
              status = "green";
            } else if (dailyLog.meals_completed > 0 || dailyLog.workout_completed) {
              status = "yellow";
            }
          }

          const subscriptionEnd = new Date(trainee.subscription_end);
          const daysLeft = Math.ceil((subscriptionEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

          return {
            id: trainee.id,
            name: trainee.name,
            phone: trainee.phone,
            status,
            subscription_days_left: daysLeft,
            last_activity: dailyLog?.created_at,
          };
        })
      );

      res.json(traineeStatuses);
    } catch (error) {
      console.error("Get trainees error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/coach/trainees", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { name, phone, password, subscription_months } = req.body;

      if (!name || !phone) {
        return res.status(400).json({ error: "الاسم ورقم الهاتف مطلوبين" });
      }

      const generatedPassword = password || Math.random().toString(36).slice(-8);
      const subscriptionEnd = new Date();
      subscriptionEnd.setMonth(subscriptionEnd.getMonth() + (subscription_months || 1));

      const { data, error } = await supabase
        .from("trainees")
        .insert({
          coach_id: coachId,
          name,
          phone,
          password: generatedPassword,
          subscription_end: subscriptionEnd.toISOString().split("T")[0],
        })
        .select()
        .single();

      if (error) {
        if (error.code === "23505") {
          return res.status(400).json({ error: "رقم الهاتف مستخدم" });
        }
        throw error;
      }

      res.status(201).json({ ...data, password: generatedPassword });
    } catch (error) {
      console.error("Add trainee error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Coach Settings
  app.put("/api/coach/settings", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { brand_name, primary_color, secondary_color, logo_url } = req.body;

      const { data, error } = await supabase
        .from("coaches")
        .update({ brand_name, primary_color, secondary_color, logo_url })
        .eq("id", coachId)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (error) {
      console.error("Update settings error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Workout Templates
  app.get("/api/coach/workout-templates", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { data, error } = await supabase
        .from("workout_templates")
        .select("*")
        .eq("coach_id", coachId);

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get templates error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Workouts for coach
  app.get("/api/coach/workouts", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const traineeId = req.query.trainee_id as string;
      const dayOfWeek = parseInt(req.query.day_of_week as string);

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", traineeId)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const { data, error } = await supabase
        .from("workouts")
        .select("*")
        .eq("trainee_id", traineeId)
        .eq("day_of_week", dayOfWeek)
        .order("created_at", { ascending: true });

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get workouts error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/coach/workouts", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { trainee_id, day_of_week, exercise_name, sets, reps, youtube_url, notes } = req.body;

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", trainee_id)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const { data, error } = await supabase
        .from("workouts")
        .insert({ trainee_id, day_of_week, exercise_name, sets, reps, youtube_url, notes })
        .select()
        .single();

      if (error) throw error;
      res.status(201).json(data);
    } catch (error) {
      console.error("Add workout error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.delete("/api/coach/workouts/:id", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { id } = req.params;

      // جلب التمرين للتحقق من أن المتدرب تابع للمدرب
      const { data: workout, error: workoutError } = await supabase
        .from("workouts")
        .select("trainee_id")
        .eq("id", id)
        .single();

      if (workoutError || !workout) {
        return res.status(404).json({ error: "التمرين غير موجود" });
      }

      const { data: trainee } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", workout.trainee_id)
        .eq("coach_id", coachId)
        .single();

      if (!trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      // حذف مع التحقق من trainee_id للحماية الإضافية
      await supabase.from("workouts").delete().eq("id", id).eq("trainee_id", workout.trainee_id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete workout error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/coach/workouts/copy-day", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { trainee_id, from_day, to_day } = req.body;

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", trainee_id)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const { data: workouts } = await supabase
        .from("workouts")
        .select("*")
        .eq("trainee_id", trainee_id)
        .eq("day_of_week", from_day);

      if (workouts && workouts.length > 0) {
        const newWorkouts = workouts.map(w => ({
          trainee_id: w.trainee_id,
          day_of_week: to_day,
          exercise_name: w.exercise_name,
          sets: w.sets,
          reps: w.reps,
          youtube_url: w.youtube_url,
          notes: w.notes
        }));

        await supabase.from("workouts").insert(newWorkouts);
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Copy day error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Meal Templates
  app.get("/api/coach/meal-templates", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { data, error } = await supabase
        .from("meal_templates")
        .select("*")
        .eq("coach_id", coachId);

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get meal templates error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Meals for coach
  app.get("/api/coach/meals", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const traineeId = req.query.trainee_id as string;

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", traineeId)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const { data, error } = await supabase
        .from("meals")
        .select("*")
        .eq("trainee_id", traineeId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get meals error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/coach/meals", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { trainee_id, day_of_week, meal_type, name, calories, protein, carbs, fats, ingredients, alternative_name, alternative_calories } = req.body;

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", trainee_id)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const { data, error } = await supabase
        .from("meals")
        .insert({ trainee_id, day_of_week, meal_type, name, calories, protein, carbs, fats, ingredients, alternative_name, alternative_calories })
        .select()
        .single();

      if (error) throw error;
      res.status(201).json(data);
    } catch (error) {
      console.error("Add meal error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Get single trainee details
  app.get("/api/coach/trainees/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const coachId = req.headers["x-coach-id"] as string;

      const { data: trainee, error } = await supabase
        .from("trainees")
        .select("*")
        .eq("id", id)
        .eq("coach_id", coachId)
        .single();

      if (error) throw error;
      if (!trainee) {
        return res.status(404).json({ error: "المتدرب غير موجود" });
      }

      // Get daily logs
      const { data: daily_logs } = await supabase
        .from("daily_logs")
        .select("*")
        .eq("trainee_id", id)
        .order("log_date", { ascending: false })
        .limit(7);

      // Get progress photos
      const { data: progress_photos } = await supabase
        .from("progress_photos")
        .select("*")
        .eq("trainee_id", id)
        .order("created_at", { ascending: false });

      res.json({ ...trainee, daily_logs, progress_photos });
    } catch (error) {
      console.error("Get trainee error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Get trainee workouts (for coach view)
  app.get("/api/coach/trainee/:id/workouts", async (req, res) => {
    try {
      const { id } = req.params;
      const coachId = req.headers["x-coach-id"] as string;

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", id)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const { data, error } = await supabase
        .from("workouts")
        .select("*")
        .eq("trainee_id", id)
        .order("day_of_week", { ascending: true })
        .order("created_at", { ascending: true });

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get trainee workouts error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Get trainee meals (for coach view)
  app.get("/api/coach/trainee/:id/meals", async (req, res) => {
    try {
      const { id } = req.params;
      const coachId = req.headers["x-coach-id"] as string;

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", id)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const { data, error } = await supabase
        .from("meals")
        .select("*")
        .eq("trainee_id", id)
        .order("meal_type", { ascending: true });

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get trainee meals error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Get trainee progress photos
  app.get("/api/coach/trainee/:id/progress-photos", async (req, res) => {
    try {
      const { id } = req.params;
      const coachId = req.headers["x-coach-id"] as string;

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", id)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const { data, error } = await supabase
        .from("progress_photos")
        .select("*")
        .eq("trainee_id", id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get progress photos error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Get trainee extra meals (للكابتن)
  app.get("/api/coach/trainee/:id/extra-meals", async (req, res) => {
    try {
      const { id } = req.params;
      const coachId = req.headers["x-coach-id"] as string;

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", id)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const { data, error } = await supabase
        .from("extra_meals")
        .select("*")
        .eq("trainee_id", id)
        .order("created_at", { ascending: false })
        .limit(30);

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get extra meals error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Renew trainee subscription
  app.post("/api/coach/trainees/:id/renew", async (req, res) => {
    try {
      const { id } = req.params;
      const { months } = req.body;
      const coachId = req.headers["x-coach-id"] as string;

      // التحقق من أن المتدرب تابع للمدرب وجلب بيانات الاشتراك
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("subscription_end")
        .eq("id", id)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const currentEnd = new Date(trainee?.subscription_end || new Date());
      const newEnd = new Date(Math.max(currentEnd.getTime(), Date.now()));
      newEnd.setMonth(newEnd.getMonth() + (months || 1));

      const { data, error } = await supabase
        .from("trainees")
        .update({ subscription_end: newEnd.toISOString().split("T")[0] })
        .eq("id", id)
        .eq("coach_id", coachId)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (error) {
      console.error("Renew subscription error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Update trainee info
  app.patch("/api/coach/trainees/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, phone, password } = req.body;
      const coachId = req.headers["x-coach-id"] as string;

      const updateData: any = {};
      if (name) updateData.name = name;
      if (phone) updateData.phone = phone;
      if (password) updateData.password = password;

      const { data, error } = await supabase
        .from("trainees")
        .update(updateData)
        .eq("id", id)
        .eq("coach_id", coachId)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (error) {
      console.error("Update trainee error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Update trainee calorie limit
  app.patch("/api/coach/trainees/:id/calorie-limit", async (req, res) => {
    try {
      const { id } = req.params;
      const { daily_calorie_limit } = req.body;
      const coachId = req.headers["x-coach-id"] as string;

      const { data, error } = await supabase
        .from("trainees")
        .update({ daily_calorie_limit: daily_calorie_limit || null })
        .eq("id", id)
        .eq("coach_id", coachId)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (error) {
      console.error("Update calorie limit error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Delete trainee
  app.delete("/api/coach/trainees/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const coachId = req.headers["x-coach-id"] as string;

      // التحقق من أن المتدرب تابع للمدرب قبل حذف أي بيانات
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", id)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      // حذف جميع البيانات المرتبطة بالمتدرب مع التحقق من trainee_id
      await supabase.from("workouts").delete().eq("trainee_id", id);
      await supabase.from("meals").delete().eq("trainee_id", id);
      await supabase.from("daily_logs").delete().eq("trainee_id", id);
      await supabase.from("progress_photos").delete().eq("trainee_id", id);
      await supabase.from("extra_meals").delete().eq("trainee_id", id);
      await supabase.from("weight_logs").delete().eq("trainee_id", id);
      await supabase.from("trainees").delete().eq("id", id).eq("coach_id", coachId);

      res.json({ success: true });
    } catch (error) {
      console.error("Delete trainee error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Workout templates CRUD
  app.post("/api/coach/workout-templates", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { name, description, exercises } = req.body;

      const { data, error } = await supabase
        .from("workout_templates")
        .insert({ coach_id: coachId, name, description, exercises })
        .select()
        .single();

      if (error) throw error;
      res.status(201).json(data);
    } catch (error) {
      console.error("Create workout template error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.delete("/api/coach/workout-templates/:id", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { id } = req.params;

      // التحقق من أن القالب تابع للمدرب
      const { data: template, error: templateError } = await supabase
        .from("workout_templates")
        .select("id")
        .eq("id", id)
        .eq("coach_id", coachId)
        .single();

      if (templateError || !template) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      await supabase.from("workout_templates").delete().eq("id", id).eq("coach_id", coachId);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete workout template error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Apply workout template to trainee
  app.post("/api/coach/workout-templates/apply", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { templateId, traineeId, dayOfWeek } = req.body;

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", traineeId)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      // Get the template
      const { data: template, error: templateError } = await supabase
        .from("workout_templates")
        .select("*")
        .eq("id", templateId)
        .eq("coach_id", coachId)
        .single();

      if (templateError || !template) {
        return res.status(404).json({ error: "القالب غير موجود" });
      }

      // Get exercises from template
      const exercises = template.exercises || [];

      // Delete existing workouts for that trainee and day
      await supabase
        .from("workouts")
        .delete()
        .eq("trainee_id", traineeId)
        .eq("day_of_week", dayOfWeek);

      // Create workouts from template
      const workoutsToInsert = (exercises as any[]).map((ex: any) => ({
        coach_id: coachId,
        trainee_id: traineeId,
        day_of_week: dayOfWeek,
        exercise_name: ex.name,
        sets: ex.sets,
        reps: ex.reps,
        youtube_url: ex.youtube_url || null,
        notes: null
      }));

      if (workoutsToInsert.length > 0) {
        const { error: insertError } = await supabase
          .from("workouts")
          .insert(workoutsToInsert);

        if (insertError) {
          console.error("Insert workouts error:", insertError);
          return res.status(500).json({ error: "خطأ في إضافة التمارين" });
        }
      }

      res.json({ success: true, count: workoutsToInsert.length });
    } catch (error) {
      console.error("Apply workout template error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // Meal templates CRUD
  app.post("/api/coach/meal-templates", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { name, description, calories, protein, carbs, fats, ingredients, meals } = req.body;

      // Calculate totals from meals if provided
      let totalCalories = calories || 0;
      let totalProtein = protein || 0;
      let totalCarbs = carbs || 0;
      let totalFats = fats || 0;
      
      if (meals && Array.isArray(meals) && meals.length > 0) {
        totalCalories = meals.reduce((sum: number, m: any) => sum + (m.calories || 0), 0);
        totalProtein = meals.reduce((sum: number, m: any) => sum + (m.protein || 0), 0);
        totalCarbs = meals.reduce((sum: number, m: any) => sum + (m.carbs || 0), 0);
        totalFats = meals.reduce((sum: number, m: any) => sum + (m.fats || 0), 0);
      }

      const { data, error } = await supabase
        .from("meal_templates")
        .insert({ 
          coach_id: coachId, 
          name, 
          description,
          calories: totalCalories, 
          protein: totalProtein, 
          carbs: totalCarbs, 
          fats: totalFats, 
          ingredients,
          meals 
        })
        .select()
        .single();

      if (error) throw error;
      res.status(201).json(data);
    } catch (error) {
      console.error("Create meal template error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.delete("/api/coach/meal-templates/:id", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { id } = req.params;

      // التحقق من أن القالب تابع للمدرب
      const { data: template, error: templateError } = await supabase
        .from("meal_templates")
        .select("id")
        .eq("id", id)
        .eq("coach_id", coachId)
        .single();

      if (templateError || !template) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      await supabase.from("meal_templates").delete().eq("id", id).eq("coach_id", coachId);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete meal template error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.patch("/api/coach/meals/:id", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { id } = req.params;
      const { is_completed } = req.body;
      
      // جلب الوجبة للتحقق من أن المتدرب تابع للمدرب
      const { data: meal, error: mealError } = await supabase
        .from("meals")
        .select("trainee_id")
        .eq("id", id)
        .single();

      if (mealError || !meal) {
        return res.status(404).json({ error: "الوجبة غير موجودة" });
      }

      const { data: trainee } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", meal.trainee_id)
        .eq("coach_id", coachId)
        .single();

      if (!trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      // تعديل مع التحقق من trainee_id للحماية الإضافية
      const { data, error } = await supabase
        .from("meals")
        .update({ is_completed })
        .eq("id", id)
        .eq("trainee_id", meal.trainee_id)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (error) {
      console.error("Update meal error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.delete("/api/coach/meals/:id", async (req, res) => {
    try {
      const coachId = req.headers["x-coach-id"] as string;
      const { id } = req.params;

      // جلب الوجبة للتحقق من أن المتدرب تابع للمدرب
      const { data: meal, error: mealError } = await supabase
        .from("meals")
        .select("trainee_id")
        .eq("id", id)
        .single();

      if (mealError || !meal) {
        return res.status(404).json({ error: "الوجبة غير موجودة" });
      }

      const { data: trainee } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", meal.trainee_id)
        .eq("coach_id", coachId)
        .single();

      if (!trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      // حذف مع التحقق من trainee_id للحماية الإضافية
      await supabase.from("meals").delete().eq("id", id).eq("trainee_id", meal.trainee_id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete meal error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // ==================== TRAINEE ROUTES ====================
  
  // Get trainee profile
  app.get("/api/trainee/profile", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;

      const { data, error } = await supabase
        .from("trainees")
        .select("*")
        .eq("id", traineeId)
        .single();

      if (error) throw error;
      res.json(data);
    } catch (error) {
      console.error("Get trainee profile error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.get("/api/trainee/daily-log", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const today = new Date().toISOString().split("T")[0];

      let { data, error } = await supabase
        .from("daily_logs")
        .select("*")
        .eq("trainee_id", traineeId)
        .eq("log_date", today)
        .single();

      if (!data) {
        const { data: newLog, error: insertError } = await supabase
          .from("daily_logs")
          .insert({ trainee_id: traineeId, log_date: today })
          .select()
          .single();
        
        if (insertError) throw insertError;
        data = newLog;
      }

      res.json(data);
    } catch (error) {
      console.error("Daily log error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/trainee/water", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const { amount } = req.body;
      const today = new Date().toISOString().split("T")[0];

      const { data: existing } = await supabase
        .from("daily_logs")
        .select("*")
        .eq("trainee_id", traineeId)
        .eq("log_date", today)
        .single();

      if (existing) {
        await supabase
          .from("daily_logs")
          .update({ water_intake: (existing.water_intake || 0) + amount })
          .eq("id", existing.id);
      } else {
        await supabase
          .from("daily_logs")
          .insert({ trainee_id: traineeId, log_date: today, water_intake: amount });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Water update error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // ضبط كمية الماء مباشرة
  app.post("/api/trainee/water/set", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const { amount } = req.body;
      const today = new Date().toISOString().split("T")[0];

      const { data: existing } = await supabase
        .from("daily_logs")
        .select("*")
        .eq("trainee_id", traineeId)
        .eq("log_date", today)
        .single();

      if (existing) {
        await supabase
          .from("daily_logs")
          .update({ water_intake: amount })
          .eq("id", existing.id);
      } else {
        await supabase
          .from("daily_logs")
          .insert({ trainee_id: traineeId, log_date: today, water_intake: amount });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Water set error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/trainee/steps", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const { steps } = req.body;
      const today = new Date().toISOString().split("T")[0];

      await supabase
        .from("daily_logs")
        .upsert({ trainee_id: traineeId, log_date: today, steps }, { onConflict: "trainee_id,log_date" });

      res.json({ success: true });
    } catch (error) {
      console.error("Steps update error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.get("/api/trainee/workouts/today", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const today = new Date().toISOString().split("T")[0];
      const dayOfWeek = new Date().getDay();

      const { data, error } = await supabase
        .from("workouts")
        .select("*")
        .eq("trainee_id", traineeId)
        .eq("day_of_week", dayOfWeek);

      if (error) throw error;
      
      const workoutsWithDailyReset = (data || []).map(workout => ({
        ...workout,
        is_completed: workout.completed_at === today ? workout.is_completed : false
      }));
      
      res.json(workoutsWithDailyReset);
    } catch (error) {
      console.error("Get workouts error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // جلب كل تمارين الأسبوع للمتدرب
  app.get("/api/trainee/workouts/week", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;

      const { data, error } = await supabase
        .from("workouts")
        .select("*")
        .eq("trainee_id", traineeId)
        .order("day_of_week", { ascending: true })
        .order("created_at", { ascending: true });

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get weekly workouts error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/trainee/workouts/:id/complete", async (req, res) => {
    try {
      const { id } = req.params;
      const today = new Date().toISOString().split("T")[0];

      const { data: workout } = await supabase
        .from("workouts")
        .select("is_completed, completed_at")
        .eq("id", id)
        .single();

      const wasCompletedToday = workout?.completed_at === today && workout?.is_completed;
      
      await supabase
        .from("workouts")
        .update({ 
          is_completed: !wasCompletedToday,
          completed_at: !wasCompletedToday ? today : null
        })
        .eq("id", id);

      res.json({ success: true });
    } catch (error) {
      console.error("Complete workout error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.get("/api/trainee/meals/today", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const today = new Date().toISOString().split("T")[0];
      const dayOfWeek = new Date().getDay();

      const { data, error } = await supabase
        .from("meals")
        .select("*")
        .eq("trainee_id", traineeId)
        .eq("day_of_week", dayOfWeek);

      if (error) throw error;
      
      const mealsWithDailyReset = (data || []).map(meal => ({
        ...meal,
        is_completed: meal.completed_at === today ? meal.is_completed : false
      }));
      
      res.json(mealsWithDailyReset);
    } catch (error) {
      console.error("Get meals error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.get("/api/trainee/meals/week", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const today = new Date().toISOString().split("T")[0];

      const { data, error } = await supabase
        .from("meals")
        .select("*")
        .eq("trainee_id", traineeId)
        .order("day_of_week", { ascending: true })
        .order("created_at", { ascending: true });

      if (error) throw error;
      
      const mealsWithDailyReset = (data || []).map(meal => ({
        ...meal,
        is_completed: meal.completed_at === today ? meal.is_completed : false
      }));
      
      res.json(mealsWithDailyReset);
    } catch (error) {
      console.error("Get weekly meals error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/trainee/meals/:id/complete", async (req, res) => {
    try {
      const { id } = req.params;
      const today = new Date().toISOString().split("T")[0];

      const { data: meal } = await supabase
        .from("meals")
        .select("is_completed, completed_at")
        .eq("id", id)
        .single();

      const wasCompletedToday = meal?.completed_at === today && meal?.is_completed;

      await supabase
        .from("meals")
        .update({ 
          is_completed: !wasCompletedToday,
          completed_at: !wasCompletedToday ? today : null
        })
        .eq("id", id);

      res.json({ success: true });
    } catch (error) {
      console.error("Complete meal error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/trainee/meals/:id/swap", async (req, res) => {
    try {
      const { id } = req.params;

      const { data: meal } = await supabase
        .from("meals")
        .select("*")
        .eq("id", id)
        .single();

      if (meal && meal.alternative_name) {
        await supabase
          .from("meals")
          .update({
            name: meal.alternative_name,
            calories: meal.alternative_calories || meal.calories,
            alternative_name: meal.name,
            alternative_calories: meal.calories,
          })
          .eq("id", id);
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Swap meal error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/trainee/extra-meals", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const { name, calories, protein, carbs, fats, notes } = req.body;

      if (!name || typeof calories !== 'number') {
        return res.status(400).json({ error: "البيانات غير مكتملة" });
      }

      const { data, error } = await supabase
        .from("extra_meals")
        .insert({ 
          trainee_id: traineeId, 
          name, 
          calories,
          protein: protein || 0,
          carbs: carbs || 0,
          fats: fats || 0,
          notes: notes || null
        })
        .select()
        .single();

      if (error) throw error;
      res.status(201).json(data);
    } catch (error) {
      console.error("Add extra meal error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.get("/api/trainee/extra-meals/today", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const today = new Date().toISOString().split("T")[0];

      const { data, error } = await supabase
        .from("extra_meals")
        .select("*")
        .eq("trainee_id", traineeId)
        .eq("logged_at", today)
        .order("created_at", { ascending: false });

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get extra meals error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // حذف أكلة إضافية
  app.delete("/api/trainee/extra-meals/:id", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const { id } = req.params;

      const { error } = await supabase
        .from("extra_meals")
        .delete()
        .eq("id", id)
        .eq("trainee_id", traineeId);

      if (error) throw error;
      res.json({ success: true });
    } catch (error) {
      console.error("Delete extra meal error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // تعديل أكلة إضافية
  app.patch("/api/trainee/extra-meals/:id", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const { id } = req.params;
      const { name, calories, protein, carbs, fats, notes } = req.body;

      const { data, error } = await supabase
        .from("extra_meals")
        .update({ 
          name, 
          calories,
          protein: protein || 0,
          carbs: carbs || 0,
          fats: fats || 0,
          notes: notes || null
        })
        .eq("id", id)
        .eq("trainee_id", traineeId)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (error) {
      console.error("Update extra meal error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // تسجيل الوزن
  app.get("/api/trainee/weight-logs", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;

      const { data, error } = await supabase
        .from("weight_logs")
        .select("*")
        .eq("trainee_id", traineeId)
        .order("logged_at", { ascending: false })
        .limit(30);

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get weight logs error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/trainee/weight-logs", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const { weight, notes } = req.body;

      const { data, error } = await supabase
        .from("weight_logs")
        .insert({
          trainee_id: traineeId,
          weight: parseFloat(weight),
          notes: notes || null,
          logged_at: new Date().toISOString().split('T')[0]
        })
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (error) {
      console.error("Add weight log error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // جلب سجل الوزن للكابتن
  app.get("/api/coach/trainee/:traineeId/weight-logs", async (req, res) => {
    try {
      const { traineeId } = req.params;
      const coachId = req.headers["x-coach-id"] as string;

      // التحقق من أن المتدرب تابع للمدرب
      const { data: trainee, error: traineeError } = await supabase
        .from("trainees")
        .select("id")
        .eq("id", traineeId)
        .eq("coach_id", coachId)
        .single();

      if (traineeError || !trainee) {
        return res.status(403).json({ error: "غير مصرح" });
      }

      const { data, error } = await supabase
        .from("weight_logs")
        .select("*")
        .eq("trainee_id", traineeId)
        .order("logged_at", { ascending: false })
        .limit(30);

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get trainee weight logs error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // صور التقدم للمتدرب
  app.get("/api/trainee/progress-photos", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;

      const { data, error } = await supabase
        .from("progress_photos")
        .select("*")
        .eq("trainee_id", traineeId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get progress photos error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.get("/api/trainee/progress-photos/today-count", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      
      const todayStart = new Date();
      todayStart.setUTCHours(0, 0, 0, 0);

      const { count, error } = await supabase
        .from("progress_photos")
        .select("*", { count: "exact", head: true })
        .eq("trainee_id", traineeId)
        .gte("created_at", todayStart.toISOString());

      if (error) throw error;
      res.json({ count: count || 0, limit: 2 });
    } catch (error) {
      console.error("Get photo count error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  app.post("/api/trainee/progress-photos", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const { photo_url, weight, notes } = req.body;

      // التحقق من وجود الصورة
      if (!photo_url || typeof photo_url !== 'string') {
        return res.status(400).json({ error: "الصورة مطلوبة" });
      }

      // التحقق من أن الصورة هي base64 image
      if (!photo_url.startsWith('data:image/')) {
        return res.status(400).json({ error: "صيغة الصورة غير صحيحة" });
      }

      // التحقق من حجم الصورة (max 2MB base64 ~ 2.7MB string)
      const maxSize = 2.7 * 1024 * 1024;
      if (photo_url.length > maxSize) {
        return res.status(400).json({ error: "حجم الصورة كبير جداً (الحد الأقصى 2MB)" });
      }

      // التحقق من حد الصور اليومي مع توقيت UTC
      const todayStart = new Date();
      todayStart.setUTCHours(0, 0, 0, 0);
      
      const { count } = await supabase
        .from("progress_photos")
        .select("*", { count: "exact", head: true })
        .eq("trainee_id", traineeId)
        .gte("created_at", todayStart.toISOString());

      if ((count || 0) >= 2) {
        return res.status(400).json({ error: "وصلت الحد الأقصى (صورتين يومياً)" });
      }

      // تحويل Base64 إلى Buffer ورفعه إلى Supabase Storage
      const base64Data = photo_url.replace(/^data:image\/\w+;base64,/, '');
      
      // التحقق من صحة Base64
      let imageBuffer: Buffer;
      try {
        imageBuffer = Buffer.from(base64Data, 'base64');
        if (imageBuffer.length === 0) {
          return res.status(400).json({ error: "بيانات الصورة غير صالحة" });
        }
      } catch {
        return res.status(400).json({ error: "فشل في معالجة الصورة" });
      }
      
      // استخراج نوع الصورة
      const mimeMatch = photo_url.match(/^data:(image\/\w+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      const extension = mimeType.split('/')[1] || 'jpg';
      
      // إنشاء اسم فريد للملف
      const storagePath = `${traineeId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${extension}`;
      
      // رفع الصورة إلى Storage
      const { error: uploadError } = await supabase
        .storage
        .from('progress-photos')
        .upload(storagePath, imageBuffer, {
          contentType: mimeType,
          upsert: false
        });

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        return res.status(500).json({ error: "فشل رفع الصورة إلى التخزين - تأكد من إنشاء bucket باسم progress-photos" });
      }

      // الحصول على الرابط العام
      const { data: urlData } = supabase
        .storage
        .from('progress-photos')
        .getPublicUrl(storagePath);

      const publicUrl = urlData.publicUrl;

      // حفظ الرابط ومسار التخزين في قاعدة البيانات
      const { data, error } = await supabase
        .from("progress_photos")
        .insert({ 
          trainee_id: traineeId, 
          photo_url: publicUrl, 
          storage_path: storagePath,
          weight, 
          notes 
        })
        .select()
        .single();

      if (error) throw error;
      res.status(201).json(data);
    } catch (error) {
      console.error("Upload progress photo error:", error);
      res.status(500).json({ error: "خطأ في رفع الصورة" });
    }
  });

  // حذف صورة التقدم
  app.delete("/api/trainee/progress-photos/:id", async (req, res) => {
    try {
      const traineeId = req.headers["x-trainee-id"] as string;
      const photoId = req.params.id;

      // جلب الصورة أولاً للحصول على مسار التخزين
      const { data: photo, error: fetchError } = await supabase
        .from("progress_photos")
        .select("photo_url, storage_path")
        .eq("id", photoId)
        .eq("trainee_id", traineeId)
        .single();

      if (fetchError || !photo) {
        return res.status(404).json({ error: "الصورة غير موجودة" });
      }

      // حذف الصورة من Storage باستخدام storage_path
      let storageDeleteFailed = false;
      if (photo.storage_path) {
        const { error: storageError } = await supabase
          .storage
          .from('progress-photos')
          .remove([photo.storage_path]);
        
        if (storageError) {
          console.error("Storage delete error:", storageError);
          storageDeleteFailed = true;
        }
      } else if (photo.photo_url && photo.photo_url.includes('progress-photos')) {
        // fallback للصور القديمة التي ليس لها storage_path
        const urlParts = photo.photo_url.split('/progress-photos/');
        if (urlParts[1]) {
          const filePath = decodeURIComponent(urlParts[1].split('?')[0]);
          const { error: storageError } = await supabase
            .storage
            .from('progress-photos')
            .remove([filePath]);
          
          if (storageError) {
            console.error("Storage delete error (fallback):", storageError);
            storageDeleteFailed = true;
          }
        }
      }

      // حذف السجل من قاعدة البيانات
      const { error: deleteError } = await supabase
        .from("progress_photos")
        .delete()
        .eq("id", photoId)
        .eq("trainee_id", traineeId);

      if (deleteError) throw deleteError;
      
      res.json({ 
        success: true, 
        storageCleanup: !storageDeleteFailed 
      });
    } catch (error) {
      console.error("Delete progress photo error:", error);
      res.status(500).json({ error: "خطأ في حذف الصورة" });
    }
  });

  // ==================== PRODUCTS ROUTES ====================
  app.get("/api/products", async (req, res) => {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_available", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      console.error("Get products error:", error);
      res.status(500).json({ error: "خطأ" });
    }
  });

  // ==================== AI ROUTES ====================
  app.post("/api/ai/calories", async (req, res) => {
    try {
      const { query } = req.body;

      if (!query) {
        return res.status(400).json({ error: "ادخل اسم الأكلة" });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `أنت خبير تغذية عراقي. احسب السعرات الحرارية والقيم الغذائية للأكلة التالية. أجب بصيغة JSON فقط بدون أي نص إضافي.

الأكلة: ${query}

أجب بهذه الصيغة فقط:
{
  "name": "اسم الأكلة",
  "calories": رقم السعرات,
  "protein": غرامات البروتين,
  "carbs": غرامات الكربوهيدرات,
  "fats": غرامات الدهون,
  "serving_size": "حجم الحصة بالغرام أو القطع"
}`,
      });

      const text = response.text || "";
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        res.json(data);
      } else {
        res.status(500).json({ error: "ما كدرت أحسب السعرات" });
      }
    } catch (error) {
      console.error("AI calories error:", error);
      res.status(500).json({ error: "خطأ بالذكاء الاصطناعي" });
    }
  });

  app.post("/api/ai/suggest-meal", async (req, res) => {
    try {
      const { targetCalories, mealType } = req.body;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `أنت خبير تغذية عراقي. اقترح وجبة عراقية تقليدية تناسب ${targetCalories || 500} سعرة حرارية لوجبة ${mealType || "الغداء"}.

أجب بصيغة JSON فقط:
{
  "name": "اسم الوجبة",
  "calories": السعرات,
  "protein": البروتين,
  "carbs": الكربوهيدرات,
  "fats": الدهون,
  "ingredients": "المكونات بالتفصيل",
  "alternative_name": "اسم البديل",
  "alternative_calories": سعرات البديل
}`,
      });

      const text = response.text || "";
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        res.json(data);
      } else {
        res.status(500).json({ error: "ما كدرت أقترح وجبة" });
      }
    } catch (error) {
      console.error("AI suggest meal error:", error);
      res.status(500).json({ error: "خطأ بالذكاء الاصطناعي" });
    }
  });

  app.post("/api/ai/generate-alternatives", async (req, res) => {
    try {
      const { mealName, calories } = req.body;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `أنت خبير تغذية عراقي. اقترح 3 بدائل صحية لـ "${mealName}" بنفس السعرات تقريباً (${calories} سعرة).

أجب بصيغة JSON array فقط:
[
  {"name": "البديل 1", "calories": السعرات},
  {"name": "البديل 2", "calories": السعرات},
  {"name": "البديل 3", "calories": السعرات}
]`,
      });

      const text = response.text || "";
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        res.json(data);
      } else {
        res.status(500).json({ error: "ما كدرت أولد بدائل" });
      }
    } catch (error) {
      console.error("AI alternatives error:", error);
      res.status(500).json({ error: "خطأ بالذكاء الاصطناعي" });
    }
  });

  return httpServer;
}
