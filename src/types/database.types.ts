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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          access_role: Database["public"]["Enums"]["access_role"] | null
          color: string | null
          description_de: string | null
          description_en: string | null
          description_fr: string | null
          description_it: string | null
          id: number
          is_active: boolean | null
          name_de: string
          name_en: string | null
          name_fr: string | null
          name_it: string | null
        }
        Insert: {
          access_role?: Database["public"]["Enums"]["access_role"] | null
          color?: string | null
          description_de?: string | null
          description_en?: string | null
          description_fr?: string | null
          description_it?: string | null
          id?: number
          is_active?: boolean | null
          name_de: string
          name_en?: string | null
          name_fr?: string | null
          name_it?: string | null
        }
        Update: {
          access_role?: Database["public"]["Enums"]["access_role"] | null
          color?: string | null
          description_de?: string | null
          description_en?: string | null
          description_fr?: string | null
          description_it?: string | null
          id?: number
          is_active?: boolean | null
          name_de?: string
          name_en?: string | null
          name_fr?: string | null
          name_it?: string | null
        }
        Relationships: []
      }
      comments: {
        Row: {
          content: string
          created_at: string | null
          id: number
          is_published: boolean | null
          moderated_at: string | null
          moderated_by: string | null
          moderation_status:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          post_id: number
          quoted_text: string | null
          rejection_reason: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: number
          is_published?: boolean | null
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          post_id: number
          quoted_text?: string | null
          rejection_reason?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: number
          is_published?: boolean | null
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          post_id?: number
          quoted_text?: string | null
          rejection_reason?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comments_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      designations: {
        Row: {
          created_at: string | null
          id: number
          is_active: boolean
          keywords: string | null
          label_de: string
          label_fr: string
          label_it: string
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string | null
          id?: number
          is_active?: boolean
          keywords?: string | null
          label_de: string
          label_fr?: string
          label_it?: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string | null
          id?: number
          is_active?: boolean
          keywords?: string | null
          label_de?: string
          label_fr?: string
          label_it?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      documents: {
        Row: {
          id: string
          slug: string
          title: string
          lead_text: string | null
          sections: Json
          published: boolean | null
          locale: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          slug: string
          title: string
          lead_text?: string | null
          sections?: Json
          published?: boolean | null
          locale?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          slug?: string
          title?: string
          lead_text?: string | null
          sections?: Json
          published?: boolean | null
          locale?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_content: {
        Row: {
          key: string
          value: Json
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          key: string
          value?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          key?: string
          value?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "site_content_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string | null
          id: number
          is_read: boolean | null
          post_messages_id: number | null
          receiver_id: string
          sender_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: number
          is_read?: boolean | null
          post_messages_id?: number | null
          receiver_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: number
          is_read?: boolean | null
          post_messages_id?: number | null
          receiver_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      post_tags: {
        Row: {
          post_id: number
          tag_id: number
        }
        Insert: {
          post_id: number
          tag_id: number
        }
        Update: {
          post_id?: number
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "post_tags_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          canton: string | null
          category_id: number
          content: string
          created_at: string | null
          id: number
          is_active: boolean | null
          is_banned: boolean | null
          is_deactivated: boolean | null
          is_draft: boolean | null
          is_published: boolean | null
          moderated_at: string | null
          moderated_by: string | null
          moderation_status:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          parent_id: number | null
          rejection_reason: string | null
          sticky: boolean | null
          tags: string | null
          therapist: string | null
          therapist_id: number | null
          title: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          canton?: string | null
          category_id: number
          content: string
          created_at?: string | null
          id?: number
          is_active?: boolean | null
          is_banned?: boolean | null
          is_deactivated?: boolean | null
          is_draft?: boolean | null
          is_published?: boolean | null
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          parent_id?: number | null
          rejection_reason?: string | null
          sticky?: boolean | null
          tags?: string | null
          therapist?: string | null
          therapist_id?: number | null
          title?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          canton?: string | null
          category_id?: number
          content?: string
          created_at?: string | null
          id?: number
          is_active?: boolean | null
          is_banned?: boolean | null
          is_deactivated?: boolean | null
          is_draft?: boolean | null
          is_published?: boolean | null
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          parent_id?: number | null
          rejection_reason?: string | null
          sticky?: boolean | null
          tags?: string | null
          therapist?: string | null
          therapist_id?: number | null
          title?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          id: number
          name: string
        }
        Insert: {
          id?: number
          name: string
        }
        Update: {
          id?: number
          name?: string
        }
        Relationships: []
      }
      therapists: {
        Row: {
          canton: string | null
          city: string | null
          claimed_at: string | null
          created_at: string | null
          created_by: string | null
          designation_id: number | null
          first_name: string
          form_of_address: string
          full_title: string | null
          gender: string | null
          id: number
          institution: string | null
          is_active: boolean
          languages: string | null
          last_name: string
          needs_review: boolean | null
          reviewed_at: string | null
          reviewed_by: string | null
          services: string | null
          specialty: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          canton?: string | null
          city?: string | null
          claimed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          designation_id?: number | null
          first_name: string
          form_of_address: string
          full_title?: string | null
          gender?: string | null
          id?: number
          institution?: string | null
          is_active?: boolean
          languages?: string | null
          last_name: string
          needs_review?: boolean | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          services?: string | null
          specialty?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          canton?: string | null
          city?: string | null
          claimed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          designation_id?: number | null
          first_name?: string
          form_of_address?: string
          full_title?: string | null
          gender?: string | null
          id?: number
          institution?: string | null
          is_active?: boolean
          languages?: string | null
          last_name?: string
          needs_review?: boolean | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          services?: string | null
          specialty?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "therapists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "therapists_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "therapists_designation_id_fkey"
            columns: ["designation_id"]
            isOneToOne: false
            referencedRelation: "designations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "therapists_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      post_bookmarks: {
        Row: {
          created_at: string
          id: number
          post_id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          post_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          post_id?: number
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
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      therapist_claims: {
        Row: {
          created_at: string
          hin_first_name: string
          hin_last_name: string
          id: number
          note: string | null
          resolution: Database["public"]["Enums"]["therapist_claim_resolution"] | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["therapist_claim_status"]
          therapist_id: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          hin_first_name: string
          hin_last_name: string
          id?: number
          note?: string | null
          resolution?: Database["public"]["Enums"]["therapist_claim_resolution"] | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["therapist_claim_status"]
          therapist_id?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          hin_first_name?: string
          hin_last_name?: string
          id?: number
          note?: string | null
          resolution?: Database["public"]["Enums"]["therapist_claim_resolution"] | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["therapist_claim_status"]
          therapist_id?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "therapist_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "therapist_claims_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "therapist_claims_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_at: string | null
          blocked_id: string
          blocker_id: string
          id: number
        }
        Insert: {
          blocked_at?: string | null
          blocked_id: string
          blocker_id: string
          id?: number
        }
        Update: {
          blocked_at?: string | null
          blocked_id?: string
          blocker_id?: string
          id?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar: string | null
          avatar_url: string | null
          background_image_url: string | null
          bio: string | null
          biography: string | null
          created_at: string | null
          default_canton: string | null
          email: string
          id: string
          is_banned: boolean | null
          language_preference: string | null
          messages_active: boolean | null
          onboarding_complete: boolean | null
          post_history_public: boolean
          role: Database["public"]["Enums"]["user_role"] | null
          therapist_verified_at: string | null
          updated_at: string | null
          username: string
        }
        Insert: {
          avatar?: string | null
          avatar_url?: string | null
          background_image_url?: string | null
          bio?: string | null
          biography?: string | null
          created_at?: string | null
          default_canton?: string | null
          email: string
          id: string
          is_banned?: boolean | null
          language_preference?: string | null
          messages_active?: boolean | null
          onboarding_complete?: boolean | null
          post_history_public?: boolean | null
          role?: Database["public"]["Enums"]["user_role"] | null
          therapist_verified_at?: string | null
          updated_at?: string | null
          username: string
        }
        Update: {
          avatar?: string | null
          avatar_url?: string | null
          background_image_url?: string | null
          bio?: string | null
          biography?: string | null
          created_at?: string | null
          default_canton?: string | null
          email?: string
          id?: string
          is_banned?: boolean | null
          language_preference?: string | null
          messages_active?: boolean | null
          onboarding_complete?: boolean | null
          post_history_public?: boolean | null
          role?: Database["public"]["Enums"]["user_role"] | null
          therapist_verified_at?: string | null
          updated_at?: string | null
          username?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_therapist_profile: { Args: never; Returns: Json }
      get_therapist_claim_candidates: {
        Args: { p_claim_id: number }
        Returns: {
          therapist_id: number
          first_name: string
          last_name: string
          form_of_address: string
          institution: string | null
          full_title: string | null
          canton: string | null
          city: string | null
          user_id: string | null
          score: number
        }[]
      }
      resolve_therapist_claim: {
        Args: { p_claim_id: number; p_action: string; p_therapist_id?: number | null; p_note?: string | null }
        Returns: Json
      }
      unlink_therapist_profile: { Args: { p_therapist_id: number }; Returns: undefined }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      toggle_user_ban: {
        Args: { target_user_id: string; ban_status: boolean }
        Returns: undefined
      }
      update_user_role: {
        Args: { target_user_id: string; new_role: string }
        Returns: undefined
      }
      admin_user_content_counts: {
        Args: { target: string }
        Returns: Json
      }
      admin_set_therapist_verified: {
        Args: { target: string; verified: boolean }
        Returns: undefined
      }
    }
    Enums: {
      access_role: "all" | "user" | "moderator" | "admin"
      moderation_status: "pending" | "approved" | "rejected"
      therapist_claim_resolution: "auto" | "linked" | "created" | "rejected"
      therapist_claim_status: "pending" | "approved" | "rejected"
      user_role: "user" | "moderator" | "admin"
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
    Enums: {
      access_role: ["all", "user", "moderator", "admin"],
      moderation_status: ["pending", "approved", "rejected"],
      therapist_claim_resolution: ["auto", "linked", "created", "rejected"],
      therapist_claim_status: ["pending", "approved", "rejected"],
      user_role: ["user", "moderator", "admin"],
    },
  },
} as const

// Enum types
export type ModerationStatus = Database['public']['Enums']['moderation_status']
export type UserRole = Database['public']['Enums']['user_role']
export type NotificationType = 'private_message' | 'comment_reply' | 'post_comment' | 'post_mention' | 'system' | 'therapist_pending'

// Stub types for incomplete features
export interface Notification {
  id: number
  user_id: string
  type: NotificationType
  title: string
  message: string
  is_read: boolean
  related_post_id?: number
  related_comment_id?: number
  related_therapist_id?: number
  created_at?: string | null
}

// Helper types
export type Category = Tables<'categories'>
export type Comment = Tables<'comments'>
export type Designation = Tables<'designations'>
export type Message = Tables<'messages'>
export type Post = Tables<'posts'>
export type Tag = Tables<'tags'>
export type Therapist = Tables<'therapists'>
export type TherapistClaim = Tables<'therapist_claims'>
export type TherapistClaimStatus = Database['public']['Enums']['therapist_claim_status']
export type TherapistClaimCandidate = Database['public']['Functions']['get_therapist_claim_candidates']['Returns'][number]
/** Minimal shape needed to render a user's name with the therapist badge. */
export type UserNameInfo = { id?: string; username: string; therapist_verified_at?: string | null }
/** True when the user carries a server-set HIN verification timestamp. */
export const isVerifiedTherapist = (u?: { therapist_verified_at?: string | null } | null): boolean =>
  !!u?.therapist_verified_at
export type DesignationLabels = Pick<Designation, 'id' | 'slug' | 'label_de' | 'label_fr' | 'label_it'>
export type TherapistWithDesignation = Therapist & { designations?: DesignationLabels | null }
export type User = Tables<'users'>
export type UserBlock = Tables<'user_blocks'>

// Extended types with relations
export interface PostWithRelations extends Omit<Post, 'therapist' | 'tags'> {
  user?: User
  users?: User
  category?: Category
  categories?: Category
  therapist?: Therapist | string | null
  therapists?: TherapistWithDesignation | null
  comments?: Comment[]
  comment_count?: number
  // Tag names resolved from the post_tags junction (legacy posts.tags column is unused)
  tags?: string[] | null
}

export interface CommentWithRelations extends Comment {
  user?: User
  users?: User
  replies?: CommentWithRelations[]
  is_edited?: boolean
  parent_comment_id?: number | null
}

export interface CommentWithUser extends Comment {
  user?: User
  users?: User
  is_edited?: boolean
  parent_comment_id?: number | null
}

export interface ModerationQueueItem {
  id: number
  content_type: 'post' | 'comment' | 'therapist'
  content_id: number
  content: string
  title?: string | null
  created_at: string | null
  user_id: string | null
  moderation_status: string | null
  moderated_by?: string | null
  moderated_at?: string | null
  rejection_reason?: string | null
  // Post-specific fields
  canton?: string
  category_id?: number
  tags?: string[]
  // Comment-specific fields
  post_id?: number
  // Therapist-specific fields
  first_name?: string
  last_name?: string
  designation?: string
  designation_id?: number | null
  needs_review?: boolean
  // Relations
  users?: User
  post?: Post
}

// Document types
export type DocumentExample = {
  type: 'positive' | 'negative'
  text: string
}

export type DocumentSection = {
  number: number
  title: string
  content: string
  examples: DocumentExample[]
}

export type Document = Database['public']['Tables']['documents']['Row'] & {
  sections: DocumentSection[]
}

export type DocumentInsert = Database['public']['Tables']['documents']['Insert']
export type DocumentUpdate = Database['public']['Tables']['documents']['Update']
