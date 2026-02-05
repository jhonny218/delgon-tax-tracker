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
} from '@/components/ui'
import { useIncome, useIncomeMutations, useClients } from '@/hooks/useSupabase'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Income, IncomeInsert } from '@/types/database'

export const Route = createFileRoute('/income')({
  component: IncomePage,
})

const PAYMENT_METHODS = ['Cash', 'Check', 'Venmo', 'Zelle', 'PayPal', 'Credit Card', 'Bank Transfer', 'Other'] as const

const PAYMENT_METHOD_KEYS: Record<typeof PAYMENT_METHODS[number], string> = {
  'Cash': 'income.paymentMethods.cash',
  'Check': 'income.paymentMethods.check',
  'Venmo': 'income.paymentMethods.venmo',
  'Zelle': 'income.paymentMethods.zelle',
  'PayPal': 'income.paymentMethods.paypal',
  'Credit Card': 'income.paymentMethods.creditCard',
  'Bank Transfer': 'income.paymentMethods.bankTransfer',
  'Other': 'income.paymentMethods.other',
}

function IncomePage() {
  const { t } = useTranslation()
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const { data: incomeData, loading, refetch } = useIncome(year)
  const { data: clients } = useClients()
  const { createIncome, updateIncome, deleteIncome, loading: mutating } = useIncomeMutations()

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingIncome, setEditingIncome] = useState<Income | null>(null)
  const [formData, setFormData] = useState<Partial<IncomeInsert>>({
    client_name: '',
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    description: '',
    payment_method: 'Cash',
  })

  const totalIncome = incomeData.reduce((sum, item) => sum + Number(item.amount), 0)

  const handleOpenDialog = (income?: Income) => {
    if (income) {
      setEditingIncome(income)
      setFormData({
        client_id: income.client_id || undefined,
        client_name: income.client_name,
        date: income.date,
        amount: income.amount,
        description: income.description || '',
        payment_method: income.payment_method || 'Cash',
      })
    } else {
      setEditingIncome(null)
      setFormData({
        client_name: '',
        date: new Date().toISOString().split('T')[0],
        amount: 0,
        description: '',
        payment_method: 'Cash',
      })
    }
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
    setEditingIncome(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.client_name || !formData.date || !formData.amount) {
      return
    }

    const incomeData: IncomeInsert = {
      client_id: formData.client_id,
      client_name: formData.client_name,
      date: formData.date,
      amount: Number(formData.amount),
      description: formData.description,
      payment_method: formData.payment_method,
    }

    if (editingIncome) {
      await updateIncome(editingIncome.id, incomeData)
    } else {
      await createIncome(incomeData)
    }

    handleCloseDialog()
    refetch()
  }

  const handleDelete = async (id: string) => {
    if (confirm(t('income.confirmDeleteIncome'))) {
      await deleteIncome(id)
      refetch()
    }
  }

  const handleClientSelect = (clientId: string) => {
    const client = clients.find(c => c.id === clientId)
    if (client) {
      setFormData({
        ...formData,
        client_id: clientId,
        client_name: client.name,
      })
    }
  }

  const years = Array.from({ length: 5 }, (_, i) => currentYear - i)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1>{t('income.title')}</h1>
          <p className="text-muted-foreground">{t('income.subtitle')}</p>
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
            {t('income.addIncome')}
          </Button>
        </div>
      </div>

      {/* Summary Card */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">{t('income.yearTotal')}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold text-green-600">
            {formatCurrency(totalIncome)}
          </p>
          <p className="text-sm text-muted-foreground">
            {t('common.transactionsIn', { count: incomeData.length, year })}
          </p>
        </CardContent>
      </Card>

      {/* Income Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 text-center text-muted-foreground">{t('common.loading')}</div>
          ) : incomeData.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              {t('income.noIncomeRecords', { year })}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('common.date')}</TableHead>
                  <TableHead>{t('income.client')}</TableHead>
                  <TableHead>{t('common.description')}</TableHead>
                  <TableHead>{t('income.paymentMethod')}</TableHead>
                  <TableHead className="text-right">{t('common.amount')}</TableHead>
                  <TableHead className="w-24">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incomeData.map((income) => (
                  <TableRow key={income.id}>
                    <TableCell>{formatDate(income.date)}</TableCell>
                    <TableCell className="font-medium">{income.client_name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {income.description || '-'}
                    </TableCell>
                    <TableCell>
                      {income.payment_method
                        ? t(PAYMENT_METHOD_KEYS[income.payment_method as typeof PAYMENT_METHODS[number]] || income.payment_method)
                        : '-'}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-green-600">
                      {formatCurrency(income.amount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenDialog(income)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(income.id)}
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
              {editingIncome ? t('income.editIncome') : t('income.addIncome')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="client">{t('income.client')}</Label>
              {clients.length > 0 ? (
                <Select
                  value={formData.client_id || ''}
                  onValueChange={handleClientSelect}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('income.selectClient')} />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              <Input
                id="client_name"
                value={formData.client_name}
                onChange={(e) =>
                  setFormData({ ...formData, client_name: e.target.value })
                }
                placeholder={t('income.clientName')}
                required
              />
            </div>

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
              <Label htmlFor="payment_method">{t('income.paymentMethod')}</Label>
              <Select
                value={formData.payment_method ?? undefined}
                onValueChange={(v) =>
                  setFormData({ ...formData, payment_method: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((method) => (
                    <SelectItem key={method} value={method}>
                      {t(PAYMENT_METHOD_KEYS[method])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t('common.description')}</Label>
              <Textarea
                id="description"
                value={formData.description ?? ''}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder={t('income.serviceDetails')}
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={mutating}>
                {mutating ? t('common.saving') : editingIncome ? t('common.update') : t('common.add')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
