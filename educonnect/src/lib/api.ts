import { supabase } from './supabase';
import {
  Profile,
  Course,
  Lesson,
  Exam,
  Question,
  ExamAttempt,
  AttemptAnswer,
  LiveClass,
  LiveClassQuestion,
  University,
  Admission,
  LanguageCourse,
  LanguageLesson,
  MarketplaceProduct,
  Hostel,
  Advertisement,
  Payment,
  Subscription,
  Notification,
  AppSettings,
  Database,
} from './database.types';

// ----------------------------------------------------------------
// Generic helpers
// ----------------------------------------------------------------
type Tables = Database['public']['Tables'];

// ----------------------------------------------------------------
// Profiles
// ----------------------------------------------------------------

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfile(
  userId: string,
  updates: Tables['profiles']['Update'],
): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function uploadAvatar(
  userId: string,
  file: { uri: string; name: string; type: string },
): Promise<string> {
  const path = `${userId}/${file.name}`;
  const response = await fetch(file.uri);
  const blob = await response.blob();

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, blob, { contentType: file.type, upsert: true });
  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return data.publicUrl;
}

// ----------------------------------------------------------------
// Courses
// ----------------------------------------------------------------

export interface CourseFilters {
  subject?: string;
  is_premium?: boolean;
  teacher_id?: string;
}

