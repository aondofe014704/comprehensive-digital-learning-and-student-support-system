export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          full_name: string | null;
          email: string | null;
          role: 'student' | 'teacher' | 'admin';
          avatar_url: string | null;
          phone: string | null;
          bio: string | null;
          institution: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          full_name?: string | null;
          email?: string | null;
          role?: 'student' | 'teacher' | 'admin';
          avatar_url?: string | null;
          phone?: string | null;
          bio?: string | null;
          institution?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          full_name?: string | null;
          email?: string | null;
          role?: 'student' | 'teacher' | 'admin';
          avatar_url?: string | null;
          phone?: string | null;
          bio?: string | null;
          institution?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      courses: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          subject: string | null;
          teacher_id: string;
          thumbnail_url: string | null;
          is_premium: boolean;
          price: number | null;
          currency: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          subject?: string | null;
          teacher_id: string;
          thumbnail_url?: string | null;
          is_premium?: boolean;
          price?: number | null;
          currency?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          subject?: string | null;
          teacher_id?: string;
          thumbnail_url?: string | null;
          is_premium?: boolean;
          price?: number | null;
          currency?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      lessons: {
        Row: {
          id: string;
          course_id: string;
          title: string;
          description: string | null;
          lesson_type: 'video' | 'audio' | 'pdf';
          file_url: string | null;
          duration_seconds: number | null;
          order_index: number;
          is_premium: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          title: string;
          description?: string | null;
          lesson_type: 'video' | 'audio' | 'pdf';
          file_url?: string | null;
          duration_seconds?: number | null;
          order_index?: number;
          is_premium?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          course_id?: string;
          title?: string;
          description?: string | null;
          lesson_type?: 'video' | 'audio' | 'pdf';
          file_url?: string | null;
          duration_seconds?: number | null;
          order_index?: number;
          is_premium?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      exams: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          subject: string | null;
          teacher_id: string;
          duration_minutes: number;
          pass_score: number;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          subject?: string | null;
          teacher_id: string;
          duration_minutes?: number;
          pass_score?: number;
          is_published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          subject?: string | null;
          teacher_id?: string;
          duration_minutes?: number;
          pass_score?: number;
          is_published?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          id: string;
          exam_id: string;
          question_text: string;
          option_a: string;
          option_b: string;
          option_c: string;
          option_d: string;
          correct_option: 'a' | 'b' | 'c' | 'd';
          explanation: string | null;
          difficulty: 'easy' | 'medium' | 'hard';
          created_at: string;
        };
        Insert: {
          id?: string;
          exam_id: string;
          question_text: string;
          option_a: string;
          option_b: string;
          option_c: string;
          option_d: string;
          correct_option: 'a' | 'b' | 'c' | 'd';
          explanation?: string | null;
          difficulty?: 'easy' | 'medium' | 'hard';
          created_at?: string;
        };
        Update: {
          id?: string;
          exam_id?: string;
          question_text?: string;
          option_a?: string;
          option_b?: string;
          option_c?: string;
          option_d?: string;
          correct_option?: 'a' | 'b' | 'c' | 'd';
          explanation?: string | null;
          difficulty?: 'easy' | 'medium' | 'hard';
          created_at?: string;
        };
        Relationships: [];
      };
      exam_attempts: {
        Row: {
          id: string;
          exam_id: string;
          student_id: string;
          started_at: string;
          submitted_at: string | null;
          score: number | null;
          total_questions: number;
          passed: boolean | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          exam_id: string;
          student_id: string;
          started_at?: string;
          submitted_at?: string | null;
          score?: number | null;
          total_questions?: number;
          passed?: boolean | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          exam_id?: string;
          student_id?: string;
          started_at?: string;
          submitted_at?: string | null;
          score?: number | null;
          total_questions?: number;
          passed?: boolean | null;
          created_at?: string;
        };
        Relationships: [];
      };
      attempt_answers: {
        Row: {
          id: string;
          attempt_id: string;
          question_id: string;
          selected_option: 'a' | 'b' | 'c' | 'd' | null;
          is_correct: boolean | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          question_id: string;
          selected_option?: 'a' | 'b' | 'c' | 'd' | null;
          is_correct?: boolean | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          attempt_id?: string;
          question_id?: string;
          selected_option?: 'a' | 'b' | 'c' | 'd' | null;
          is_correct?: boolean | null;
          created_at?: string;
        };
        Relationships: [];
      };
      live_classes: {
        Row: {
          id: string;
          title: string;
          subject: string | null;
          teacher_id: string;
          scheduled_at: string;
          duration_minutes: number;
          jitsi_room_url: string | null;
          description: string | null;
          status: 'scheduled' | 'live' | 'ended';
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          subject?: string | null;
          teacher_id: string;
          scheduled_at: string;
          duration_minutes?: number;
          jitsi_room_url?: string | null;
          description?: string | null;
          status?: 'scheduled' | 'live' | 'ended';
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          subject?: string | null;
          teacher_id?: string;
          scheduled_at?: string;
          duration_minutes?: number;
          jitsi_room_url?: string | null;
          description?: string | null;
          status?: 'scheduled' | 'live' | 'ended';
          created_at?: string;
        };
        Relationships: [];
      };
      live_class_questions: {
        Row: {
          id: string;
          class_id: string;
          student_id: string;
          question_text: string;
          answered: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          student_id: string;
          question_text: string;
          answered?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          student_id?: string;
          question_text?: string;
          answered?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      universities: {
        Row: {
          id: string;
          name: string;
          state: string | null;
          type: 'federal' | 'state' | 'private';
          website_url: string | null;
          logo_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          state?: string | null;
          type?: 'federal' | 'state' | 'private';
          website_url?: string | null;
          logo_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          state?: string | null;
          type?: 'federal' | 'state' | 'private';
          website_url?: string | null;
          logo_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      admissions: {
        Row: {
          id: string;
          university_id: string;
          program: string;
          cut_off_score: number | null;
          requirements: string | null;
          session_year: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          university_id: string;
          program: string;
          cut_off_score?: number | null;
          requirements?: string | null;
          session_year?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          university_id?: string;
          program?: string;
          cut_off_score?: number | null;
          requirements?: string | null;
          session_year?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      language_courses: {
        Row: {
          id: string;
          language_name: string;
          title: string;
          description: string | null;
          is_premium: boolean;
          price: number | null;
          thumbnail_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          language_name: string;
          title: string;
          description?: string | null;
          is_premium?: boolean;
          price?: number | null;
          thumbnail_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          language_name?: string;
          title?: string;
          description?: string | null;
          is_premium?: boolean;
          price?: number | null;
          thumbnail_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      language_lessons: {
        Row: {
          id: string;
          language_course_id: string;
          title: string;
          audio_url: string | null;
          transcript: string | null;
          translation: string | null;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          language_course_id: string;
          title: string;
          audio_url?: string | null;
          transcript?: string | null;
          translation?: string | null;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          language_course_id?: string;
          title?: string;
          audio_url?: string | null;
          transcript?: string | null;
          translation?: string | null;
          order_index?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      marketplace_products: {
        Row: {
          id: string;
          seller_id: string;
          title: string;
          description: string | null;
          category: string | null;
          price: number;
          currency: string | null;
          images: string[] | null;
          contact_phone: string | null;
          contact_whatsapp: string | null;
          is_available: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          seller_id: string;
          title: string;
          description?: string | null;
          category?: string | null;
          price: number;
          currency?: string | null;
          images?: string[] | null;
          contact_phone?: string | null;
          contact_whatsapp?: string | null;
          is_available?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          seller_id?: string;
          title?: string;
          description?: string | null;
          category?: string | null;
          price?: number;
          currency?: string | null;
          images?: string[] | null;
          contact_phone?: string | null;
          contact_whatsapp?: string | null;
          is_available?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      hostels: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          address: string | null;
          state: string | null;
          price_per_year: number | null;
          images: string[] | null;
          amenities: string[] | null;
          contact_phone: string | null;
          contact_whatsapp: string | null;
          is_available: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          address?: string | null;
          state?: string | null;
          price_per_year?: number | null;
          images?: string[] | null;
          amenities?: string[] | null;
          contact_phone?: string | null;
          contact_whatsapp?: string | null;
          is_available?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          name?: string;
          address?: string | null;
          state?: string | null;
          price_per_year?: number | null;
          images?: string[] | null;
          amenities?: string[] | null;
          contact_phone?: string | null;
          contact_whatsapp?: string | null;
          is_available?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      advertisements: {
        Row: {
          id: string;
          advertiser_id: string;
          title: string;
          image_url: string | null;
          link_url: string | null;
          status: 'pending' | 'approved' | 'rejected';
          placement: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          advertiser_id: string;
          title: string;
          image_url?: string | null;
          link_url?: string | null;
          status?: 'pending' | 'approved' | 'rejected';
          placement?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          advertiser_id?: string;
          title?: string;
          image_url?: string | null;
          link_url?: string | null;
          status?: 'pending' | 'approved' | 'rejected';
          placement?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          amount: number;
          currency: string | null;
          reference: string;
          status: 'pending' | 'success' | 'failed';
          item_type: string | null;
          item_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          amount: number;
          currency?: string | null;
          reference: string;
          status?: 'pending' | 'success' | 'failed';
          item_type?: string | null;
          item_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          amount?: number;
          currency?: string | null;
          reference?: string;
          status?: 'pending' | 'success' | 'failed';
          item_type?: string | null;
          item_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          item_type: string;
          item_id: string;
          expires_at: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          item_type: string;
          item_id: string;
          expires_at?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          item_type?: string;
          item_id?: string;
          expires_at?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          body: string | null;
          type: string | null;
          is_read: boolean;
          data: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          body?: string | null;
          type?: string | null;
          is_read?: boolean;
          data?: Record<string, unknown> | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          body?: string | null;
          type?: string | null;
          is_read?: boolean;
          data?: Record<string, unknown> | null;
          created_at?: string;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          id: string;
          key: string;
          value: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          value?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          key?: string;
          value?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
};

// Convenience Row types
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Course = Database['public']['Tables']['courses']['Row'];
export type Lesson = Database['public']['Tables']['lessons']['Row'];
export type Exam = Database['public']['Tables']['exams']['Row'];
export type Question = Database['public']['Tables']['questions']['Row'];
export type ExamAttempt = Database['public']['Tables']['exam_attempts']['Row'];
export type AttemptAnswer = Database['public']['Tables']['attempt_answers']['Row'];
export type LiveClass = Database['public']['Tables']['live_classes']['Row'];
export type LiveClassQuestion = Database['public']['Tables']['live_class_questions']['Row'];
export type University = Database['public']['Tables']['universities']['Row'];
export type Admission = Database['public']['Tables']['admissions']['Row'];
export type LanguageCourse = Database['public']['Tables']['language_courses']['Row'];
export type LanguageLesson = Database['public']['Tables']['language_lessons']['Row'];
export type MarketplaceProduct = Database['public']['Tables']['marketplace_products']['Row'];
export type Hostel = Database['public']['Tables']['hostels']['Row'];
export type Advertisement = Database['public']['Tables']['advertisements']['Row'];
export type Payment = Database['public']['Tables']['payments']['Row'];
export type Subscription = Database['public']['Tables']['subscriptions']['Row'];
export type Notification = Database['public']['Tables']['notifications']['Row'];
export type AppSettings = Database['public']['Tables']['settings']['Row'];
