-- EduConnect Supabase Schema
-- Reference file only — do NOT run this directly against production without review.
-- Apply via Supabase dashboard > SQL editor or via supabase db push.

-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE profiles (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT,
  email       TEXT,
  role        TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'admin')),
  avatar_url  TEXT,
  phone       TEXT,
  bio         TEXT,
  institution TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE courses (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title         TEXT NOT NULL,
  description   TEXT,
  subject       TEXT,
  teacher_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  thumbnail_url TEXT,
  is_premium    BOOLEAN NOT NULL DEFAULT FALSE,
  price         NUMERIC(12, 2),
  currency      TEXT DEFAULT 'NGN',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE lessons (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id        UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  description      TEXT,
  lesson_type      TEXT NOT NULL CHECK (lesson_type IN ('video', 'audio', 'pdf')),
  file_url         TEXT,
  duration_seconds INTEGER,
  order_index      INTEGER NOT NULL DEFAULT 0,
  is_premium       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE exams (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title            TEXT NOT NULL,
  description      TEXT,
  subject          TEXT,
  teacher_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  pass_score       INTEGER NOT NULL DEFAULT 50,
  is_published     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE questions (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  exam_id        UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  question_text  TEXT NOT NULL,
  option_a       TEXT NOT NULL,
  option_b       TEXT NOT NULL,
  option_c       TEXT NOT NULL,
  option_d       TEXT NOT NULL,
  correct_option TEXT NOT NULL CHECK (correct_option IN ('a', 'b', 'c', 'd')),
  explanation    TEXT,
  difficulty     TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE exam_attempts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  exam_id         UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at    TIMESTAMPTZ,
  score           INTEGER,
  total_questions INTEGER NOT NULL DEFAULT 0,
  passed          BOOLEAN,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE attempt_answers (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id      UUID NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  question_id     UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_option TEXT CHECK (selected_option IN ('a', 'b', 'c', 'd')),
  is_correct      BOOLEAN,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE live_classes (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title            TEXT NOT NULL,
  subject          TEXT,
  teacher_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  scheduled_at     TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  jitsi_room_url   TEXT,
  description      TEXT,
  status           TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'live', 'ended')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE live_class_questions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id      UUID NOT NULL REFERENCES live_classes(id) ON DELETE CASCADE,
  student_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  answered      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE universities (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  state       TEXT,
  type        TEXT NOT NULL DEFAULT 'federal' CHECK (type IN ('federal', 'state', 'private')),
  website_url TEXT,
  logo_url    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE admissions (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  university_id  UUID NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
  program        TEXT NOT NULL,
  cut_off_score  INTEGER,
  requirements   TEXT,
  session_year   TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE language_courses (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  language_name TEXT NOT NULL,
  title         TEXT NOT NULL,
  description   TEXT,
  is_premium    BOOLEAN NOT NULL DEFAULT FALSE,
  price         NUMERIC(12, 2),
  thumbnail_url TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE language_lessons (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  language_course_id UUID NOT NULL REFERENCES language_courses(id) ON DELETE CASCADE,
  title              TEXT NOT NULL,
  audio_url          TEXT,
  transcript         TEXT,
  translation        TEXT,
  order_index        INTEGER NOT NULL DEFAULT 0,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE marketplace_products (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  description      TEXT,
  category         TEXT,
  price            NUMERIC(12, 2) NOT NULL,
  currency         TEXT DEFAULT 'NGN',
  images           TEXT[],
  contact_phone    TEXT,
  contact_whatsapp TEXT,
  is_available     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE hostels (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  address          TEXT,
  state            TEXT,
  price_per_year   NUMERIC(12, 2),
  images           TEXT[],
  amenities        TEXT[],
  contact_phone    TEXT,
  contact_whatsapp TEXT,
  is_available     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE advertisements (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  advertiser_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  image_url     TEXT,
  link_url      TEXT,
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  placement     TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payments (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount     NUMERIC(12, 2) NOT NULL,
  currency   TEXT DEFAULT 'NGN',
  reference  TEXT NOT NULL UNIQUE,
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed')),
  item_type  TEXT,
  item_id    UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE subscriptions (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  item_type  TEXT NOT NULL,
  item_id    UUID NOT NULL,
  expires_at TIMESTAMPTZ,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  body       TEXT,
  type       TEXT,
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  data       JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE settings (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key        TEXT NOT NULL UNIQUE,
  value      TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_profiles_user_id       ON profiles(user_id);
CREATE INDEX idx_profiles_role          ON profiles(role);
CREATE INDEX idx_courses_teacher_id     ON courses(teacher_id);
CREATE INDEX idx_courses_subject        ON courses(subject);
CREATE INDEX idx_courses_is_premium     ON courses(is_premium);
CREATE INDEX idx_lessons_course_id      ON lessons(course_id);
CREATE INDEX idx_lessons_order_index    ON lessons(course_id, order_index);
CREATE INDEX idx_exams_teacher_id       ON exams(teacher_id);
CREATE INDEX idx_exams_is_published     ON exams(is_published);
CREATE INDEX idx_questions_exam_id      ON questions(exam_id);
CREATE INDEX idx_exam_attempts_exam_id  ON exam_attempts(exam_id);
CREATE INDEX idx_exam_attempts_student  ON exam_attempts(student_id);
CREATE INDEX idx_attempt_answers_attempt ON attempt_answers(attempt_id);
CREATE INDEX idx_live_classes_teacher   ON live_classes(teacher_id);
CREATE INDEX idx_live_classes_status    ON live_classes(status);
CREATE INDEX idx_live_classes_scheduled ON live_classes(scheduled_at);
CREATE INDEX idx_lcq_class_id           ON live_class_questions(class_id);
CREATE INDEX idx_universities_state     ON universities(state);
CREATE INDEX idx_universities_type      ON universities(type);
CREATE INDEX idx_admissions_university  ON admissions(university_id);
CREATE INDEX idx_lang_lessons_course    ON language_lessons(language_course_id, order_index);
CREATE INDEX idx_products_seller        ON marketplace_products(seller_id);
CREATE INDEX idx_products_category      ON marketplace_products(category);
CREATE INDEX idx_products_available     ON marketplace_products(is_available);
CREATE INDEX idx_hostels_owner          ON hostels(owner_id);
CREATE INDEX idx_hostels_state          ON hostels(state);
CREATE INDEX idx_hostels_available      ON hostels(is_available);
CREATE INDEX idx_ads_status             ON advertisements(status);
CREATE INDEX idx_payments_user_id       ON payments(user_id);
CREATE INDEX idx_payments_reference     ON payments(reference);
CREATE INDEX idx_subscriptions_user     ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_lookup   ON subscriptions(user_id, item_type, item_id);
CREATE INDEX idx_notifications_user     ON notifications(user_id);
CREATE INDEX idx_notifications_unread   ON notifications(user_id, is_read);
CREATE INDEX idx_settings_key           ON settings(key);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE profiles               ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses                ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons                ENABLE ROW LEVEL SECURITY;
ALTER TABLE exams                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions              ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempts          ENABLE ROW LEVEL SECURITY;
ALTER TABLE attempt_answers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_classes           ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_class_questions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE universities           ENABLE ROW LEVEL SECURITY;
ALTER TABLE admissions             ENABLE ROW LEVEL SECURITY;
ALTER TABLE language_courses       ENABLE ROW LEVEL SECURITY;
ALTER TABLE language_lessons       ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_products   ENABLE ROW LEVEL SECURITY;
ALTER TABLE hostels                ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertisements         ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments               ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications          ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings               ENABLE ROW LEVEL SECURITY;

-- Helper: get the caller's profile id from auth.uid()
-- (used in policies below)

-- profiles
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  );

-- courses
CREATE POLICY "Anyone can view published courses"
  ON courses FOR SELECT USING (TRUE);
CREATE POLICY "Teachers can insert own courses"
  ON courses FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role IN ('teacher', 'admin'))
    AND teacher_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Teachers can update own courses"
  ON courses FOR UPDATE USING (
    teacher_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Teachers can delete own courses"
  ON courses FOR DELETE USING (
    teacher_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

-- lessons
CREATE POLICY "Anyone can view lessons"
  ON lessons FOR SELECT USING (TRUE);
CREATE POLICY "Teachers can manage lessons for own courses"
  ON lessons FOR ALL USING (
    course_id IN (
      SELECT id FROM courses
      WHERE teacher_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

-- exams
CREATE POLICY "Anyone can view published exams"
  ON exams FOR SELECT USING (is_published = TRUE);
CREATE POLICY "Teachers can view all own exams"
  ON exams FOR SELECT USING (
    teacher_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Teachers can manage own exams"
  ON exams FOR ALL USING (
    teacher_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

-- questions
CREATE POLICY "Students can view questions for published exams"
  ON questions FOR SELECT USING (
    exam_id IN (SELECT id FROM exams WHERE is_published = TRUE)
  );
CREATE POLICY "Teachers can manage questions for own exams"
  ON questions FOR ALL USING (
    exam_id IN (
      SELECT id FROM exams
      WHERE teacher_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

-- exam_attempts
CREATE POLICY "Students can view own attempts"
  ON exam_attempts FOR SELECT USING (
    student_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Students can insert own attempts"
  ON exam_attempts FOR INSERT WITH CHECK (
    student_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Students can update own attempts"
  ON exam_attempts FOR UPDATE USING (
    student_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Teachers can view attempts for own exams"
  ON exam_attempts FOR SELECT USING (
    exam_id IN (
      SELECT id FROM exams
      WHERE teacher_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

-- attempt_answers
CREATE POLICY "Students can manage own answers"
  ON attempt_answers FOR ALL USING (
    attempt_id IN (
      SELECT id FROM exam_attempts
      WHERE student_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

-- live_classes
CREATE POLICY "Anyone can view live classes"
  ON live_classes FOR SELECT USING (TRUE);
CREATE POLICY "Teachers can manage own live classes"
  ON live_classes FOR ALL USING (
    teacher_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

-- live_class_questions
CREATE POLICY "Anyone can view class questions"
  ON live_class_questions FOR SELECT USING (TRUE);
CREATE POLICY "Students can submit questions"
  ON live_class_questions FOR INSERT WITH CHECK (
    student_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Teachers can update question answered status"
  ON live_class_questions FOR UPDATE USING (
    class_id IN (
      SELECT id FROM live_classes
      WHERE teacher_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

-- universities & admissions (read-only for everyone, admins can write)
CREATE POLICY "Anyone can view universities"
  ON universities FOR SELECT USING (TRUE);
CREATE POLICY "Admins can manage universities"
  ON universities FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  );
CREATE POLICY "Anyone can view admissions"
  ON admissions FOR SELECT USING (TRUE);
CREATE POLICY "Admins can manage admissions"
  ON admissions FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  );

-- language_courses & language_lessons
CREATE POLICY "Anyone can view language courses"
  ON language_courses FOR SELECT USING (TRUE);
CREATE POLICY "Admins can manage language courses"
  ON language_courses FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  );
CREATE POLICY "Anyone can view language lessons"
  ON language_lessons FOR SELECT USING (TRUE);
CREATE POLICY "Admins can manage language lessons"
  ON language_lessons FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  );

-- marketplace_products
CREATE POLICY "Anyone can view available products"
  ON marketplace_products FOR SELECT USING (is_available = TRUE);
CREATE POLICY "Sellers can view own products"
  ON marketplace_products FOR SELECT USING (
    seller_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Authenticated users can create products"
  ON marketplace_products FOR INSERT WITH CHECK (
    seller_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Sellers can update own products"
  ON marketplace_products FOR UPDATE USING (
    seller_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Sellers can delete own products"
  ON marketplace_products FOR DELETE USING (
    seller_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

-- hostels
CREATE POLICY "Anyone can view available hostels"
  ON hostels FOR SELECT USING (is_available = TRUE);
CREATE POLICY "Owners can view own hostels"
  ON hostels FOR SELECT USING (
    owner_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Authenticated users can create hostel listings"
  ON hostels FOR INSERT WITH CHECK (
    owner_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Owners can update own hostels"
  ON hostels FOR UPDATE USING (
    owner_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

-- advertisements
CREATE POLICY "Anyone can view approved ads"
  ON advertisements FOR SELECT USING (status = 'approved');
CREATE POLICY "Advertisers can view own ads"
  ON advertisements FOR SELECT USING (
    advertiser_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Authenticated users can create ads"
  ON advertisements FOR INSERT WITH CHECK (
    advertiser_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Admins can update ad status"
  ON advertisements FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  );

-- payments
CREATE POLICY "Users can view own payments"
  ON payments FOR SELECT USING (
    user_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Users can create own payments"
  ON payments FOR INSERT WITH CHECK (
    user_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Admins can view all payments"
  ON payments FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  );

-- subscriptions
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT USING (
    user_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Users can create own subscriptions"
  ON subscriptions FOR INSERT WITH CHECK (
    user_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

-- notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT USING (
    user_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE USING (
    user_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

-- settings (admin only for write, all authenticated for read)
CREATE POLICY "Anyone can read settings"
  ON settings FOR SELECT USING (TRUE);
CREATE POLICY "Admins can manage settings"
  ON settings FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = auth.uid() AND p.role = 'admin')
  );

-- ============================================================
-- STORAGE BUCKETS (create via Supabase dashboard or CLI)
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars',           'avatars',           TRUE);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('course-thumbnails', 'course-thumbnails', TRUE);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('lesson-files',      'lesson-files',      FALSE);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('language-audio',    'language-audio',    FALSE);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('product-images',    'product-images',    TRUE);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('hostel-images',     'hostel-images',     TRUE);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('ad-images',         'ad-images',         TRUE);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('university-logos',  'university-logos',  TRUE);
