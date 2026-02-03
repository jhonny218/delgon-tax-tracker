import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type {
  Client,
  ClientInsert,
  ClientUpdate,
  Income,
  IncomeInsert,
  IncomeUpdate,
  Expense,
  ExpenseInsert,
  ExpenseUpdate,
  Invoice,
  InvoiceInsert,
  InvoiceUpdate,
} from '@/types/database'

// Clients hooks
export function useClients() {
  const [data, setData] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    const { data: result, error: err } = await supabase
      .from('clients')
      .select('*')
      .order('name', { ascending: true })

    if (err) {
      setError(err.message)
      setData([])
    } else {
      setData((result as Client[]) || [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

export function useClientMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createClient = async (client: ClientInsert) => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('clients')
      .insert(client as never)
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return null
    }
    return data as Client
  }

  const updateClient = async (id: string, updates: ClientUpdate) => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('clients')
      .update(updates as never)
      .eq('id', id)
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return null
    }
    return data as Client
  }

  const deleteClient = async (id: string) => {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase.from('clients').delete().eq('id', id)
    setLoading(false)
    if (err) {
      setError(err.message)
      return false
    }
    return true
  }

  return { createClient, updateClient, deleteClient, loading, error }
}

// Income hooks
export function useIncome(year?: number) {
  const [data, setData] = useState<Income[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase.from('income').select('*').order('date', { ascending: false })

    if (year) {
      const startDate = `${year}-01-01`
      const endDate = `${year}-12-31`
      query = query.gte('date', startDate).lte('date', endDate)
    }

    const { data: result, error: err } = await query

    if (err) {
      setError(err.message)
      setData([])
    } else {
      setData((result as Income[]) || [])
    }
    setLoading(false)
  }, [year])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

export function useIncomeMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createIncome = async (income: IncomeInsert) => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('income')
      .insert(income as never)
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return null
    }
    return data as Income
  }

  const updateIncome = async (id: string, updates: IncomeUpdate) => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('income')
      .update(updates as never)
      .eq('id', id)
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return null
    }
    return data as Income
  }

  const deleteIncome = async (id: string) => {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase.from('income').delete().eq('id', id)
    setLoading(false)
    if (err) {
      setError(err.message)
      return false
    }
    return true
  }

  return { createIncome, updateIncome, deleteIncome, loading, error }
}

// Expenses hooks
export function useExpenses(year?: number) {
  const [data, setData] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase.from('expenses').select('*').order('date', { ascending: false })

    if (year) {
      const startDate = `${year}-01-01`
      const endDate = `${year}-12-31`
      query = query.gte('date', startDate).lte('date', endDate)
    }

    const { data: result, error: err } = await query

    if (err) {
      setError(err.message)
      setData([])
    } else {
      setData((result as Expense[]) || [])
    }
    setLoading(false)
  }, [year])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

export function useExpenseMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createExpense = async (expense: ExpenseInsert) => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('expenses')
      .insert(expense as never)
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return null
    }
    return data as Expense
  }

  const updateExpense = async (id: string, updates: ExpenseUpdate) => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('expenses')
      .update(updates as never)
      .eq('id', id)
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return null
    }
    return data as Expense
  }

  const deleteExpense = async (id: string) => {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase.from('expenses').delete().eq('id', id)
    setLoading(false)
    if (err) {
      setError(err.message)
      return false
    }
    return true
  }

  return { createExpense, updateExpense, deleteExpense, loading, error }
}

// Invoices hooks
export function useInvoices(year?: number) {
  const [data, setData] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase.from('invoices').select('*').order('date', { ascending: false })

    if (year) {
      const startDate = `${year}-01-01`
      const endDate = `${year}-12-31`
      query = query.gte('date', startDate).lte('date', endDate)
    }

    const { data: result, error: err } = await query

    if (err) {
      setError(err.message)
      setData([])
    } else {
      setData((result as Invoice[]) || [])
    }
    setLoading(false)
  }, [year])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData }
}

export function useInvoiceMutations() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createInvoice = async (invoice: InvoiceInsert) => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('invoices')
      .insert(invoice as never)
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return null
    }
    return data as Invoice
  }

  const updateInvoice = async (id: string, updates: InvoiceUpdate) => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('invoices')
      .update(updates as never)
      .eq('id', id)
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return null
    }
    return data as Invoice
  }

  const deleteInvoice = async (id: string) => {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase.from('invoices').delete().eq('id', id)
    setLoading(false)
    if (err) {
      setError(err.message)
      return false
    }
    return true
  }

  return { createInvoice, updateInvoice, deleteInvoice, loading, error }
}

// Dashboard statistics hook
export function useDashboardStats(year: number) {
  const [stats, setStats] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    netProfit: 0,
    invoicesPending: 0,
    invoicesOverdue: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchStats = useCallback(async () => {
    setLoading(true)
    setError(null)

    const startDate = `${year}-01-01`
    const endDate = `${year}-12-31`

    try {
      const [incomeResult, expensesResult, invoicesResult] = await Promise.all([
        supabase
          .from('income')
          .select('amount')
          .gte('date', startDate)
          .lte('date', endDate),
        supabase
          .from('expenses')
          .select('amount')
          .gte('date', startDate)
          .lte('date', endDate),
        supabase
          .from('invoices')
          .select('status, total')
          .gte('date', startDate)
          .lte('date', endDate),
      ])

      if (incomeResult.error) throw incomeResult.error
      if (expensesResult.error) throw expensesResult.error
      if (invoicesResult.error) throw invoicesResult.error

      const incomeData = (incomeResult.data || []) as { amount: number }[]
      const expensesData = (expensesResult.data || []) as { amount: number }[]
      const invoicesData = (invoicesResult.data || []) as { status: string; total: number }[]

      const totalIncome = incomeData.reduce(
        (sum, item) => sum + Number(item.amount),
        0
      )

      const totalExpenses = expensesData.reduce(
        (sum, item) => sum + Number(item.amount),
        0
      )

      const invoicesPending = invoicesData.filter(
        (inv) => inv.status === 'sent' || inv.status === 'draft'
      ).length

      const invoicesOverdue = invoicesData.filter(
        (inv) => inv.status === 'overdue'
      ).length

      setStats({
        totalIncome,
        totalExpenses,
        netProfit: totalIncome - totalExpenses,
        invoicesPending,
        invoicesOverdue,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    }

    setLoading(false)
  }, [year])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  return { stats, loading, error, refetch: fetchStats }
}