export async function getCourses(filters?: CourseFilters): Promise<Course[]> {
  let query = supabase.from('courses').select('*').order('created_at', { ascending: false });
  if (filters?.subject) query = query.eq('subject', filters.subject);
  if (filters?.is_premium !== undefined) query = query.eq('is_premium', filters.is_premium);
  if (filters?.teacher_id) query = query.eq('teacher_id', filters.teacher_id);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getCourse(id: string): Promise<Course | null> {
  const { data, error } = await supabase.from('courses').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function getEnrolledCourses(studentId: string): Promise<Course[]> {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('item_id')
    .eq('user_id', studentId)
    .eq('item_type', 'course')
    .eq('is_active', true);
  if (error) throw error;
  const ids = (data ?? []).map((s) => s.item_id);
  if (ids.length === 0) return [];
  const { data: courses, error: cErr } = await supabase
    .from('courses')
    .select('*')
    .in('id', ids);
  if (cErr) throw cErr;
  return courses;
}

export async function enrollCourse(studentId: string, courseId: string): Promise<Subscription> {
  const { data, error } = await supabase
    .from('subscriptions')
    .insert({ user_id: studentId, item_type: 'course', item_id: courseId, is_active: true })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ----------------------------------------------------------------
// Lessons
// ----------------------------------------------------------------

export async function getLessons(courseId: string): Promise<Lesson[]> {
  const { data, error } = await supabase
    .from('lessons')
    .select('*')
    .eq('course_id', courseId)
    .order('order_index', { ascending: true });
  if (error) throw error;
  return data;
}

export async function getLesson(id: string): Promise<Lesson | null> {
  const { data, error } = await supabase.from('lessons').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

// ----------------------------------------------------------------
// Exams
// ----------------------------------------------------------------

export interface ExamFilters {
  subject?: string;
  teacher_id?: string;
  is_published?: boolean;
}

export async function getExams(filters?: ExamFilters): Promise<Exam[]> {
  let query = supabase.from('exams').select('*').order('created_at', { ascending: false });
  if (filters?.subject) query = query.eq('subject', filters.subject);
  if (filters?.teacher_id) query = query.eq('teacher_id', filters.teacher_id);
  if (filters?.is_published !== undefined) query = query.eq('is_published', filters.is_published);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getExam(id: string): Promise<Exam | null> {
  const { data, error } = await supabase.from('exams').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function getQuestions(examId: string): Promise<Question[]> {
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('exam_id', examId);
  if (error) throw error;
  return data;
}

export interface AttemptSubmission {
  exam_id: string;
  student_id: string;
  answers: Array<{ question_id: string; selected_option: 'a' | 'b' | 'c' | 'd' | null }>;
  total_questions: number;
}

export async function submitAttempt(
  attemptData: AttemptSubmission,
): Promise<{ attempt: ExamAttempt; answers: AttemptAnswer[] }> {
  // Fetch correct answers
  const { data: questions, error: qErr } = await supabase
    .from('questions')
    .select('id, correct_option')
    .eq('exam_id', attemptData.exam_id);
  if (qErr) throw qErr;

  const correctMap = new Map(questions.map((q) => [q.id, q.correct_option]));
  let score = 0;

  const answerInserts = attemptData.answers.map((a) => {
    const isCorrect = a.selected_option === correctMap.get(a.question_id);
    if (isCorrect) score += 1;
    return {
      question_id: a.question_id,
      selected_option: a.selected_option,
      is_correct: isCorrect,
    };
  });

  // Insert attempt
  const { data: attempt, error: aErr } = await supabase
    .from('exam_attempts')
    .insert({
      exam_id: attemptData.exam_id,
      student_id: attemptData.student_id,
      submitted_at: new Date().toISOString(),
      score,
      total_questions: attemptData.total_questions,
      passed: false, // updated below
    })
    .select()
    .single();
  if (aErr) throw aErr;

  // Check pass threshold
  const { data: examRow } = await supabase
    .from('exams')
    .select('pass_score')
    .eq('id', attemptData.exam_id)
    .single();
  const passed =
    examRow ? (score / attemptData.total_questions) * 100 >= examRow.pass_score : false;
  await supabase.from('exam_attempts').update({ passed }).eq('id', attempt.id);

  // Insert answers
  const withAttemptId = answerInserts.map((a) => ({ ...a, attempt_id: attempt.id }));
  const { data: savedAnswers, error: saErr } = await supabase
    .from('attempt_answers')
    .insert(withAttemptId)
    .select();
  if (saErr) throw saErr;

  return { attempt: { ...attempt, passed }, answers: savedAnswers };
}

// ----------------------------------------------------------------
// Live Classes
// ----------------------------------------------------------------

export interface LiveClassFilters {
  status?: 'scheduled' | 'live' | 'ended';
  teacher_id?: string;
  subject?: string;
}

export async function getLiveClasses(filters?: LiveClassFilters): Promise<LiveClass[]> {
  let query = supabase
    .from('live_classes')
    .select('*')
    .order('scheduled_at', { ascending: true });
  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.teacher_id) query = query.eq('teacher_id', filters.teacher_id);
  if (filters?.subject) query = query.eq('subject', filters.subject);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getLiveClass(id: string): Promise<LiveClass | null> {
  const { data, error } = await supabase.from('live_classes').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function createLiveClass(
  classData: Tables['live_classes']['Insert'],
): Promise<LiveClass> {
  const { data, error } = await supabase
    .from('live_classes')
    .insert(classData)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getLiveClassQuestions(classId: string): Promise<LiveClassQuestion[]> {
  const { data, error } = await supabase
    .from('live_class_questions')
    .select('*')
    .eq('class_id', classId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data;
}

export async function submitClassQuestion(
  questionData: Tables['live_class_questions']['Insert'],
): Promise<LiveClassQuestion> {
  const { data, error } = await supabase
    .from('live_class_questions')
    .insert(questionData)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ----------------------------------------------------------------
// Universities
// ----------------------------------------------------------------

export interface UniversityFilters {
  state?: string;
  type?: 'federal' | 'state' | 'private';
}

export async function searchUniversities(
  query: string,
  filters?: UniversityFilters,
): Promise<University[]> {
  let q = supabase
    .from('universities')
    .select('*')
    .ilike('name', `%${query}%`)
    .order('name', { ascending: true });
  if (filters?.state) q = q.eq('state', filters.state);
  if (filters?.type) q = q.eq('type', filters.type);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

export async function getUniversity(id: string): Promise<University | null> {
  const { data, error } = await supabase.from('universities').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function getAdmissions(universityId: string): Promise<Admission[]> {
  const { data, error } = await supabase
    .from('admissions')
    .select('*')
    .eq('university_id', universityId);
  if (error) throw error;
  return data;
}

// ----------------------------------------------------------------
// Language Courses
// ----------------------------------------------------------------

export async function getLanguageCourses(): Promise<LanguageCourse[]> {
  const { data, error } = await supabase
    .from('language_courses')
    .select('*')
    .order('language_name', { ascending: true });
  if (error) throw error;
  return data;
}

export async function getLanguageCourse(id: string): Promise<LanguageCourse | null> {
  const { data, error } = await supabase
    .from('language_courses')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function getLanguageLessons(courseId: string): Promise<LanguageLesson[]> {
  const { data, error } = await supabase
    .from('language_lessons')
    .select('*')
    .eq('language_course_id', courseId)
    .order('order_index', { ascending: true });
  if (error) throw error;
  return data;
}

// ----------------------------------------------------------------
// Marketplace
// ----------------------------------------------------------------

export interface ProductFilters {
  category?: string;
  seller_id?: string;
  is_available?: boolean;
}

export async function getProducts(filters?: ProductFilters): Promise<MarketplaceProduct[]> {
  let query = supabase
    .from('marketplace_products')
    .select('*')
    .order('created_at', { ascending: false });
  if (filters?.category) query = query.eq('category', filters.category);
  if (filters?.seller_id) query = query.eq('seller_id', filters.seller_id);
  if (filters?.is_available !== undefined) query = query.eq('is_available', filters.is_available);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getProduct(id: string): Promise<MarketplaceProduct | null> {
  const { data, error } = await supabase
    .from('marketplace_products')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function createProduct(
  productData: Tables['marketplace_products']['Insert'],
): Promise<MarketplaceProduct> {
  const { data, error } = await supabase
    .from('marketplace_products')
    .insert(productData)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateProduct(
  id: string,
  updates: Tables['marketplace_products']['Update'],
): Promise<MarketplaceProduct> {
  const { data, error } = await supabase
    .from('marketplace_products')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ----------------------------------------------------------------
// Hostels
// ----------------------------------------------------------------

export interface HostelFilters {
  state?: string;
  is_available?: boolean;
  owner_id?: string;
}

export async function getHostels(filters?: HostelFilters): Promise<Hostel[]> {
  let query = supabase.from('hostels').select('*').order('created_at', { ascending: false });
  if (filters?.state) query = query.eq('state', filters.state);
  if (filters?.is_available !== undefined) query = query.eq('is_available', filters.is_available);
  if (filters?.owner_id) query = query.eq('owner_id', filters.owner_id);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getHostel(id: string): Promise<Hostel | null> {
  const { data, error } = await supabase.from('hostels').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function createHostel(
  hostelData: Tables['hostels']['Insert'],
): Promise<Hostel> {
  const { data, error } = await supabase
    .from('hostels')
    .insert(hostelData)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ----------------------------------------------------------------
// Advertisements
// ----------------------------------------------------------------

export async function getApprovedAds(): Promise<Advertisement[]> {
  const { data, error } = await supabase
    .from('advertisements')
    .select('*')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getAd(id: string): Promise<Advertisement | null> {
  const { data, error } = await supabase
    .from('advertisements')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function createAd(
  adData: Tables['advertisements']['Insert'],
): Promise<Advertisement> {
  const { data, error } = await supabase
    .from('advertisements')
    .insert(adData)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateAdStatus(
  id: string,
  status: 'pending' | 'approved' | 'rejected',
): Promise<Advertisement> {
  const { data, error } = await supabase
    .from('advertisements')
    .update({ status })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ----------------------------------------------------------------
// Payments
// ----------------------------------------------------------------

export async function createPayment(
  paymentData: Tables['payments']['Insert'],
): Promise<Payment> {
  const { data, error } = await supabase
    .from('payments')
    .insert(paymentData)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function verifyPayment(reference: string): Promise<Payment | null> {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('reference', reference)
    .single();
  if (error) throw error;
  return data;
}

export async function getPayments(userId: string): Promise<Payment[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

// ----------------------------------------------------------------
// Subscriptions
// ----------------------------------------------------------------

export async function getSubscription(
  userId: string,
  itemType: string,
  itemId: string,
): Promise<Subscription | null> {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .eq('item_type', itemType)
    .eq('item_id', itemId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createSubscription(
  subscriptionData: Tables['subscriptions']['Insert'],
): Promise<Subscription> {
  const { data, error } = await supabase
    .from('subscriptions')
    .insert(subscriptionData)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function checkAccess(
  userId: string,
  itemType: string,
  itemId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('id, expires_at, is_active')
    .eq('user_id', userId)
    .eq('item_type', itemType)
    .eq('item_id', itemId)
    .eq('is_active', true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return false;
  if (data.expires_at && new Date(data.expires_at) < new Date()) return false;
  return true;
}

// ----------------------------------------------------------------
// Notifications
// ----------------------------------------------------------------

export async function getNotifications(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function markAsRead(notificationId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
  if (error) throw error;
}

export async function markAllRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
}

// ----------------------------------------------------------------
// Search
// ----------------------------------------------------------------

export interface SearchResults {
  courses: Course[];
  exams: Exam[];
  universities: University[];
  products: MarketplaceProduct[];
  hostels: Hostel[];
}

export async function searchAll(query: string): Promise<SearchResults> {
  const like = `%${query}%`;
  const [courses, exams, universities, products, hostels] = await Promise.all([
    supabase.from('courses').select('*').ilike('title', like).limit(10),
    supabase.from('exams').select('*').ilike('title', like).eq('is_published', true).limit(10),
    supabase.from('universities').select('*').ilike('name', like).limit(10),
    supabase.from('marketplace_products').select('*').ilike('title', like).eq('is_available', true).limit(10),
    supabase.from('hostels').select('*').ilike('name', like).eq('is_available', true).limit(10),
  ]);

  if (courses.error) throw courses.error;
  if (exams.error) throw exams.error;
  if (universities.error) throw universities.error;
  if (products.error) throw products.error;
  if (hostels.error) throw hostels.error;

  return {
    courses: courses.data,
    exams: exams.data,
    universities: universities.data,
    products: products.data,
    hostels: hostels.data,
  };
}

// ----------------------------------------------------------------
// Admin
// ----------------------------------------------------------------

export async function getAllUsers(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function updateUserRole(
  userId: string,
  role: 'student' | 'teacher' | 'admin',
): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export interface AppStats {
  totalUsers: number;
  totalCourses: number;
  totalExams: number;
  totalPayments: number;
  totalRevenue: number;
}

export async function getStats(): Promise<AppStats> {
  const [users, courses, exams, payments] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('courses').select('id', { count: 'exact', head: true }),
    supabase.from('exams').select('id', { count: 'exact', head: true }),
    supabase.from('payments').select('amount').eq('status', 'success'),
  ]);

  if (users.error) throw users.error;
  if (courses.error) throw courses.error;
  if (exams.error) throw exams.error;
  if (payments.error) throw payments.error;

  const totalRevenue = (payments.data ?? []).reduce((sum, p) => sum + (p.amount ?? 0), 0);

  return {
    totalUsers: users.count ?? 0,
    totalCourses: courses.count ?? 0,
    totalExams: exams.count ?? 0,
    totalPayments: payments.data?.length ?? 0,
    totalRevenue,
  };
}
