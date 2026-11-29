export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      charts: {
        Row: {
          birth_date: string;
          birth_time: string | null;
          consent_confirmed: boolean;
          created_at: string;
          id: string;
          is_self: boolean;
          label: string;
          lat: number;
          lon: number;
          place_name: string;
          time_accuracy: string;
          tz: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          birth_date: string;
          birth_time?: string | null;
          consent_confirmed?: boolean;
          created_at?: string;
          id?: string;
          is_self?: boolean;
          label: string;
          lat: number;
          lon: number;
          place_name: string;
          time_accuracy: string;
          tz: string;
          user_id?: string;
        };
        Update: {
          birth_date?: string;
          birth_time?: string | null;
          consent_confirmed?: boolean;
          created_at?: string;
          id?: string;
          is_self?: boolean;
          label?: string;
          lat?: number;
          lon?: number;
          place_name?: string;
          time_accuracy?: string;
          tz?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'charts_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      payments: {
        Row: {
          amount_pesos: number;
          chart_id: string;
          created_at: string;
          id: string;
          product: string;
          reference: string;
          reviewed_at: string | null;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount_pesos: number;
          chart_id: string;
          created_at?: string;
          id?: string;
          product?: string;
          reference: string;
          reviewed_at?: string | null;
          status?: string;
          user_id: string;
        };
        Update: {
          amount_pesos?: number;
          chart_id?: string;
          created_at?: string;
          id?: string;
          product?: string;
          reference?: string;
          reviewed_at?: string | null;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_chart_id_fkey';
            columns: ['chart_id'];
            isOneToOne: false;
            referencedRelation: 'charts';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          id: string;
          locale: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
          locale?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
          locale?: string;
        };
        Relationships: [];
      };
      reading_generations: {
        Row: {
          created_at: string;
          id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          user_id?: string;
        };
        Relationships: [];
      };
      readings: {
        Row: {
          chart_id: string;
          content: NonNullable<Json>;
          created_at: string;
          id: string;
          input_hash: string;
          kind: string;
          model: string;
          prompt_version: string;
        };
        ComputedFields: never;
        Insert: {
          chart_id: string;
          content: NonNullable<Json>;
          created_at?: string;
          id?: string;
          input_hash: string;
          kind: string;
          model: string;
          prompt_version: string;
        };
        Update: {
          chart_id?: string;
          content?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          input_hash?: string;
          kind?: string;
          model?: string;
          prompt_version?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'readings_chart_id_fkey';
            columns: ['chart_id'];
            isOneToOne: false;
            referencedRelation: 'charts';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_daily_report: {
        Args: { p_days?: number };
        Returns: {
          ai_readings: number;
          charts: number;
          day: string;
          payments_approved: number;
          payments_sent: number;
          revenue_pesos: number;
          signups: number;
        }[];
      };
      admin_delete_user: { Args: { p_user: string }; Returns: undefined };
      admin_list_payments: {
        Args: { p_status?: string };
        Returns: {
          amount_pesos: number;
          created_at: string;
          email: string;
          id: string;
          reference: string;
          reviewed_at: string;
          status: string;
        }[];
      };
      admin_list_users: {
        Args: { p_limit?: number; p_offset?: number; p_search?: string };
        Returns: {
          banned: boolean;
          charts: number;
          created_at: string;
          email: string;
          id: string;
          is_admin: boolean;
          last_sign_in_at: string;
          provider: string;
          total: number;
        }[];
      };
      admin_review_payment: { Args: { p_approve: boolean; p_payment: string }; Returns: undefined };
      admin_set_banned: { Args: { p_banned: boolean; p_user: string }; Returns: undefined };
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      ai_reading_price: { Args: Record<PropertyKey, never>; Returns: number };
      ai_reading_unlocked: { Args: { p_chart: string; p_user: string }; Returns: boolean };
      consume_reading_generation: {
        Args: { p_limit: number; p_user_id: string };
        Returns: boolean;
      };
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      request_reading_unlock: { Args: { p_chart: string; p_reference: string }; Returns: string };
      require_admin: { Args: Record<PropertyKey, never>; Returns: undefined };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
