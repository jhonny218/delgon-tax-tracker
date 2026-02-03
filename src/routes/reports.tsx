import { createFileRoute } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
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

function ReportsPage() {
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

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]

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
          <h1>Tax Reports</h1>
          <p className="text-muted-foreground">Schedule C summary and tax estimates for {year}</p>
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
        <div className="text-center text-muted-foreground">Loading...</div>
      ) : (
        <Tabs defaultValue="summary" className="space-y-6">
          <TabsList>
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="schedule-c">Schedule C</TabsTrigger>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="export">Export</TabsTrigger>
          </TabsList>

          {/* Summary Tab */}
          <TabsContent value="summary" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-green-600">Gross Income</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{formatCurrency(totalIncome)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-red-600">Total Expenses</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{formatCurrency(totalExpenses)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Net Profit</CardTitle>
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
                <CardTitle>Self-Employment Tax Estimate</CardTitle>
                <CardDescription>
                  Estimated SE tax (15.3%) on 92.35% of net profit
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Net Profit</p>
                    <p className="text-xl font-semibold">{formatCurrency(netProfit)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Est. SE Tax (Annual)</p>
                    <p className="text-xl font-semibold text-orange-600">
                      {formatCurrency(selfEmploymentTax)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Deductible Half</p>
                    <p className="text-xl font-semibold text-green-600">
                      {formatCurrency(deductibleHalfSE)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Est. Quarterly Payment</p>
                    <p className="text-xl font-semibold text-blue-600">
                      {formatCurrency(quarterlyPayment)}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  * These are estimates only. Consult a tax professional for accurate calculations.
                  Quarterly payments are due April 15, June 15, September 15, and January 15.
                </p>
              </CardContent>
            </Card>

            {/* Taxable Income Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Adjusted Taxable Income</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    <TableRow>
                      <TableCell>Gross Income (Schedule C, Line 1)</TableCell>
                      <TableCell className="text-right">{formatCurrency(totalIncome)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Total Expenses (Schedule C, Line 28)</TableCell>
                      <TableCell className="text-right text-red-600">
                        ({formatCurrency(totalExpenses)})
                      </TableCell>
                    </TableRow>
                    <TableRow className="font-semibold">
                      <TableCell>Net Profit (Schedule C, Line 31)</TableCell>
                      <TableCell className="text-right">{formatCurrency(netProfit)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Deductible Self-Employment Tax</TableCell>
                      <TableCell className="text-right text-green-600">
                        ({formatCurrency(deductibleHalfSE)})
                      </TableCell>
                    </TableRow>
                    <TableRow className="text-lg font-bold">
                      <TableCell>Taxable Self-Employment Income</TableCell>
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
                <CardTitle>Schedule C - Expenses by Category</CardTitle>
                <CardDescription>
                  Deductible expenses organized by Schedule C line items
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Object.entries(EXPENSE_CATEGORIES).map(([key, label]) => {
                      const amount = expensesByCategory[key as ExpenseCategory] || 0
                      if (amount === 0) return null
                      return (
                        <TableRow key={key}>
                          <TableCell>{label}</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(amount)}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    <TableRow className="font-bold border-t-2">
                      <TableCell>Total Deductible Expenses</TableCell>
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
                <CardTitle>Monthly Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month</TableHead>
                      <TableHead className="text-right">Income</TableHead>
                      <TableHead className="text-right">Expenses</TableHead>
                      <TableHead className="text-right">Net</TableHead>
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
                      <TableCell>Year Total</TableCell>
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
                    Income Report
                  </CardTitle>
                  <CardDescription>
                    Export all income records for {year}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={() => exportToCSV('income')} className="w-full">
                    <Download className="mr-2 h-4 w-4" />
                    Download CSV
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Expenses Report
                  </CardTitle>
                  <CardDescription>
                    Export all expense records for {year}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={() => exportToCSV('expenses')} className="w-full">
                    <Download className="mr-2 h-4 w-4" />
                    Download CSV
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Tax Summary
                  </CardTitle>
                  <CardDescription>
                    Export Schedule C summary for {year}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={() => exportToCSV('summary')} className="w-full">
                    <Download className="mr-2 h-4 w-4" />
                    Download CSV
                  </Button>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Tax Filing Tips</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="font-medium">Important Dates for {year}:</p>
                  <ul className="ml-4 mt-1 list-disc text-muted-foreground">
                    <li>Q1 Estimated Tax Due: April 15, {year}</li>
                    <li>Q2 Estimated Tax Due: June 15, {year}</li>
                    <li>Q3 Estimated Tax Due: September 15, {year}</li>
                    <li>Q4 Estimated Tax Due: January 15, {year + 1}</li>
                    <li>Tax Return Due: April 15, {year + 1}</li>
                  </ul>
                </div>
                <div>
                  <p className="font-medium">Records to Keep:</p>
                  <ul className="ml-4 mt-1 list-disc text-muted-foreground">
                    <li>All receipts for business expenses</li>
                    <li>Bank and credit card statements</li>
                    <li>Invoices sent to clients</li>
                    <li>Records of payments received</li>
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
