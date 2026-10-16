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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      circle_invites: {
        Row: {
          circle_id: string
          created_at: string
          created_by: string
          expires_at: string
          token: string
        }
        Insert: {
          circle_id: string
          created_at?: string
          created_by: string
          expires_at?: string
          token?: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          created_by?: string
          expires_at?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_invites_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "circle_invites_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_members: {
        Row: {
          circle_id: string
          joined_at: string
          user_id: string
        }
        Insert: {
          circle_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          circle_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_members_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "circle_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      circles: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          owner_id: string
          program_name: string
          program_type: string
          program_url: string | null
          topic: string
          visibility: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          owner_id: string
          program_name?: string
          program_type?: string
          program_url?: string | null
          topic: string
          visibility?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          owner_id?: string
          program_name?: string
          program_type?: string
          program_url?: string | null
          topic?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "circles_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contribution_helpful: {
        Row: {
          created_at: string
          id: string
          marker_id: string
          post_id: string | null
          resource_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          marker_id: string
          post_id?: string | null
          resource_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          marker_id?: string
          post_id?: string | null
          resource_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contribution_helpful_marker_id_fkey"
            columns: ["marker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contribution_helpful_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contribution_helpful_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          archived_at: string | null
          created_at: string
          field: Database["public"]["Enums"]["learning_field"] | null
          id: string
          platform: string
          title: string
          total_units: number | null
          url: string | null
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          field?: Database["public"]["Enums"]["learning_field"] | null
          id?: string
          platform: string
          title: string
          total_units?: number | null
          url?: string | null
          user_id: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          field?: Database["public"]["Enums"]["learning_field"] | null
          id?: string
          platform?: string
          title?: string
          total_units?: number | null
          url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_attendees: {
        Row: {
          session_id: string
          user_id: string
        }
        Insert: {
          session_id: string
          user_id: string
        }
        Update: {
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_attendees_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "group_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_attendees_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_sessions: {
        Row: {
          circle_id: string
          created_at: string
          focus: string
          id: string
          meeting_url: string | null
          planned_minutes: number
          resource_id: string | null
          scheduled_at: string
          timezone: string
          title: string
          user_id: string
        }
        Insert: {
          circle_id: string
          created_at?: string
          focus: string
          id?: string
          meeting_url?: string | null
          planned_minutes: number
          resource_id?: string | null
          scheduled_at: string
          timezone: string
          title: string
          user_id: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          focus?: string
          id?: string
          meeting_url?: string | null
          planned_minutes?: number
          resource_id?: string | null
          scheduled_at?: string
          timezone?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_sessions_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_sessions_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_connections: {
        Row: {
          created_at: string
          external_account_id: string
          id: string
          last_synced_at: string | null
          module_completion_enabled: boolean
          provider: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          external_account_id: string
          id?: string
          last_synced_at?: string | null
          module_completion_enabled?: boolean
          provider: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          external_account_id?: string
          id?: string
          last_synced_at?: string | null
          module_completion_enabled?: boolean
          provider?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_xp_events: {
        Row: {
          awarded_at: string
          completion_id: string
          id: string
          kind: string
          points: number
          rule_version: string
          user_id: string
        }
        Insert: {
          awarded_at?: string
          completion_id: string
          id?: string
          kind: string
          points: number
          rule_version?: string
          user_id: string
        }
        Update: {
          awarded_at?: string
          completion_id?: string
          id?: string
          kind?: string
          points?: number
          rule_version?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_xp_events_completion_id_user_id_fkey"
            columns: ["completion_id", "user_id"]
            isOneToOne: false
            referencedRelation: "provider_module_completions"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "learning_xp_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          href: string
          id: string
          kind: string
          read_at: string | null
          source_key: string
          title: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          href: string
          id?: string
          kind: string
          read_at?: string | null
          source_key: string
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          href?: string
          id?: string
          kind?: string
          read_at?: string | null
          source_key?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_bookmarks: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_bookmarks_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_bookmarks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          body: string
          circle_id: string
          created_at: string
          id: string
          kind: string
          parent_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          body: string
          circle_id: string
          created_at?: string
          id?: string
          kind?: string
          parent_id?: string | null
          title?: string
          user_id: string
        }
        Update: {
          body?: string
          circle_id?: string
          created_at?: string
          id?: string
          kind?: string
          parent_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_parent_id_circle_id_fkey"
            columns: ["parent_id", "circle_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id", "circle_id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          bio: string
          created_at: string
          daily_goal_minutes: number | null
          display_name: string
          id: string
          interests: string[]
          learning_goal: string | null
          notification_preferences: Json
          onboarding_course_id: string | null
          onboarding_step: number
          preferred_study_days: number[]
          preferred_study_time: string | null
          timezone: string
          weekly_goal_minutes: number
        }
        Insert: {
          bio?: string
          created_at?: string
          daily_goal_minutes?: number | null
          display_name?: string
          id: string
          interests?: string[]
          learning_goal?: string | null
          notification_preferences?: Json
          onboarding_course_id?: string | null
          onboarding_step?: number
          preferred_study_days?: number[]
          preferred_study_time?: string | null
          timezone?: string
          weekly_goal_minutes?: number
        }
        Update: {
          bio?: string
          created_at?: string
          daily_goal_minutes?: number | null
          display_name?: string
          id?: string
          interests?: string[]
          learning_goal?: string | null
          notification_preferences?: Json
          onboarding_course_id?: string | null
          onboarding_step?: number
          preferred_study_days?: number[]
          preferred_study_time?: string | null
          timezone?: string
          weekly_goal_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_course_owner"
            columns: ["onboarding_course_id", "id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      provider_module_completions: {
        Row: {
          completed_at: string
          connection_id: string
          course_id: string | null
          external_course_id: string
          external_module_id: string
          id: string
          module_title: string
          recorded_at: string
          retracted_at: string | null
          retraction_reason: string | null
          user_id: string
        }
        Insert: {
          completed_at: string
          connection_id: string
          course_id?: string | null
          external_course_id: string
          external_module_id: string
          id?: string
          module_title: string
          recorded_at?: string
          retracted_at?: string | null
          retraction_reason?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string
          connection_id?: string
          course_id?: string | null
          external_course_id?: string
          external_module_id?: string
          id?: string
          module_title?: string
          recorded_at?: string
          retracted_at?: string | null
          retraction_reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_module_completions_connection_id_user_id_fkey"
            columns: ["connection_id", "user_id"]
            isOneToOne: false
            referencedRelation: "learning_connections"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "provider_module_completions_course_id_user_id_fkey"
            columns: ["course_id", "user_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "provider_module_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_accounts: {
        Row: {
          created_at: string
          opted_in: boolean
          scoring_timezone: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          opted_in?: boolean
          scoring_timezone?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          opted_in?: boolean
          scoring_timezone?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ranking_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_award_history: {
        Row: {
          active: boolean
          award_id: string
          changed_at: string
          credited_date: string
          eligible: boolean
          id: number
          points: number
          user_id: string
        }
        Insert: {
          active: boolean
          award_id: string
          changed_at?: string
          credited_date: string
          eligible: boolean
          id?: never
          points: number
          user_id: string
        }
        Update: {
          active?: boolean
          award_id?: string
          changed_at?: string
          credited_date?: string
          eligible?: boolean
          id?: never
          points?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ranking_award_history_award_id_fkey"
            columns: ["award_id"]
            isOneToOne: false
            referencedRelation: "ranking_awards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranking_award_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_awards: {
        Row: {
          active: boolean
          circle_id: string | null
          created_at: string
          credited_date: string
          eligible: boolean
          field: Database["public"]["Enums"]["learning_field"] | null
          id: string
          kind: string
          points: number
          rule_version: string
          session_id: string | null
          source_key: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          circle_id?: string | null
          created_at?: string
          credited_date: string
          eligible: boolean
          field?: Database["public"]["Enums"]["learning_field"] | null
          id?: string
          kind: string
          points: number
          rule_version?: string
          session_id?: string | null
          source_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          circle_id?: string | null
          created_at?: string
          credited_date?: string
          eligible?: boolean
          field?: Database["public"]["Enums"]["learning_field"] | null
          id?: string
          kind?: string
          points?: number
          rule_version?: string
          session_id?: string | null
          source_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ranking_awards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_days: {
        Row: {
          actual_minutes: number
          eligible: boolean
          selected_days: number[]
          study_date: string
          target_minutes: number | null
          timezone: string
          user_id: string
          verified_modules: number
        }
        Insert: {
          actual_minutes?: number
          eligible: boolean
          selected_days: number[]
          study_date: string
          target_minutes?: number | null
          timezone: string
          user_id: string
          verified_modules?: number
        }
        Update: {
          actual_minutes?: number
          eligible?: boolean
          selected_days?: number[]
          study_date?: string
          target_minutes?: number | null
          timezone?: string
          user_id?: string
          verified_modules?: number
        }
        Relationships: [
          {
            foreignKeyName: "ranking_days_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_bookmarks: {
        Row: {
          created_at: string
          resource_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          resource_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          resource_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resource_bookmarks_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_bookmarks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      resources: {
        Row: {
          circle_id: string
          content: string
          created_at: string
          description: string
          file_name: string | null
          file_size: number | null
          file_type: string | null
          id: string
          kind: string
          title: string
          user_id: string
        }
        Insert: {
          circle_id: string
          content: string
          created_at?: string
          description?: string
          file_name?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          kind: string
          title: string
          user_id: string
        }
        Update: {
          circle_id?: string
          content?: string
          created_at?: string
          description?: string
          file_name?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          kind?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resources_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resources_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rest_days: {
        Row: {
          date: string
          user_id: string
          week_start: string
        }
        Insert: {
          date: string
          user_id: string
          week_start: string
        }
        Update: {
          date?: string
          user_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "rest_days_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_milestones: {
        Row: {
          circle_id: string
          created_at: string
          description: string
          id: string
          resource_id: string | null
          target_date: string | null
          title: string
          user_id: string
        }
        Insert: {
          circle_id: string
          created_at?: string
          description?: string
          id?: string
          resource_id?: string | null
          target_date?: string | null
          title: string
          user_id: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          description?: string
          id?: string
          resource_id?: string | null
          target_date?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_milestones_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shared_milestones_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shared_milestones_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      study_sessions: {
        Row: {
          actual_minutes: number
          completed_at: string | null
          completed_date: string | null
          completed_units: number
          course_id: string
          created_at: string
          id: string
          planned_minutes: number
          reflection: string
          scheduled_at: string
          topic: string
          user_id: string
          xp_field: Database["public"]["Enums"]["learning_field"] | null
        }
        Insert: {
          actual_minutes?: number
          completed_at?: string | null
          completed_date?: string | null
          completed_units?: number
          course_id: string
          created_at?: string
          id?: string
          planned_minutes: number
          reflection?: string
          scheduled_at: string
          topic: string
          user_id: string
          xp_field?: Database["public"]["Enums"]["learning_field"] | null
        }
        Update: {
          actual_minutes?: number
          completed_at?: string | null
          completed_date?: string | null
          completed_units?: number
          course_id?: string
          created_at?: string
          id?: string
          planned_minutes?: number
          reflection?: string
          scheduled_at?: string
          topic?: string
          user_id?: string
          xp_field?: Database["public"]["Enums"]["learning_field"] | null
        }
        Relationships: [
          {
            foreignKeyName: "study_sessions_course_id_user_id_fkey"
            columns: ["course_id", "user_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "study_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_circle_invite: { Args: { invite_token: string }; Returns: string }
      community_member_directory: {
        Args: never
        Returns: {
          circle_id: string
          display_name: string
          joined_at: string
          user_id: string
        }[]
      }
      complete_session: {
        Args: { minutes: number; note?: string; target: string; units: number }
        Returns: {
          actual_minutes: number
          completed_at: string | null
          completed_date: string | null
          completed_units: number
          course_id: string
          created_at: string
          id: string
          planned_minutes: number
          reflection: string
          scheduled_at: string
          topic: string
          user_id: string
          xp_field: Database["public"]["Enums"]["learning_field"] | null
        }
        SetofOptions: {
          from: "*"
          to: "study_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      contribution_helpful_summary: { Args: never; Returns: Json }
      create_circle_invite: { Args: { target: string }; Returns: string }
      disconnect_learning_connection: {
        Args: { p_connection_id: string }
        Returns: undefined
      }
      join_circle: { Args: { target: string }; Returns: undefined }
      learner_public_profile: {
        Args: { target: string }
        Returns: {
          bio: string
          display_name: string
          id: string
          interests: string[]
        }[]
      }
      leave_circle: { Args: { target: string }; Returns: undefined }
      ranking_personal_summary: { Args: never; Returns: Json }
      ranking_standings: {
        Args: {
          p_circle?: string
          p_field?: string
          p_offset?: number
          p_period?: string
        }
        Returns: Json
      }
      read_circle_invite: {
        Args: { invite_token: string }
        Returns: {
          circle_id: string
          name: string
          topic: string
        }[]
      }
      record_provider_module: {
        Args: {
          p_completed_at: string
          p_connection_id: string
          p_course_id: string
          p_external_course_id: string
          p_external_module_id: string
          p_module_title: string
        }
        Returns: string
      }
      record_rest_day: {
        Args: never
        Returns: {
          date: string
          user_id: string
          week_start: string
        }
        SetofOptions: {
          from: "*"
          to: "rest_days"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      retract_provider_module: {
        Args: { p_completion_id: string; p_reason: string }
        Returns: undefined
      }
      save_onboarding: {
        Args: { payload: Json; target_step: number }
        Returns: {
          bio: string
          created_at: string
          daily_goal_minutes: number | null
          display_name: string
          id: string
          interests: string[]
          learning_goal: string | null
          notification_preferences: Json
          onboarding_course_id: string | null
          onboarding_step: number
          preferred_study_days: number[]
          preferred_study_time: string | null
          timezone: string
          weekly_goal_minutes: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_contribution_helpful: {
        Args: { p_helpful?: boolean; p_post?: string; p_resource?: string }
        Returns: undefined
      }
      set_ranking_participation: {
        Args: { p_enabled: boolean }
        Returns: undefined
      }
      skip_onboarding_preferences: { Args: never; Returns: number }
    }
    Enums: {
      learning_field:
        | "Arts and Humanities"
        | "Business"
        | "Computer Science"
        | "Data Science"
        | "Health"
        | "Information Technology"
        | "Language Learning"
        | "Math and Logic"
        | "Personal Development"
        | "Physical Science and Engineering"
        | "Social Sciences"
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
    Enums: {
      learning_field: [
        "Arts and Humanities",
        "Business",
        "Computer Science",
        "Data Science",
        "Health",
        "Information Technology",
        "Language Learning",
        "Math and Logic",
        "Personal Development",
        "Physical Science and Engineering",
        "Social Sciences",
      ],
    },
  },
} as const

