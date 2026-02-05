import { createFileRoute } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, FileText } from 'lucide-react'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui'
import { useIncome, useExpenses } from '@/hooks/useSupabase'
import { formatCurrency } from '@/lib/utils'
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/types/database'

export const Route = createFileRoute('/reports')({
  component: ReportsPage,
})

const CATEGORY_TRANSLATION_KEYS: Record<ExpenseCategory, string> = {
  advertising: 'expenses.categories.advertising',
  car_and_truck: 'expenses.categories.car_and_truck',
  commissions_and_fees: 'expenses.categories.commissions_and_fees',
  legal_and_professional: 'expenses.categories.legal_and_professional',
  office_expense: 'expenses.categories.office_expense',
  rent_vehicles: 'expenses.categories.rent_vehicles',
  repairs_and_maintenance: 'expenses.categories.repairs_and_maintenance',
  supplies: 'expenses.categories.supplies',
  taxes_and_licenses: 'expenses.categories.taxes_and_licenses',
  travel: 'expenses.categories.travel',
  meals: 'expenses.categories.meals',
  utilities: 'expenses.categories.utilities',
  other_expenses: 'expenses.categories.other_expenses',
  cleaning_supplies: 'expenses.categories.cleaning_supplies',
  equipment: 'expenses.categories.equipment',
  uniforms: 'expenses.categories.uniforms',
  phone: 'expenses.categories.phone',
  software: 'expenses.categories.software',
  training: 'expenses.categories.training',
  bank_fees: 'expenses.categories.bank_fees',
}

const MONTH_KEYS = [
  'reports.months.january',
  'reports.months.february',
  'reports.months.march',
  'reports.months.april',
  'reports.months.may',
  'reports.months.june',
  'reports.months.july',
  'reports.months.august',
  'reports.months.september',
  'reports.months.october',
  'reports.months.november',
  'reports.months.december',
]

