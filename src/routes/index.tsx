import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
  const currentYear = new Date().getFullYear()
  const [year] = useState(currentYear)
  const { stats, loading: statsLoading } = useDashboardStats(year)
  const { data: recentIncome, loading: incomeLoading } = useIncome(year)
  const { data: recentExpenses, loading: expensesLoading } = useExpenses(year)

  const isLoading = statsLoading || incomeLoading || expensesLoading

  const statCards = [
    {
      title: t('dashboard.totalIncome'),
      value: formatCurrency(stats.totalIncome),
      icon: DollarSign,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: t('dashboard.totalExpenses'),
      value: formatCurrency(stats.totalExpenses),
      icon: TrendingDown,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
    {
      title: t('dashboard.netProfit'),
      value: formatCurrency(stats.netProfit),
      icon: TrendingUp,
      color: stats.netProfit >= 0 ? 'text-green-600' : 'text-red-600',
      bgColor: stats.netProfit >= 0 ? 'bg-green-50' : 'bg-red-50',
    },
    {
      title: t('dashboard.pendingInvoices'),
      value: stats.invoicesPending.toString(),
      icon: FileText,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: t('dashboard.overdueInvoices'),
      value: stats.invoicesOverdue.toString(),
      icon: AlertCircle,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1>{t('dashboard.title')}</h1>
        <p className="text-muted-foreground">
          {t('dashboard.financialOverview', { year })}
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
            <CardTitle className="text-lg">{t('dashboard.recentIncome')}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">{t('common.loading')}</p>
            ) : recentIncome.length === 0 ? (
              <p className="text-muted-foreground">{t('dashboard.noIncomeRecorded')}</p>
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
            <CardTitle className="text-lg">{t('dashboard.recentExpenses')}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">{t('common.loading')}</p>
            ) : recentExpenses.length === 0 ? (
              <p className="text-muted-foreground">{t('dashboard.noExpensesRecorded')}</p>
            ) : (
              <div className="space-y-3">
                {recentExpenses.slice(0, 5).map((expense) => (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between border-b pb-2 last:border-0"
                  >
                    <div>
                      <p className="font-medium">
                        {expense.vendor || expense.description || t('expenses.title')}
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
          <CardTitle className="text-lg">{t('dashboard.estimatedSelfEmploymentTax')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">{t('dashboard.netProfit')}</p>
              <p className="text-xl font-semibold">
                {formatCurrency(stats.netProfit)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                {t('dashboard.estSeTax')}
              </p>
              <p className="text-xl font-semibold text-orange-600">
                {formatCurrency(Math.max(0, stats.netProfit * 0.153))}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                {t('dashboard.estQuarterlyPayment')}
              </p>
              <p className="text-xl font-semibold text-blue-600">
                {formatCurrency(Math.max(0, (stats.netProfit * 0.153) / 4))}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            {t('dashboard.taxDisclaimer')}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
