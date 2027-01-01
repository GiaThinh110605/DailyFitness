export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url?: string | null;
  date_of_birth: string | null;
  gender: "MALE" | "FEMALE" | "OTHER" | null;
  height_cm: number | null;
  activity_level: string | null;
  role?: string;
  plan_tier?: string;
  is_locked?: boolean;
  created_at: string;
}

export interface FitnessGoal {
  id: string;
  goal_type: string;
  target_value: number | null;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
}

export interface Equipment {
  id: string;
  name: string;
}

export interface HomeSummary {
  profile: Profile;
  active_goal: FitnessGoal | null;
  latest_weight_kg: number | null;
  workouts_completed_count: number;
  daily_budget_vnd: number | null;
  target_calories?: number | null;
  daily_burn_goal_kcal?: number | null;
  today_intake_kcal?: number;
  today_burned_kcal?: number;
}

export interface ExerciseSummary {
  id: string;
  name: string;
  name_vi?: string | null;
  description: string | null;
  difficulty: string;
  exercise_type: string;
  media: { id: string; storage_path: string; media_type: string; view_angle: string | null }[];
  equipment_names?: string[];
  primary_muscles?: string[];
}

export interface ExerciseDetail extends ExerciseSummary {
  instructions: string | null;
  instructions_vi: string | null;
  safety_notes: string | null;
  media: { id: string; storage_path: string; media_type: string; view_angle: string | null }[];
  errors: { id: string; error_name: string; description: string | null; correction: string | null }[];
  muscles?: { id: string; name: string; role: string }[];
}

export interface WorkoutScheduleDay {
  date: string;
  status: "COMPLETED" | "IN_PROGRESS" | "PLANNED" | "REST";
}

export interface WorkoutScheduleResponse {
  from: string;
  to: string;
  days: WorkoutScheduleDay[];
}

export interface ExerciseListResponse {
  items: ExerciseSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface WorkoutPlan {
  id: string;
  name: string;
  plan_type: "TEMPLATE" | "USER_PLAN";
  description: string | null;
  created_at: string;
  days: {
    id: string;
    day_number: number;
    name: string;
    exercises: {
      id: string;
      exercise_id: string;
      sort_order: number;
      target_sets: number;
      target_reps: number;
      target_weight_kg: number | null;
      rest_seconds: number;
    }[];
  }[];
}

export interface WorkoutSet {
  id: string;
  set_number: number;
  actual_reps: number | null;
  actual_weight_kg: number | null;
  rpe: number | null;
  completed: boolean;
  completed_at: string | null;
}

export interface WorkoutSession {
  id: string;
  plan_id: string | null;
  started_at: string;
  ended_at: string | null;
  status: "IN_PROGRESS" | "PAUSED" | "COMPLETED";
  notes: string | null;
  exercises: {
    id: string;
    exercise_id: string;
    exercise_name_snapshot: string;
    target_sets_snapshot: number;
    target_reps_snapshot: number;
    rest_seconds_snapshot?: number;
    sort_order: number;
    sets: WorkoutSet[];
  }[];
}

export interface WorkoutSummary {
  session_id: string;
  status: string;
  total_sets_completed: number;
  total_reps: number;
  total_volume_kg: number;
  duration_seconds: number;
}

export interface CameraConfig {
  exercise_id: string;
  supported: boolean;
  config_version: string | null;
  camera_angle: string | null;
  landmark_rules: Record<string, unknown>;
  rep_rules: Record<string, unknown>;
}

export interface WeightRecord {
  id: string;
  weight_kg: number;
  source: "MANUAL" | "OCR";
  measured_at: string;
  note: string | null;
}

export interface WeightListResponse {
  items: WeightRecord[];
  latest_weight: WeightRecord | null;
}

export interface BodyPhoto {
  id: string;
  storage_path: string;
  view_type: "FRONT" | "SIDE" | "BACK";
  caption: string | null;
  captured_at: string;
}

export interface NutritionProfile {
  id: string;
  daily_budget_vnd: number | null;
  custom_target_calories?: number | null;
  daily_burn_goal_kcal?: number | null;
  cooking_time_minutes: number | null;
  meal_preference: string | null;
  dietary_notes: string | null;
}

export interface NutritionCalculation {
  id: string;
  age_years_snapshot?: number | null;
  height_cm_snapshot?: number | null;
  weight_kg_snapshot?: number | null;
  activity_level_snapshot?: string | null;
  bmi: number;
  bmr: number;
  tdee: number;
  target_calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  formula_version: string;
  calculated_at: string;
}

export interface NutritionSummary {
  target_calories: number | null;
  custom_target_calories?: number | null;
  daily_burn_goal_kcal?: number | null;
  today_intake_kcal?: number;
  today_burned_kcal?: number;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  daily_budget_vnd: number | null;
  latest_calculation?: NutritionCalculation | null;
}

export interface FoodItem {
  id: string;
  name: string;
  food_type: string;
  description: string | null;
  image_url: string | null;
  price_source: string | null;
  serving_grams: number;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  estimated_price_vnd_per_serving: number;
}

export interface MealPlan {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  daily_budget_vnd: number;
  status: string;
  meals: {
    id: string;
    meal_date: string;
    meal_type: string;
    items: {
      id: string;
      food_id?: string | null;
      food_name_snapshot: string;
      image_url_snapshot?: string | null;
      quantity_grams: number;
      calories_snapshot: number;
      protein_snapshot: number;
      carbs_snapshot: number;
      fat_snapshot: number;
      cost_snapshot_vnd: number;
      price_source?: string | null;
      is_consumed?: boolean;
    }[];
  }[];
}

export interface MealPhotoAnalysis {
  meal_name: string;
  estimated_grams: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  notes: string;
}

export interface MealLogItem {
  id: string;
  meal_name: string;
  estimated_grams?: number | null;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  notes?: string | null;
  logged_at: string;
}

export interface BodyMeasurement {
  id: string;
  waist_cm?: number | null;
  chest_cm?: number | null;
  arm_cm?: number | null;
  thigh_cm?: number | null;
  hip_cm?: number | null;
  note?: string | null;
  measured_at: string;
}
