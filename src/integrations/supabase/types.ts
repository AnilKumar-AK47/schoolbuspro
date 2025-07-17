export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          address: string | null
          contact_person: string | null
          contact_email: string | null
          contact_phone: string | null
          city: string | null
          state: string | null
          pincode: string | null
          logo_url: string | null
          website: string | null
          status: string
          subscription_plan: string
          max_branches: number
          max_students: number
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          address?: string | null
          contact_person?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          city?: string | null
          state?: string | null
          pincode?: string | null
          logo_url?: string | null
          website?: string | null
          status?: string
          subscription_plan?: string
          max_branches?: number
          max_students?: number
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          address?: string | null
          contact_person?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          city?: string | null
          state?: string | null
          pincode?: string | null
          logo_url?: string | null
          website?: string | null
          status?: string
          subscription_plan?: string
          max_branches?: number
          max_students?: number
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      branches: {
        Row: {
          address: string
          branch_id: string
          city: string
          contact_email: string
          contact_person: string
          contact_phone: string
          created_at: string | null
          id: string
          manager_id: string | null
          name: string
          organization_id: string
          pincode: string
          state: string
          status: string
          updated_at: string | null
        }
        Insert: {
          address: string
          branch_id: string
          city: string
          contact_email: string
          contact_person: string
          contact_phone: string
          created_at?: string | null
          id?: string
          manager_id?: string | null
          name: string
          organization_id: string
          pincode: string
          state: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          address?: string
          branch_id?: string
          city?: string
          contact_email?: string
          contact_person?: string
          contact_phone?: string
          created_at?: string | null
          id?: string
          manager_id?: string | null
          name?: string
          pincode?: string
          state?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      buses: {
        Row: {
          assigned_routes: string[] | null
          branch_id: string | null
          bus_id: string
          capacity: number
          created_at: string | null
          driver_name: string
          driver_phone: string
          id: string
          last_maintenance: string | null
          maintenance_status: string
          next_maintenance: string | null
          organization_id: string
          status: string
          updated_at: string | null
        }
        Insert: {
          assigned_routes?: string[] | null
          branch_id?: string | null
          bus_id: string
          capacity: number
          created_at?: string | null
          driver_name: string
          driver_phone: string
          id?: string
          last_maintenance?: string | null
          maintenance_status?: string
          next_maintenance?: string | null
          organization_id: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          assigned_routes?: string[] | null
          branch_id?: string | null
          bus_id?: string
          capacity?: number
          created_at?: string | null
          driver_name?: string
          driver_phone?: string
          id?: string
          last_maintenance?: string | null
          maintenance_status?: string
          next_maintenance?: string | null
          organization_id?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "buses_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string | null
          description: string | null
          id: string
          organization_id: string
          payment_date: string
          payment_method: string
          annual_fee: number
          route_id: string | null
          status: string
          student_id: string
          student_name: string
          transaction_id: string
          receipt_number: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          description?: string | null
          id?: string
          organization_id: string
          payment_date: string
          payment_method: string
          annual_fee?: number
          route_id?: string | null
          status?: string
          student_id: string
          student_name: string
          transaction_id: string
          receipt_number: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string | null
          id?: string
          organization_id?: string
          payment_date?: string
          payment_method?: string
          annual_fee?: number
          route_id?: string | null
          status?: string
          student_id?: string
          student_name?: string
          transaction_id?: string
          receipt_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          branch_id: string | null
          created_at: string | null
          email: string
          full_name: string
          id: string
          organization_id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          email: string
          full_name: string
          id: string
          organization_id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          organization_id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      route_changes: {
        Row: {
          change_date: string
          created_at: string | null
          effective_month: string
          from_fee: number
          from_route_id: string | null
          from_route_name: string | null
          id: string
          reason: string | null
          student_id: string
          to_fee: number
          to_route_id: string | null
          to_route_name: string | null
        }
        Insert: {
          change_date: string
          created_at?: string | null
          effective_month: string
          from_fee?: number
          from_route_id?: string | null
          from_route_name?: string | null
          id?: string
          reason?: string | null
          student_id: string
          to_fee?: number
          to_route_id?: string | null
          to_route_name?: string | null
        }
        Update: {
          change_date?: string
          created_at?: string | null
          effective_month?: string
          from_fee?: number
          from_route_id?: string | null
          from_route_name?: string | null
          id?: string
          reason?: string | null
          student_id?: string
          to_fee?: number
          to_route_id?: string | null
          to_route_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "route_changes_from_route_id_fkey"
            columns: ["from_route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "route_changes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "route_changes_to_route_id_fkey"
            columns: ["to_route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
        ]
      }
      routes: {
        Row: {
          branch_id: string | null
          created_at: string | null
          distance: number | null
          end_point: string
          id: string
          name: string
          organization_id: string
          route_id: string
          start_point: string
          status: string
          updated_at: string | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          distance?: number | null
          end_point: string
          id?: string
          name: string
          organization_id: string
          route_id: string
          start_point: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          distance?: number | null
          end_point?: string
          id?: string
          name?: string
          organization_id?: string
          route_id?: string
          start_point?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "routes_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          address: string
          assigned_bus_id: string | null
          assigned_route_id: string | null
          branch_id: string | null
          created_at: string | null
          email: string
          emergency_contact: Json
          full_name: string
          id: string
          organization_id: string
          pending_balance: number
          phone: string
          annual_fee: number
          status: string
          student_id: string
          total_paid: number
          updated_at: string | null
          user_id: string | null
          academic_year: string
        }
        Insert: {
          address: string
          assigned_bus_id?: string | null
          assigned_route_id?: string | null
          branch_id?: string | null
          created_at?: string | null
          email: string
          emergency_contact: Json
          full_name: string
          id?: string
          organization_id: string
          pending_balance?: number
          phone: string
          annual_fee?: number
          status?: string
          student_id: string
          total_paid?: number
          updated_at?: string | null
          user_id?: string | null
          academic_year?: string
        }
        Update: {
          address?: string
          assigned_bus_id?: string | null
          assigned_route_id?: string | null
          branch_id?: string | null
          created_at?: string | null
          email?: string
          emergency_contact?: Json
          full_name?: string
          id?: string
          organization_id?: string
          pending_balance?: number
          phone?: string
          annual_fee?: number
          status?: string
          student_id?: string
          total_paid?: number
          updated_at?: string | null
          user_id?: string | null
          academic_year?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_assigned_bus_id_fkey"
            columns: ["assigned_bus_id"]
            isOneToOne: false
            referencedRelation: "buses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_assigned_route_id_fkey"
            columns: ["assigned_route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      
      fee_slabs: {
        Row: {
          id: string;
          min_distance: number;
          max_distance: number;
          annual_fee: number;
          organization_id: string;
          class: string[] | null;
        }
        Insert: {
          id?: string;
          min_distance: number;
          max_distance: number;
          annual_fee: number;
          organization_id: string;
          class?: string[] | null;
        }
        Update: {
          id?: string;
          min_distance?: number;
          max_distance?: number;
          annual_fee?: number;
          organization_id?: string;
          class?: string[] | null;
        }
        Relationships: [
          {
            foreignKeyName: "fee_slabs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role_and_branch: {
        Args: { user_id: string }
        Returns: {
          role: Database["public"]["Enums"]["user_role"]
          branch_id: string
        }[]
      }
    }
    Enums: {
      user_role: "super_admin" | "admin" | "branch_manager" | "parent_student"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      user_role: ["super_admin", "admin", "branch_manager", "parent_student"],
    },
  },
} as const

export type FeeSlab = Database['public']['Tables']['fee_slabs']['Row'];

