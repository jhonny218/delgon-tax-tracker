import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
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
  Textarea,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Badge,
} from '@/components/ui'
import { useExpenses, useExpenseMutations } from '@/hooks/useSupabase'
import { formatCurrency, formatDate } from '@/lib/utils'
import { EXPENSE_CATEGORIES, type Expense, type ExpenseInsert, type ExpenseCategory } from '@/types/database'

export const Route = createFileRoute('/expenses')({
  component: ExpensesPage,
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

function ExpensesPage() {
  const { t } = useTranslation()
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const { data: expenseData, loading, refetch } = useExpenses(year)
  const { createExpense, updateExpense, deleteExpense, loading: mutating } = useExpenseMutations()

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [formData, setFormData] = useState<Partial<ExpenseInsert>>({
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    category: 'supplies',
    vendor: '',
    description: '',
    is_deductible: true,
  })

  const totalExpenses = expenseData.reduce((sum, item) => sum + Number(item.amount), 0)

  // Group expenses by category for summary
  const expensesByCategory = expenseData.reduce((acc, expense) => {
    const category = expense.category
    if (!acc[category]) {
      acc[category] = 0
    }
    acc[category] += Number(expense.amount)
    return acc
  }, {} as Record<string, number>)

  const handleOpenDialog = (expense?: Expense) => {
    if (expense) {
      setEditingExpense(expense)
      setFormData({
        date: expense.date,
        amount: expense.amount,
        category: expense.category,
        vendor: expense.vendor || '',
        description: expense.description || '',
        is_deductible: expense.is_deductible,
      })
    } else {
      setEditingExpense(null)
      setFormData({
        date: new Date().toISOString().split('T')[0],
        amount: 0,
        category: 'supplies',
        vendor: '',
        description: '',
        is_deductible: true,
      })
    }
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
    setEditingExpense(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.date || !formData.amount || !formData.category) {
      return
    }

    const expenseInsert: ExpenseInsert = {
      date: formData.date,
      amount: Number(formData.amount),
      category: formData.category as ExpenseCategory,
      vendor: formData.vendor || null,
      description: formData.description || null,
      is_deductible: formData.is_deductible ?? true,
    }

    if (editingExpense) {
      await updateExpense(editingExpense.id, expenseInsert)
    } else {
      await createExpense(expenseInsert)
    }

    handleCloseDialog()
    refetch()
  }

  const handleDelete = async (id: string) => {
    if (confirm(t('expenses.confirmDeleteExpense'))) {
      await deleteExpense(id)
      refetch()
    }
  }

  const years = Array.from({ length: 5 }, (_, i) => currentYear - i)
  const categoryEntries = Object.entries(EXPENSE_CATEGORIES) as [ExpenseCategory, string][]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1>{t('expenses.title')}</h1>
          <p className="text-muted-foreground">{t('expenses.subtitle')}</p>
        </div>
        <div className="flex gap-2">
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
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="mr-2 h-4 w-4" />
            {t('expenses.addExpense')}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t('expenses.totalExpenses')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-red-600">
              {formatCurrency(totalExpenses)}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('common.expensesIn', { count: expenseData.length, year })}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t('expenses.topCategories')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(expensesByCategory)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 3)
                .map(([category, amount]) => (
                  <div key={category} className="flex justify-between text-sm">
                    <span>{t(CATEGORY_TRANSLATION_KEYS[category as ExpenseCategory])}</span>
                    <span className="font-medium">{formatCurrency(amount)}</span>
                  </div>
                ))}
              {Object.keys(expensesByCategory).length === 0 && (
                <p className="text-sm text-muted-foreground">{t('expenses.noExpensesYet')}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expenses Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 text-center text-muted-foreground">{t('common.loading')}</div>
          ) : expenseData.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              {t('expenses.noExpenseRecords', { year })}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('common.date')}</TableHead>
                  <TableHead>{t('expenses.category')}</TableHead>
                  <TableHead>{t('expenses.vendor')}</TableHead>
                  <TableHead>{t('common.description')}</TableHead>
                  <TableHead>{t('expenses.deductible')}</TableHead>
                  <TableHead className="text-right">{t('common.amount')}</TableHead>
                  <TableHead className="w-24">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenseData.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>{formatDate(expense.date)}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {t(CATEGORY_TRANSLATION_KEYS[expense.category])}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {expense.vendor || '-'}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {expense.description || '-'}
                    </TableCell>
                    <TableCell>
                      {expense.is_deductible ? (
                        <Badge variant="success">{t('common.yes')}</Badge>
                      ) : (
                        <Badge variant="outline">{t('common.no')}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-red-600">
                      {formatCurrency(expense.amount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenDialog(expense)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(expense.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingExpense ? t('expenses.editExpense') : t('expenses.addExpense')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">{t('common.date')}</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">{t('common.amount')}</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData({ ...formData, amount: Number(e.target.value) })
                  }
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">{t('expenses.categoryScheduleC')}</Label>
              <Select
                value={formData.category}
                onValueChange={(v) =>
                  setFormData({ ...formData, category: v as ExpenseCategory })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categoryEntries.map(([key]) => (
                    <SelectItem key={key} value={key}>
                      {t(CATEGORY_TRANSLATION_KEYS[key])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="vendor">{t('expenses.vendorStore')}</Label>
              <Input
                id="vendor"
                value={formData.vendor ?? ''}
                onChange={(e) =>
                  setFormData({ ...formData, vendor: e.target.value })
                }
                placeholder={t('expenses.wherePurchased')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t('common.description')}</Label>
              <Textarea
                id="description"
                value={formData.description ?? ''}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder={t('expenses.whatPurchased')}
                rows={2}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_deductible"
                checked={formData.is_deductible}
                onChange={(e) =>
                  setFormData({ ...formData, is_deductible: e.target.checked })
                }
                className="h-4 w-4 rounded border-gray-300"
              />
              <Label htmlFor="is_deductible" className="font-normal">
                {t('expenses.taxDeductibleExpense')}
              </Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={mutating}>
                {mutating ? t('common.saving') : editingExpense ? t('common.update') : t('common.add')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
