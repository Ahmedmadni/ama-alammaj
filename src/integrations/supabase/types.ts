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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      articles: {
        Row: {
          category: string
          content: string
          cover_image: string | null
          created_at: string
          excerpt: string
          id: string
          published: boolean
          published_at: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          tags: string[]
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          content?: string
          cover_image?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          published?: boolean
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: string
          cover_image?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          published?: boolean
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      communication_messages: {
        Row: {
          body_preview: string | null
          channel: string
          created_at: string
          created_by: string | null
          customer_user_id: string | null
          direction: string
          error_code: string | null
          error_message: string | null
          event_key: string | null
          id: string
          idempotency_key: string | null
          message_type: string
          metadata: Json
          provider: string
          provider_message_id: string | null
          recipient: string
          request_id: string | null
          sent_at: string | null
          status: string
          subject: string | null
          template_key: string | null
        }
        Insert: {
          body_preview?: string | null
          channel: string
          created_at?: string
          created_by?: string | null
          customer_user_id?: string | null
          direction?: string
          error_code?: string | null
          error_message?: string | null
          event_key?: string | null
          id?: string
          idempotency_key?: string | null
          message_type: string
          metadata?: Json
          provider: string
          provider_message_id?: string | null
          recipient: string
          request_id?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
          template_key?: string | null
        }
        Update: {
          body_preview?: string | null
          channel?: string
          created_at?: string
          created_by?: string | null
          customer_user_id?: string | null
          direction?: string
          error_code?: string | null
          error_message?: string | null
          event_key?: string | null
          id?: string
          idempotency_key?: string | null
          message_type?: string
          metadata?: Json
          provider?: string
          provider_message_id?: string | null
          recipient?: string
          request_id?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
          template_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "communication_messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_outbox: {
        Row: {
          attempts: number
          available_at: string
          channels: string[]
          created_at: string
          customer_user_id: string | null
          event_key: string
          id: string
          idempotency_key: string
          last_error: string | null
          payload: Json
          processed_at: string | null
          request_id: string | null
          status: string
        }
        Insert: {
          attempts?: number
          available_at?: string
          channels?: string[]
          created_at?: string
          customer_user_id?: string | null
          event_key: string
          id?: string
          idempotency_key: string
          last_error?: string | null
          payload?: Json
          processed_at?: string | null
          request_id?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          available_at?: string
          channels?: string[]
          created_at?: string
          customer_user_id?: string | null
          event_key?: string
          id?: string
          idempotency_key?: string
          last_error?: string | null
          payload?: Json
          processed_at?: string | null
          request_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "communication_outbox_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_profiles: {
        Row: {
          company: string | null
          created_at: string
          full_name: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          company?: string | null
          created_at?: string
          full_name?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company?: string | null
          created_at?: string
          full_name?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      permissions: {
        Row: {
          category: string
          description: string | null
          key: string
          label: string
        }
        Insert: {
          category?: string
          description?: string | null
          key: string
          label: string
        }
        Update: {
          category?: string
          description?: string | null
          key?: string
          label?: string
        }
        Relationships: []
      }
      points_ledger: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          points: number
          reason: string
          request_id: string | null
          reverses_id: string | null
          rule_key: string | null
          superseded: boolean
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          points: number
          reason: string
          request_id?: string | null
          reverses_id?: string | null
          rule_key?: string | null
          superseded?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          points?: number
          reason?: string
          request_id?: string | null
          reverses_id?: string | null
          rule_key?: string | null
          superseded?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_ledger_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_ledger_reverses_id_fkey"
            columns: ["reverses_id"]
            isOneToOne: false
            referencedRelation: "points_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_ledger_rule_key_fkey"
            columns: ["rule_key"]
            isOneToOne: false
            referencedRelation: "points_rules"
            referencedColumns: ["key"]
          },
        ]
      }
      points_rules: {
        Row: {
          description: string | null
          is_active: boolean
          key: string
          label: string
          points_value: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          description?: string | null
          is_active?: boolean
          key: string
          label: string
          points_value?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          description?: string | null
          is_active?: boolean
          key?: string
          label?: string
          points_value?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          category: string
          created_at: string
          description: string
          featured: boolean
          id: string
          preview_image: string | null
          published: boolean
          slug: string
          sort_order: number
          tags: string[]
          title: string
          updated_at: string
          url: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          preview_image?: string | null
          published?: boolean
          slug: string
          sort_order?: number
          tags?: string[]
          title: string
          updated_at?: string
          url: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          preview_image?: string | null
          published?: boolean
          slug?: string
          sort_order?: number
          tags?: string[]
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          permission_key: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Insert: {
          permission_key: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          permission_key?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["key"]
          },
        ]
      }
      service_groups: {
        Row: {
          created_at: string
          description_ar: string
          description_en: string
          id: string
          is_active: boolean
          pillar_id: string
          slug: string
          sort_order: number
          title_ar: string
          title_en: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          is_active?: boolean
          pillar_id: string
          slug: string
          sort_order?: number
          title_ar: string
          title_en: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          is_active?: boolean
          pillar_id?: string
          slug?: string
          sort_order?: number
          title_ar?: string
          title_en?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_groups_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "service_pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      service_pillars: {
        Row: {
          created_at: string
          description_ar: string
          description_en: string
          id: string
          image: string | null
          is_active: boolean
          slug: string
          sort_order: number
          title_ar: string
          title_en: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          image?: string | null
          is_active?: boolean
          slug: string
          sort_order?: number
          title_ar: string
          title_en: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          image?: string | null
          is_active?: boolean
          slug?: string
          sort_order?: number
          title_ar?: string
          title_en?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_request_actions: {
        Row: {
          action_type: string
          created_at: string
          description: string | null
          id: string
          performed_by: string
          performed_by_name: string | null
          request_id: string | null
        }
        Insert: {
          action_type: string
          created_at?: string
          description?: string | null
          id?: string
          performed_by?: string
          performed_by_name?: string | null
          request_id?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string
          description?: string | null
          id?: string
          performed_by?: string
          performed_by_name?: string | null
          request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_request_actions_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          assigned_at: string | null
          assigned_by: string | null
          assigned_to: string | null
          budget: string | null
          company: string | null
          created_at: string
          current_step: string | null
          draft_token: string | null
          email: string | null
          id: string
          last_activity_at: string
          message: string | null
          name: string
          notes: string | null
          phone: string
          pillar_id: string | null
          pillar_slug: string | null
          referred_at: string | null
          referrer_user_id: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          service: string
          service_group_id: string | null
          service_group_slug: string | null
          service_value: number | null
          situation: string | null
          source: string
          stage: string | null
          status: string
          sub_service_id: string | null
          sub_service_slug: string | null
          updated_at: string
          value_confirmed_at: string | null
          value_confirmed_by: string | null
        }
        Insert: {
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_to?: string | null
          budget?: string | null
          company?: string | null
          created_at?: string
          current_step?: string | null
          draft_token?: string | null
          email?: string | null
          id?: string
          last_activity_at?: string
          message?: string | null
          name: string
          notes?: string | null
          phone: string
          pillar_id?: string | null
          pillar_slug?: string | null
          referred_at?: string | null
          referrer_user_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service: string
          service_group_id?: string | null
          service_group_slug?: string | null
          service_value?: number | null
          situation?: string | null
          source?: string
          stage?: string | null
          status?: string
          sub_service_id?: string | null
          sub_service_slug?: string | null
          updated_at?: string
          value_confirmed_at?: string | null
          value_confirmed_by?: string | null
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_to?: string | null
          budget?: string | null
          company?: string | null
          created_at?: string
          current_step?: string | null
          draft_token?: string | null
          email?: string | null
          id?: string
          last_activity_at?: string
          message?: string | null
          name?: string
          notes?: string | null
          phone?: string
          pillar_id?: string | null
          pillar_slug?: string | null
          referred_at?: string | null
          referrer_user_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service?: string
          service_group_id?: string | null
          service_group_slug?: string | null
          service_value?: number | null
          situation?: string | null
          source?: string
          stage?: string | null
          status?: string
          sub_service_id?: string | null
          sub_service_slug?: string | null
          updated_at?: string
          value_confirmed_at?: string | null
          value_confirmed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "service_pillars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_service_group_id_fkey"
            columns: ["service_group_id"]
            isOneToOne: false
            referencedRelation: "service_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_sub_service_id_fkey"
            columns: ["sub_service_id"]
            isOneToOne: false
            referencedRelation: "sub_services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          category: string
          created_at: string
          cta_label: string | null
          cta_url: string | null
          icon: string
          id: string
          image: string | null
          includes: string[]
          intro: string | null
          is_active: boolean
          outcomes: string[]
          short_desc: string
          show_homepage: boolean
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          icon?: string
          id?: string
          image?: string | null
          includes?: string[]
          intro?: string | null
          is_active?: boolean
          outcomes?: string[]
          short_desc?: string
          show_homepage?: boolean
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          icon?: string
          id?: string
          image?: string | null
          includes?: string[]
          intro?: string | null
          is_active?: boolean
          outcomes?: string[]
          short_desc?: string
          show_homepage?: boolean
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: string
          is_public: boolean
          key: string
          label: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        Insert: {
          id?: string
          is_public?: boolean
          key: string
          label?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Update: {
          id?: string
          is_public?: boolean
          key?: string
          label?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      staff_profiles: {
        Row: {
          created_at: string
          referral_code: string | null
          referral_enabled: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          referral_code?: string | null
          referral_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          referral_code?: string | null
          referral_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sub_services: {
        Row: {
          created_at: string
          group_id: string
          id: string
          is_active: boolean
          is_selectable: boolean
          short_desc_ar: string
          short_desc_en: string
          slug: string
          sort_order: number
          title_ar: string
          title_en: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          is_active?: boolean
          is_selectable?: boolean
          short_desc_ar?: string
          short_desc_en?: string
          slug: string
          sort_order?: number
          title_ar: string
          title_en: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          is_active?: boolean
          is_selectable?: boolean
          short_desc_ar?: string
          short_desc_en?: string
          slug?: string
          sort_order?: number
          title_ar?: string
          title_en?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sub_services_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "service_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          avatar_url: string | null
          client_name: string
          client_role: string
          created_at: string
          gender: string | null
          id: string
          is_active: boolean
          is_temporary: boolean
          quote: string
          service: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          client_name: string
          client_role?: string
          created_at?: string
          gender?: string | null
          id?: string
          is_active?: boolean
          is_temporary?: boolean
          quote: string
          service?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          client_name?: string
          client_role?: string
          created_at?: string
          gender?: string | null
          id?: string
          is_active?: boolean
          is_temporary?: boolean
          quote?: string
          service?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_approve_service_request: {
        Args: { _id: string }
        Returns: undefined
      }
      admin_assign_request: {
        Args: { _assignee: string; _id: string }
        Returns: undefined
      }
      admin_award_referral_points: {
        Args: { _request_id: string }
        Returns: number
      }
      admin_confirm_service_value: {
        Args: { _id: string; _value: number }
        Returns: undefined
      }
      admin_delete_service_request: {
        Args: { _id: string; _reason?: string }
        Returns: undefined
      }
      admin_demote_staff: { Args: { _user_id: string }; Returns: undefined }
      admin_list_users: {
        Args: never
        Returns: {
          created_at: string
          display_name: string
          email: string
          is_admin: boolean
          last_sign_in_at: string
          referral_code: string
          referral_enabled: boolean
          roles: string[]
          user_id: string
        }[]
      }
      admin_reject_service_request: {
        Args: { _id: string; _reason: string }
        Returns: undefined
      }
      admin_reverse_points: {
        Args: { _entry_id: string; _reason: string }
        Returns: undefined
      }
      admin_set_referral_enabled: {
        Args: { _enabled: boolean; _user_id: string }
        Returns: string
      }
      attach_referral_to_draft: {
        Args: { _code: string; _token: string }
        Returns: boolean
      }
      generate_referral_code: { Args: never; Returns: string }
      get_site_settings: {
        Args: never
        Returns: {
          key: string
          label: string
          value: string
        }[]
      }
      has_permission: {
        Args: { _key: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      my_permissions: {
        Args: never
        Returns: {
          permission_key: string
        }[]
      }
      points_balance: { Args: { _user_id: string }; Returns: number }
      referral_code_is_active: { Args: { _code: string }; Returns: boolean }
      resolve_taxonomy_selection: {
        Args: {
          _pillar_slug: string
          _service_group_slug: string
          _sub_service_slug: string
        }
        Returns: Record<string, unknown>
      }
      save_lead_draft: {
        Args: {
          _company: string
          _email: string
          _message: string
          _name: string
          _phone: string
          _pillar_slug?: string
          _service: string
          _service_group_slug?: string
          _situation: string
          _source: string
          _step: string
          _sub_service_slug?: string
          _token: string
        }
        Returns: string
      }
      submit_lead_draft: {
        Args: {
          _budget: string
          _company: string
          _email: string
          _message: string
          _name: string
          _phone: string
          _pillar_slug?: string
          _service: string
          _service_group_slug?: string
          _situation: string
          _source: string
          _stage: string
          _sub_service_slug?: string
          _token: string
        }
        Returns: string
      }
      update_site_setting: {
        Args: { _key: string; _value: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "user"
        | "manager"
        | "employee"
        | "marketer"
        | "content_editor"
        | "accountant"
        | "support"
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
      app_role: [
        "admin",
        "user",
        "manager",
        "employee",
        "marketer",
        "content_editor",
        "accountant",
        "support",
      ],
    },
  },
} as const
