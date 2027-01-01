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
      app_owner_accounts: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      arcade_game_scores: {
        Row: {
          created_at: string
          game_key: string
          id: string
          run_id: string | null
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_key: string
          id?: string
          run_id?: string | null
          score: number
          user_id: string
        }
        Update: {
          created_at?: string
          game_key?: string
          id?: string
          run_id?: string | null
          score?: number
          user_id?: string
        }
        Relationships: []
      }
      creator_follow_counts: {
        Row: {
          creator_id: string
          follower_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          creator_id: string
          follower_count?: number
          updated_at?: string
        }
        Update: {
          creator_id?: string
          follower_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      creator_follows: {
        Row: {
          created_at: string
          creator_id: string
          follower_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id: string
          follower_id: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          follower_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_follows_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creator_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      creator_notifications: {
        Row: {
          created_at: string
          creator_id: string
          id: string
          project_id: string
          project_name: string
          publish_slug: string
          read_at: string | null
          recipient_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id: string
          id?: string
          project_id: string
          project_name: string
          publish_slug: string
          read_at?: string | null
          recipient_id: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          id?: string
          project_id?: string
          project_name?: string
          publish_slug?: string
          read_at?: string | null
          recipient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_notifications_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creator_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "creator_notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_profiles: {
        Row: {
          bio: string | null
          created_at: string
          display_name: string
          flagship_creator: boolean
          top5_streak: number
          top5_weeks: number
          total_views: number | null
          user_id: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          display_name: string
          flagship_creator?: boolean
          top5_streak?: number
          top5_weeks?: number
          total_views?: number | null
          user_id: string
          verified?: boolean
        }
        Update: {
          bio?: string | null
          created_at?: string
          display_name?: string
          flagship_creator?: boolean
          top5_streak?: number
          top5_weeks?: number
          total_views?: number | null
          user_id?: string
          verified?: boolean
        }
        Relationships: []
      }
      game_runs: {
        Row: {
          ended_at: string | null
          game_key: string
          id: string
          score: number | null
          seconds: number | null
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ended_at?: string | null
          game_key: string
          id?: string
          score?: number | null
          seconds?: number | null
          started_at?: string
          user_id: string
        }
        Update: {
          ended_at?: string | null
          game_key?: string
          id?: string
          score?: number | null
          seconds?: number | null
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          advisory_chat: NonNullable<Json>
          category: string
          code: string
          cover_url: string | null
          created_at: string
          gen_error: string | null
          gen_started_at: string | null
          gen_status: string
          id: string
          is_published: boolean
          name: string
          owner_id: string
          prompts_history: NonNullable<Json>
          publish_slug: string | null
          published_at: string | null
          remix_locked: boolean
          share_id: string
          share_permission: string
          tagline: string
          thumbnail_url: string | null
          updated_at: string
          versions: NonNullable<Json>
          white_label: boolean
        }
        ComputedFields: never
        Insert: {
          advisory_chat?: NonNullable<Json>
          category?: string
          code?: string
          cover_url?: string | null
          created_at?: string
          gen_error?: string | null
          gen_started_at?: string | null
          gen_status?: string
          id?: string
          is_published?: boolean
          name?: string
          owner_id: string
          prompts_history?: NonNullable<Json>
          publish_slug?: string | null
          published_at?: string | null
          remix_locked?: boolean
          share_id?: string
          share_permission?: string
          tagline?: string
          thumbnail_url?: string | null
          updated_at?: string
          versions?: NonNullable<Json>
          white_label?: boolean
        }
        Update: {
          advisory_chat?: NonNullable<Json>
          category?: string
          code?: string
          cover_url?: string | null
          created_at?: string
          gen_error?: string | null
          gen_started_at?: string | null
          gen_status?: string
          id?: string
          is_published?: boolean
          name?: string
          owner_id?: string
          prompts_history?: NonNullable<Json>
          publish_slug?: string | null
          published_at?: string | null
          remix_locked?: boolean
          share_id?: string
          share_permission?: string
          tagline?: string
          thumbnail_url?: string | null
          updated_at?: string
          versions?: NonNullable<Json>
          white_label?: boolean
        }
        Relationships: []
      }
      user_credits: {
        Row: {
          created_at: string
          fixes_day: string | null
          fixes_today: number
          last_reset_day: string
          plan: string
          pro_until: string | null
          updated_at: string
          used_today: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fixes_day?: string | null
          fixes_today?: number
          last_reset_day?: string
          plan?: string
          pro_until?: string | null
          updated_at?: string
          used_today?: number
          user_id: string
        }
        Update: {
          created_at?: string
          fixes_day?: string | null
          fixes_today?: number
          last_reset_day?: string
          plan?: string
          pro_until?: string | null
          updated_at?: string
          used_today?: number
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      creator_follower_count: { Args: { creator: string }; Returns: number }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