function ReportsPage() {
  const { t } = useTranslation()
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const { data: incomeData, loading: incomeLoading } = useIncome(year)
  const { data: expenseData, loading: expenseLoading } = useExpenses(year)

  const loading = incomeLoading || expenseLoading

  // Calculate totals
  const totalIncome = useMemo(
    () => incomeData.reduce((sum, item) => sum + Number(item.amount), 0),
    [incomeData]
  )

  const totalExpenses = useMemo(
    () => expenseData.reduce((sum, item) => sum + Number(item.amount), 0),
    [expenseData]
  )

  const netProfit = totalIncome - totalExpenses

  // Group expenses by Schedule C category
  const expensesByCategory = useMemo(() => {
    const grouped: Record<ExpenseCategory, number> = {} as Record<ExpenseCategory, number>

    expenseData.forEach((expense) => {
      if (expense.is_deductible) {
        if (!grouped[expense.category]) {
          grouped[expense.category] = 0
        }
        grouped[expense.category] += Number(expense.amount)
      }
    })

    return grouped
  }, [expenseData])

  // Monthly income breakdown
  const monthlyIncome = useMemo(() => {
    const monthly = Array(12).fill(0)
    incomeData.forEach((income) => {
      const month = new Date(income.date).getMonth()
      monthly[month] += Number(income.amount)
    })
    return monthly
  }, [incomeData])

  // Monthly expenses breakdown
  const monthlyExpenses = useMemo(() => {
    const monthly = Array(12).fill(0)
    expenseData.forEach((expense) => {
      const month = new Date(expense.date).getMonth()
      monthly[month] += Number(expense.amount)
    })
    return monthly
  }, [expenseData])

  const months = MONTH_KEYS.map(key => t(key))

  // Self-employment tax calculations
  const selfEmploymentTax = Math.max(0, netProfit * 0.9235 * 0.153)
  const deductibleHalfSE = selfEmploymentTax / 2
  const taxableIncome = netProfit - deductibleHalfSE

  // Estimated quarterly payments
  const quarterlyPayment = selfEmploymentTax / 4

  const years = Array.from({ length: 5 }, (_, i) => currentYear - i)

  const exportToCSV = (type: 'income' | 'expenses' | 'summary') => {
    let csvContent = ''
    let filename = ''

    if (type === 'income') {
      csvContent = 'Date,Client,Description,Payment Method,Amount\n'
      incomeData.forEach((item) => {
        csvContent += `${item.date},"${item.client_name}","${item.description || ''}","${item.payment_method || ''}",${item.amount}\n`
      })
      filename = `delgon-income-${year}.csv`
    } else if (type === 'expenses') {
      csvContent = 'Date,Category,Vendor,Description,Amount,Deductible\n'
      expenseData.forEach((item) => {
        csvContent += `${item.date},"${EXPENSE_CATEGORIES[item.category]}","${item.vendor || ''}","${item.description || ''}",${item.amount},${item.is_deductible ? 'Yes' : 'No'}\n`
      })
      filename = `delgon-expenses-${year}.csv`
    } else {
      csvContent = 'Category,Amount\n'
      csvContent += `Total Income,${totalIncome}\n`
      csvContent += `Total Expenses,${totalExpenses}\n`
      csvContent += `Net Profit,${netProfit}\n`
      csvContent += '\nExpenses by Category\n'
      Object.entries(expensesByCategory).forEach(([category, amount]) => {
        csvContent += `"${EXPENSE_CATEGORIES[category as ExpenseCategory]}",${amount}\n`
      })
      filename = `delgon-tax-summary-${year}.csv`
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = filename
    link.click()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1>{t('reports.title')}</h1>
          <p className="text-muted-foreground">{t('reports.subtitle', { year })}</p>
        </div>
        <Select value={year.toString()} onValueChange={(v) => setYear(Number(v))}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {years.map((y) => (
              <SelectItem key={y} value={y.toString()}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground">{t('common.loading')}</div>
      ) : (
        <Tabs defaultValue="summary" className="space-y-6">
          <TabsList>
            <TabsTrigger value="summary">{t('reports.summary')}</TabsTrigger>
            <TabsTrigger value="schedule-c">{t('reports.scheduleC')}</TabsTrigger>
            <TabsTrigger value="monthly">{t('reports.monthly')}</TabsTrigger>
            <TabsTrigger value="export">{t('reports.export')}</TabsTrigger>
          </TabsList>

          {/* Summary Tab */}
          <TabsContent value="summary" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-green-600">{t('reports.grossIncome')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{formatCurrency(totalIncome)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-red-600">{t('reports.totalExpenses')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{formatCurrency(totalExpenses)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{t('reports.netProfit')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className={`text-3xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(netProfit)}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Self-Employment Tax Estimate */}
            <Card>
              <CardHeader>
                <CardTitle>{t('reports.selfEmploymentTaxEstimate')}</CardTitle>
                <CardDescription>
                  {t('reports.seTaxDescription')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('reports.netProfit')}</p>
                    <p className="text-xl font-semibold">{formatCurrency(netProfit)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{t('reports.estSeTaxAnnual')}</p>
                    <p className="text-xl font-semibold text-orange-600">
                      {formatCurrency(selfEmploymentTax)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{t('reports.deductibleHalf')}</p>
                    <p className="text-xl font-semibold text-green-600">
                      {formatCurrency(deductibleHalfSE)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{t('reports.estQuarterlyPayment')}</p>
                    <p className="text-xl font-semibold text-blue-600">
                      {formatCurrency(quarterlyPayment)}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  {t('reports.taxEstimateDisclaimer')}
                </p>
              </CardContent>
            </Card>

            {/* Taxable Income Summary */}
            <Card>
              <CardHeader>
                <CardTitle>{t('reports.adjustedTaxableIncome')}</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    <TableRow>
                      <TableCell>{t('reports.grossIncomeScheduleC')}</TableCell>
                      <TableCell className="text-right">{formatCurrency(totalIncome)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>{t('reports.totalExpensesScheduleC')}</TableCell>
                      <TableCell className="text-right text-red-600">
                        ({formatCurrency(totalExpenses)})
                      </TableCell>
                    </TableRow>
                    <TableRow className="font-semibold">
                      <TableCell>{t('reports.netProfitScheduleC')}</TableCell>
                      <TableCell className="text-right">{formatCurrency(netProfit)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>{t('reports.deductibleSelfEmploymentTax')}</TableCell>
                      <TableCell className="text-right text-green-600">
                        ({formatCurrency(deductibleHalfSE)})
                      </TableCell>
                    </TableRow>
                    <TableRow className="text-lg font-bold">
                      <TableCell>{t('reports.taxableSelfEmploymentIncome')}</TableCell>
                      <TableCell className="text-right">{formatCurrency(taxableIncome)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Schedule C Tab */}
          <TabsContent value="schedule-c" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{t('reports.scheduleCExpensesByCategory')}</CardTitle>
                <CardDescription>
                  {t('reports.scheduleCExpensesDescription')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('expenses.category')}</TableHead>
                      <TableHead className="text-right">{t('common.amount')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Object.entries(EXPENSE_CATEGORIES).map(([key]) => {
                      const amount = expensesByCategory[key as ExpenseCategory] || 0
                      if (amount === 0) return null
                      return (
                        <TableRow key={key}>
                          <TableCell>{t(CATEGORY_TRANSLATION_KEYS[key as ExpenseCategory])}</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(amount)}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    <TableRow className="font-bold border-t-2">
                      <TableCell>{t('reports.totalDeductibleExpenses')}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(
                          Object.values(expensesByCategory).reduce((a, b) => a + b, 0)
                        )}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Monthly Tab */}
          <TabsContent value="monthly" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{t('reports.monthlyBreakdown')}</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('reports.month')}</TableHead>
                      <TableHead className="text-right">{t('nav.income')}</TableHead>
                      <TableHead className="text-right">{t('nav.expenses')}</TableHead>
                      <TableHead className="text-right">{t('reports.net')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {months.map((month, index) => {
                      const income = monthlyIncome[index]
                      const expenses = monthlyExpenses[index]
                      const net = income - expenses
                      return (
                        <TableRow key={month}>
                          <TableCell>{month}</TableCell>
                          <TableCell className="text-right text-green-600">
                            {formatCurrency(income)}
                          </TableCell>
                          <TableCell className="text-right text-red-600">
                            {formatCurrency(expenses)}
                          </TableCell>
                          <TableCell className={`text-right font-medium ${net >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {formatCurrency(net)}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    <TableRow className="font-bold border-t-2">
                      <TableCell>{t('reports.yearTotal')}</TableCell>
                      <TableCell className="text-right text-green-600">
                        {formatCurrency(totalIncome)}
                      </TableCell>
                      <TableCell className="text-right text-red-600">
                        {formatCurrency(totalExpenses)}
                      </TableCell>
                      <TableCell className={`text-right ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(netProfit)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Export Tab */}
          <TabsContent value="export" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    {t('reports.incomeReport')}
                  </CardTitle>
                  <CardDescription>
                    {t('reports.exportIncomeDescription', { year })}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={() => exportToCSV('income')} className="w-full">
                    <Download className="mr-2 h-4 w-4" />
                    {t('common.downloadCsv')}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    {t('reports.expensesReport')}
                  </CardTitle>
                  <CardDescription>
                    {t('reports.exportExpensesDescription', { year })}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={() => exportToCSV('expenses')} className="w-full">
                    <Download className="mr-2 h-4 w-4" />
                    {t('common.downloadCsv')}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    {t('reports.taxSummary')}
                  </CardTitle>
                  <CardDescription>
                    {t('reports.exportSummaryDescription', { year })}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={() => exportToCSV('summary')} className="w-full">
                    <Download className="mr-2 h-4 w-4" />
                    {t('common.downloadCsv')}
                  </Button>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>{t('reports.taxFilingTips')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="font-medium">{t('reports.importantDates', { year })}</p>
                  <ul className="ml-4 mt-1 list-disc text-muted-foreground">
                    <li>{t('reports.q1DueDate', { year })}</li>
                    <li>{t('reports.q2DueDate', { year })}</li>
                    <li>{t('reports.q3DueDate', { year })}</li>
                    <li>{t('reports.q4DueDate', { nextYear: year + 1 })}</li>
                    <li>{t('reports.taxReturnDue', { nextYear: year + 1 })}</li>
                  </ul>
                </div>
                <div>
                  <p className="font-medium">{t('reports.recordsToKeep')}</p>
                  <ul className="ml-4 mt-1 list-disc text-muted-foreground">
                    <li>{t('reports.recordsItem1')}</li>
                    <li>{t('reports.recordsItem2')}</li>
                    <li>{t('reports.recordsItem3')}</li>
                    <li>{t('reports.recordsItem4')}</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
