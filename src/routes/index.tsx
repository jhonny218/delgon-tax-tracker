import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  FileText,
  AlertCircle,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui'
import { useDashboardStats, useIncome, useExpenses } from '@/hooks/useSupabase'
import { formatCurrency, formatDate } from '@/lib/utils'

export const Route = createFileRoute('/')({
  component: Dashboard,
})

function Dashboard() {
  const currentYear = new Date().getFullYear()
  const [year] = useState(currentYear)
  const { stats, loading: statsLoading } = useDashboardStats(year)
  const { data: recentIncome, loading: incomeLoading } = useIncome(year)
  const { data: recentExpenses, loading: expensesLoading } = useExpenses(year)

  const isLoading = statsLoading || incomeLoading || expensesLoading

  const statCards = [
    {
      title: 'Total Income',
      value: formatCurrency(stats.totalIncome),
      icon: DollarSign,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Total Expenses',
      value: formatCurrency(stats.totalExpenses),
      icon: TrendingDown,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
    {
      title: 'Net Profit',
      value: formatCurrency(stats.netProfit),
      icon: TrendingUp,
      color: stats.netProfit >= 0 ? 'text-green-600' : 'text-red-600',
      bgColor: stats.netProfit >= 0 ? 'bg-green-50' : 'bg-red-50',
    },
    {
      title: 'Pending Invoices',
      value: stats.invoicesPending.toString(),
      icon: FileText,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Overdue Invoices',
      value: stats.invoicesOverdue.toString(),
      icon: AlertCircle,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1>Dashboard</h1>
        <p className="text-muted-foreground">
          Financial overview for {year}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`rounded-full p-2 ${stat.bgColor}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${stat.color}`}>
                {isLoading ? '...' : stat.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Income */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Income</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : recentIncome.length === 0 ? (
              <p className="text-muted-foreground">No income recorded yet</p>
            ) : (
              <div className="space-y-3">
                {recentIncome.slice(0, 5).map((income) => (
                  <div
                    key={income.id}
                    className="flex items-center justify-between border-b pb-2 last:border-0"
                  >
                    <div>
                      <p className="font-medium">{income.client_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(income.date)}
                      </p>
                    </div>
                    <span className="font-semibold text-green-600">
                      {formatCurrency(income.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Expenses */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : recentExpenses.length === 0 ? (
              <p className="text-muted-foreground">No expenses recorded yet</p>
            ) : (
              <div className="space-y-3">
                {recentExpenses.slice(0, 5).map((expense) => (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between border-b pb-2 last:border-0"
                  >
                    <div>
                      <p className="font-medium">
                        {expense.vendor || expense.description || 'Expense'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(expense.date)}
                      </p>
                    </div>
                    <span className="font-semibold text-red-600">
                      -{formatCurrency(expense.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tax Estimation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Estimated Self-Employment Tax</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">Net Profit</p>
              <p className="text-xl font-semibold">
                {formatCurrency(stats.netProfit)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                Est. Self-Employment Tax (15.3%)
              </p>
              <p className="text-xl font-semibold text-orange-600">
                {formatCurrency(Math.max(0, stats.netProfit * 0.153))}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                Est. Quarterly Payment
              </p>
              <p className="text-xl font-semibold text-blue-600">
                {formatCurrency(Math.max(0, (stats.netProfit * 0.153) / 4))}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            * This is a rough estimate. Consult a tax professional for accurate calculations.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
