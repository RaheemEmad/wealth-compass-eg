export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      allocation_log: {
        Row: {
          breakdown: Json
          created_at: string
          date: string
          id: string
          surplus: number
          user_id: string
        }
        Insert: {
          breakdown: Json
          created_at?: string
          date?: string
          id?: string
          surplus: number
          user_id: string
        }
        Update: {
          breakdown?: Json
          created_at?: string
          date?: string
          id?: string
          surplus?: number
          user_id?: string
        }
        Relationships: []
      }
      allocation_rules: {
        Row: {
          phase: number
          splits: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          phase?: number
          splits?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          phase?: number
          splits?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      behavioral_assessments: {
        Row: {
          answer: string
          id: string
          question_id: string
          score: number
          taken_at: string
          user_id: string
        }
        Insert: {
          answer: string
          id?: string
          question_id: string
          score?: number
          taken_at?: string
          user_id: string
        }
        Update: {
          answer?: string
          id?: string
          question_id?: string
          score?: number
          taken_at?: string
          user_id?: string
        }
        Relationships: []
      }
      behavioral_pulse_checks: {
        Row: {
          followed_rules: boolean
          id: string
          impulsive_action: boolean
          month: string
          mood: string
          notes: string
          submitted_at: string
          user_id: string
        }
        Insert: {
          followed_rules?: boolean
          id?: string
          impulsive_action?: boolean
          month: string
          mood?: string
          notes?: string
          submitted_at?: string
          user_id: string
        }
        Update: {
          followed_rules?: boolean
          id?: string
          impulsive_action?: boolean
          month?: string
          mood?: string
          notes?: string
          submitted_at?: string
          user_id?: string
        }
        Relationships: []
      }
      decisions: {
        Row: {
          asset: string
          date: string
          id: string
          kind: string
          notes: string | null
          score: number
          user_id: string
          verdict: string
        }
        Insert: {
          asset: string
          date?: string
          id?: string
          kind: string
          notes?: string | null
          score: number
          user_id: string
          verdict: string
        }
        Update: {
          asset?: string
          date?: string
          id?: string
          kind?: string
          notes?: string | null
          score?: number
          user_id?: string
          verdict?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          date: string
          id: string
          user_id: string
        }
        Insert: {
          amount?: number
          category: string
          created_at?: string
          date?: string
          id?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          date?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      holdings: {
        Row: {
          amount_invested: number
          created_at: string
          current_value: number
          id: string
          name: string
          quantity: number | null
          ticker: string | null
          type: string
          user_id: string
        }
        Insert: {
          amount_invested?: number
          created_at?: string
          current_value?: number
          id?: string
          name: string
          quantity?: number | null
          ticker?: string | null
          type: string
          user_id: string
        }
        Update: {
          amount_invested?: number
          created_at?: string
          current_value?: number
          id?: string
          name?: string
          quantity?: number | null
          ticker?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      income_entries: {
        Row: {
          amount: number
          category: string
          created_at: string
          date: string
          id: string
          note: string | null
          user_id: string
        }
        Insert: {
          amount?: number
          category: string
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          user_id?: string
        }
        Relationships: []
      }
      insights: {
        Row: {
          created_at: string
          dismissed: boolean
          explanation: string
          generated_at: string
          headline: string
          id: string
          rule_key: string | null
          severity: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          dismissed?: boolean
          explanation?: string
          generated_at?: string
          headline: string
          id?: string
          rule_key?: string | null
          severity?: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          dismissed?: boolean
          explanation?: string
          generated_at?: string
          headline?: string
          id?: string
          rule_key?: string | null
          severity?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      learning_topics: {
        Row: {
          complete: boolean
          id: string
          notes: string
          position: number
          title: string
          topic_key: string
          user_id: string
        }
        Insert: {
          complete?: boolean
          id?: string
          notes?: string
          position?: number
          title: string
          topic_key: string
          user_id: string
        }
        Update: {
          complete?: boolean
          id?: string
          notes?: string
          position?: number
          title?: string
          topic_key?: string
          user_id?: string
        }
        Relationships: []
      }
      net_worth_history: {
        Row: {
          date: string
          id: string
          user_id: string
          value: number
        }
        Insert: {
          date: string
          id?: string
          user_id: string
          value: number
        }
        Update: {
          date?: string
          id?: string
          user_id?: string
          value?: number
        }
        Relationships: []
      }
      profile: {
        Row: {
          discipline_score: number
          emergency_fund: number
          has_debt: boolean
          knowledge_score: number
          monthly_expenses: number
          monthly_income: number
          risk_tolerance: string
          updated_at: string
          user_id: string
          years_investing: number
        }
        Insert: {
          discipline_score?: number
          emergency_fund?: number
          has_debt?: boolean
          knowledge_score?: number
          monthly_expenses?: number
          monthly_income?: number
          risk_tolerance?: string
          updated_at?: string
          user_id: string
          years_investing?: number
        }
        Update: {
          discipline_score?: number
          emergency_fund?: number
          has_debt?: boolean
          knowledge_score?: number
          monthly_expenses?: number
          monthly_income?: number
          risk_tolerance?: string
          updated_at?: string
          user_id?: string
          years_investing?: number
        }
        Relationships: []
      }
      reviews: {
        Row: {
          answers: Json
          date: string
          id: string
          kind: string
          user_id: string
        }
        Insert: {
          answers?: Json
          date?: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          answers?: Json
          date?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
