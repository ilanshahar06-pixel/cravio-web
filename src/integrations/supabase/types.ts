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
      ai_usage_daily: {
        Row: {
          count: number
          day: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          day: string
          kind: string
          user_id: string
        }
        Update: {
          count?: number
          day?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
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
      arcade_challenges: {
        Row: {
          brief: string | null
          created_at: string
          ends_at: string
          id: string
          starts_at: string
          theme: string
          title: string | null
          voting_open: boolean
          week_key: string
        }
        ComputedFields: never
        Insert: {
          brief?: string | null
          created_at?: string
          ends_at: string
          id?: string
          starts_at: string
          theme: string
          title?: string | null
          voting_open?: boolean
          week_key: string
        }
        Update: {
          brief?: string | null
          created_at?: string
          ends_at?: string
          id?: string
          starts_at?: string
          theme?: string
          title?: string | null
          voting_open?: boolean
          week_key?: string
        }
        Relationships: []
      }
      arcade_comments: {
        Row: {
          body: string
          created_at: string
          game_key: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          game_key: string
          id?: string
          user_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          game_key?: string
          id?: string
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
      billing_compensation_caps: {
        Row: {
          daily_cap: number
          staff_user_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          daily_cap?: number
          staff_user_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          daily_cap?: number
          staff_user_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      billing_compensation_grants: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: string
          staff_user_id: string
          target_user_id: string
          ticket_code: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason: string
          staff_user_id: string
          target_user_id: string
          ticket_code?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          staff_user_id?: string
          target_user_id?: string
          ticket_code?: string | null
        }
        Relationships: []
      }
      challenge_entries: {
        Row: {
          challenge_id: string
          created_at: string
          hidden: boolean
          id: string
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          created_at?: string
          hidden?: boolean
          id?: string
          project_id: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          created_at?: string
          hidden?: boolean
          id?: string
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_entries_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "arcade_challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_votes: {
        Row: {
          created_at: string
          entry_id: string
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_id: string
          voter_id: string
        }
        Update: {
          created_at?: string
          entry_id?: string
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_votes_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "challenge_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string | null
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id?: string | null
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string | null
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      creation_cloud_rate: {
        Row: {
          actor_id: string
          minute: string
          writes: number
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          minute: string
          writes?: number
        }
        Update: {
          actor_id?: string
          minute?: string
          writes?: number
        }
        Relationships: []
      }
      creation_cloud_settings: {
        Row: {
          project_id: string
          shared_link: boolean
          shared_publish: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          project_id: string
          shared_link?: boolean
          shared_publish?: boolean
          updated_at?: string
        }
        Update: {
          project_id?: string
          shared_link?: boolean
          shared_publish?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "creation_cloud_settings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creation_cloud_state: {
        Row: {
          id: string
          key: string
          owner_id: string
          project_id: string
          scope: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          owner_id: string
          project_id: string
          scope: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          id?: string
          key?: string
          owner_id?: string
          project_id?: string
          scope?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "creation_cloud_state_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creation_daily_stats: {
        Row: {
          day: string
          opens: number
          plays: number
          project_id: string
          remixes: number
        }
        ComputedFields: never
        Insert: {
          day: string
          opens?: number
          plays?: number
          project_id: string
          remixes?: number
        }
        Update: {
          day?: string
          opens?: number
          plays?: number
          project_id?: string
          remixes?: number
        }
        Relationships: [
          {
            foreignKeyName: "creation_daily_stats_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creation_event_dedupe: {
        Row: {
          day: string
          key: string
          kind: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          key: string
          kind: string
          project_id: string
        }
        Update: {
          day?: string
          key?: string
          kind?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creation_event_dedupe_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creation_likes: {
        Row: {
          created_at: string
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          project_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creation_likes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creation_remixes: {
        Row: {
          created_at: string
          remix_id: string
          remixer_id: string
          source_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          remix_id: string
          remixer_id: string
          source_id: string
        }
        Update: {
          created_at?: string
          remix_id?: string
          remixer_id?: string
          source_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creation_remixes_remix_id_fkey"
            columns: ["remix_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creation_remixes_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_activity: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          kind: string
          project_id: string
          project_name: string
          publish_slug: string | null
          read_at: string | null
          recipient_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          kind: string
          project_id: string
          project_name: string
          publish_slug?: string | null
          read_at?: string | null
          recipient_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          kind?: string
          project_id?: string
          project_name?: string
          publish_slug?: string | null
          read_at?: string | null
          recipient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_activity_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_collection_items: {
        Row: {
          added_at: string
          collection_id: string
          position: number
          project_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          collection_id: string
          position?: number
          project_id: string
        }
        Update: {
          added_at?: string
          collection_id?: string
          position?: number
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "creator_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_collection_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_collections: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_featured: boolean
          is_public: boolean
          owner_id: string
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_featured?: boolean
          is_public?: boolean
          owner_id: string
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_featured?: boolean
          is_public?: boolean
          owner_id?: string
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      creator_feedback: {
        Row: {
          created_at: string
          creator_user_id: string
          id: string
          is_read: boolean
          kind: string
          message: string
          project_id: string
          sender_user_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_user_id: string
          id?: string
          is_read?: boolean
          kind: string
          message: string
          project_id: string
          sender_user_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          creator_user_id?: string
          id?: string
          is_read?: boolean
          kind?: string
          message?: string
          project_id?: string
          sender_user_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_feedback_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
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
          verified_at: string | null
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
          verified_at?: string | null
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
          verified_at?: string | null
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
      marketplace_entitlements: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          listing_id: string
          price_paid_cents: number
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          listing_id: string
          price_paid_cents?: number
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          listing_id?: string
          price_paid_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_entitlements_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_listings: {
        Row: {
          category: string
          cover_url: string | null
          created_at: string
          currency: string
          description: string
          id: string
          moderated_at: string | null
          moderation_note: string | null
          moderation_status: string
          price_cents: number
          project_id: string | null
          seller_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          cover_url?: string | null
          created_at?: string
          currency?: string
          description?: string
          id?: string
          moderated_at?: string | null
          moderation_note?: string | null
          moderation_status?: string
          price_cents?: number
          project_id?: string | null
          seller_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          cover_url?: string | null
          created_at?: string
          currency?: string
          description?: string
          id?: string
          moderated_at?: string | null
          moderation_note?: string | null
          moderation_status?: string
          price_cents?: number
          project_id?: string | null
          seller_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_listings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_box_claims: {
        Row: {
          applied: string
          created_at: string
          prize_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          applied: string
          created_at?: string
          prize_id: string
          user_id: string
        }
        Update: {
          applied?: string
          created_at?: string
          prize_id?: string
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
          moderated_at: string | null
          moderation_note: string | null
          moderation_status: string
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
          moderated_at?: string | null
          moderation_note?: string | null
          moderation_status?: string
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
          moderated_at?: string | null
          moderation_note?: string | null
          moderation_status?: string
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
      score_challenge_attempts: {
        Row: {
          beat_target: boolean
          challenge_id: string
          challenger_name: string
          challenger_user_id: string
          created_at: string
          id: string
          score: number
        }
        ComputedFields: never
        Insert: {
          beat_target?: boolean
          challenge_id: string
          challenger_name: string
          challenger_user_id: string
          created_at?: string
          id?: string
          score: number
        }
        Update: {
          beat_target?: boolean
          challenge_id?: string
          challenger_name?: string
          challenger_user_id?: string
          created_at?: string
          id?: string
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "score_challenge_attempts_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "score_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      score_challenges: {
        Row: {
          code: string
          created_at: string
          creator_name: string
          creator_user_id: string
          expires_at: string
          game_key: string | null
          id: string
          project_id: string | null
          target_score: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          creator_name: string
          creator_user_id: string
          expires_at: string
          game_key?: string | null
          id?: string
          project_id?: string | null
          target_score: number
        }
        Update: {
          code?: string
          created_at?: string
          creator_name?: string
          creator_user_id?: string
          expires_at?: string
          game_key?: string | null
          id?: string
          project_id?: string | null
          target_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "score_challenges_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_audit_logs: {
        Row: {
          action: string
          created_at: string
          details: NonNullable<Json>
          id: string
          staff_user_id: string
          target_id: string | null
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          staff_user_id: string
          target_id?: string | null
          target_type: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          staff_user_id?: string
          target_id?: string | null
          target_type?: string
        }
        Relationships: []
      }
      staff_login_attempts: {
        Row: {
          failures: number
          username: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          failures?: number
          username: string
          window_start?: string
        }
        Update: {
          failures?: number
          username?: string
          window_start?: string
        }
        Relationships: []
      }
      staff_profiles: {
        Row: {
          created_at: string
          created_by: string | null
          disabled_at: string | null
          display_name: string
          is_active: boolean
          must_change_password: boolean
          role: string
          staff_code: string
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          disabled_at?: string | null
          display_name: string
          is_active?: boolean
          must_change_password?: boolean
          role: string
          staff_code: string
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          disabled_at?: string | null
          display_name?: string
          is_active?: boolean
          must_change_password?: boolean
          role?: string
          staff_code?: string
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          sender_id: string | null
          sender_type: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_type: string
          ticket_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_type?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          assigned_to: string | null
          category: string
          contact_email: string
          created_at: string
          creation_ref: string | null
          id: string
          status: string
          subject: string
          ticket_code: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          category: string
          contact_email: string
          created_at?: string
          creation_ref?: string | null
          id?: string
          status?: string
          subject: string
          ticket_code?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          assigned_to?: string | null
          category?: string
          contact_email?: string
          created_at?: string
          creation_ref?: string | null
          id?: string
          status?: string
          subject?: string
          ticket_code?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_credits: {
        Row: {
          bonus_credits: number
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
          bonus_credits?: number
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
          bonus_credits?: number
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
      user_roles: {
        Row: {
          created_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_bonus_credits: {
        Args: { p_amount: number; p_user: string }
        Returns: number
      }
      bump_ai_usage: {
        Args: { p_kind: string; p_user: string }
        Returns: number
      }
      challenge_project_is_public: {
        Args: { project: string }
        Returns: boolean
      }
      claim_mystery_prize: {
        Args: { p_prize: string; p_user: string }
        Returns: string
      }
      cloud_state_put: {
        Args: {
          p_actor: string
          p_key: string
          p_owner: string
          p_project: string
          p_scope: string
          p_value: Json
        }
        Returns: undefined
      }
      creator_follower_count: { Args: { creator: string }; Returns: number }
      grant_compensation_credits: {
        Args: {
          p_amount: number
          p_capped: boolean
          p_reason: string
          p_staff: string
          p_target: string
          p_ticket: string
        }
        Returns: number
      }
      has_staff_role: {
        Args: { roles: string[]; uid: string }
        Returns: boolean
      }
      is_admin: { Args: { uid: string }; Returns: boolean }
      is_billing: { Args: { uid: string }; Returns: boolean }
      is_community_manager: { Args: { uid: string }; Returns: boolean }
      is_moderator: { Args: { uid: string }; Returns: boolean }
      is_staff: { Args: { uid: string }; Returns: boolean }
      is_staff_admin: { Args: { uid: string }; Returns: boolean }
      is_support: { Args: { uid: string }; Returns: boolean }
      record_creation_event: {
        Args: { p_key: string; p_kind: string; p_project: string }
        Returns: boolean
      }
      staff_find_user_by_email: { Args: { p_email: string }; Returns: string }
      staff_login_register: {
        Args: { p_failed: boolean; p_username: string }
        Returns: number
      }
      staff_mailbox_proven: { Args: { uid: string }; Returns: boolean }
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
