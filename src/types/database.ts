export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// Schedule C expense categories for cleaning business
export const EXPENSE_CATEGORIES = {
  advertising: 'Advertising',
  car_and_truck: 'Car and Truck Expenses',
  commissions_and_fees: 'Commissions and Fees',
  legal_and_professional: 'Legal and Professional Services',
  office_expense: 'Office Expense',
  rent_vehicles: 'Rent or Lease (Vehicles)',
  repairs_and_maintenance: 'Repairs and Maintenance',
  supplies: 'Supplies',
  taxes_and_licenses: 'Taxes and Licenses',
  travel: 'Travel',
  meals: 'Meals (50% deductible)',
  utilities: 'Utilities',
  other_expenses: 'Other Expenses',
  // Cleaning business specific
  cleaning_supplies: 'Cleaning Supplies',
  equipment: 'Equipment',
  uniforms: 'Uniforms/Work Clothes',
  phone: 'Phone/Communication',
  software: 'Software/Apps',
  training: 'Training/Education',
  bank_fees: 'Bank Fees',
} as const

export type ExpenseCategory = keyof typeof EXPENSE_CATEGORIES

export interface Database {
  public: {
    Tables: {
      clients: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          name: string
          email: string | null
          phone: string | null
          address: string | null
          city: string | null
          state: string | null
          zip: string | null
          notes: string | null
          is_active: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          name: string
          email?: string | null
          phone?: string | null
          address?: string | null
          city?: string | null
          state?: string | null
          zip?: string | null
          notes?: string | null
          is_active?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          name?: string
          email?: string | null
          phone?: string | null
          address?: string | null
          city?: string | null
          state?: string | null
          zip?: string | null
          notes?: string | null
          is_active?: boolean
        }
      }
      income: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          client_id: string | null
          client_name: string
          date: string
          amount: number
          description: string | null
          payment_method: string | null
          invoice_id: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          client_id?: string | null
          client_name: string
          date: string
          amount: number
          description?: string | null
          payment_method?: string | null
          invoice_id?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          client_id?: string | null
          client_name?: string
          date?: string
          amount?: number
          description?: string | null
          payment_method?: string | null
          invoice_id?: string | null
        }
      }
      expenses: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          date: string
          amount: number
          category: ExpenseCategory
          vendor: string | null
          description: string | null
          receipt_url: string | null
          is_deductible: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          date: string
          amount: number
          category: ExpenseCategory
          vendor?: string | null
          description?: string | null
          receipt_url?: string | null
          is_deductible?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          date?: string
          amount?: number
          category?: ExpenseCategory
          vendor?: string | null
          description?: string | null
          receipt_url?: string | null
          is_deductible?: boolean
        }
      }
      invoices: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          invoice_number: string
          client_id: string | null
          client_name: string
          client_email: string | null
          client_address: string | null
          date: string
          due_date: string
          status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
          subtotal: number
          tax_rate: number
          tax_amount: number
          total: number
          notes: string | null
          items: InvoiceItem[]
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          invoice_number: string
          client_id?: string | null
          client_name: string
          client_email?: string | null
          client_address?: string | null
          date: string
          due_date: string
          status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
          subtotal: number
          tax_rate?: number
          tax_amount?: number
          total: number
          notes?: string | null
          items: InvoiceItem[]
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          invoice_number?: string
          client_id?: string | null
          client_name?: string
          client_email?: string | null
          client_address?: string | null
          date?: string
          due_date?: string
          status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
          subtotal?: number
          tax_rate?: number
          tax_amount?: number
          total?: number
          notes?: string | null
          items?: InvoiceItem[]
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

export interface InvoiceItem {
  description: string
  quantity: number
  rate: number
  amount: number
}

// Convenience types
export type Client = Database['public']['Tables']['clients']['Row']
export type ClientInsert = Database['public']['Tables']['clients']['Insert']
export type ClientUpdate = Database['public']['Tables']['clients']['Update']

export type Income = Database['public']['Tables']['income']['Row']
export type IncomeInsert = Database['public']['Tables']['income']['Insert']
export type IncomeUpdate = Database['public']['Tables']['income']['Update']

export type Expense = Database['public']['Tables']['expenses']['Row']
export type ExpenseInsert = Database['public']['Tables']['expenses']['Insert']
export type ExpenseUpdate = Database['public']['Tables']['expenses']['Update']

export type Invoice = Database['public']['Tables']['invoices']['Row']
export type InvoiceInsert = Database['public']['Tables']['invoices']['Insert']
export type InvoiceUpdate = Database['public']['Tables']['invoices']['Update']
