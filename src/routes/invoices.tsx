import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Pencil, Trash2, Download, Eye } from 'lucide-react'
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
import { useInvoices, useInvoiceMutations, useClients, useIncomeMutations } from '@/hooks/useSupabase'
import { formatCurrency, formatDate, generateInvoiceNumber } from '@/lib/utils'
import { generateInvoicePDF } from '@/lib/pdfGenerator'
import type { Invoice, InvoiceInsert, InvoiceItem } from '@/types/database'

export const Route = createFileRoute('/invoices')({
  component: InvoicesPage,
})

const STATUS_COLORS: Record<string, 'default' | 'secondary' | 'success' | 'warning' | 'destructive'> = {
  draft: 'secondary',
  sent: 'default',
  paid: 'success',
  overdue: 'warning',
  cancelled: 'destructive',
}

const STATUS_TRANSLATION_KEYS: Record<string, string> = {
  draft: 'invoices.statuses.draft',
  sent: 'invoices.statuses.sent',
  paid: 'invoices.statuses.paid',
  overdue: 'invoices.statuses.overdue',
  cancelled: 'invoices.statuses.cancelled',
}

function InvoicesPage() {
  const { t } = useTranslation()
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const { data: invoiceData, loading, refetch } = useInvoices(year)
  const { data: clients } = useClients()
  const { createInvoice, updateInvoice, deleteInvoice, loading: mutating } = useInvoiceMutations()
  const { createIncome } = useIncomeMutations()

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null)
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null)

  const [formData, setFormData] = useState<Partial<InvoiceInsert>>({
    invoice_number: generateInvoiceNumber(),
    client_name: '',
    client_email: '',
    client_address: '',
    date: new Date().toISOString().split('T')[0],
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'draft',
    subtotal: 170,
    tax_rate: 0,
    tax_amount: 0,
    total: 170,
    notes: '',
    items: [{ description: 'Cleaning Services', quantity: 1, rate: 170, amount: 170 }],
  })

  const totalPending = invoiceData
    .filter((inv) => inv.status === 'sent' || inv.status === 'draft')
    .reduce((sum, inv) => sum + Number(inv.total), 0)

  const totalPaid = invoiceData
    .filter((inv) => inv.status === 'paid')
    .reduce((sum, inv) => sum + Number(inv.total), 0)

  const handleOpenDialog = (invoice?: Invoice) => {
    if (invoice) {
      setEditingInvoice(invoice)
      setFormData({
        invoice_number: invoice.invoice_number,
        client_id: invoice.client_id || undefined,
        client_name: invoice.client_name,
        client_email: invoice.client_email || '',
        client_address: invoice.client_address || '',
        date: invoice.date,
        due_date: invoice.due_date,
        status: invoice.status,
        subtotal: invoice.subtotal,
        tax_rate: invoice.tax_rate,
        tax_amount: invoice.tax_amount,
        total: invoice.total,
        notes: invoice.notes || '',
        items: invoice.items.length > 0 ? invoice.items : [{ description: '', quantity: 1, rate: 0, amount: 0 }],
      })
    } else {
      setEditingInvoice(null)
      setFormData({
        invoice_number: generateInvoiceNumber(),
        client_name: '',
        client_email: '',
        client_address: '',
        date: new Date().toISOString().split('T')[0],
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'draft',
        subtotal: 170,
        tax_rate: 0,
        tax_amount: 0,
        total: 170,
        notes: '',
        items: [{ description: 'Cleaning Services', quantity: 1, rate: 170, amount: 170 }],
      })
    }
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
    setEditingInvoice(null)
  }

  const handleClientSelect = (clientId: string) => {
    const client = clients.find((c) => c.id === clientId)
    if (client) {
      const address = [client.address, client.city, client.state, client.zip]
        .filter(Boolean)
        .join(', ')
      setFormData({
        ...formData,
        client_id: clientId,
        client_name: client.name,
        client_email: client.email || '',
        client_address: address,
      })
    }
  }

  const updateItemsAndTotals = (items: InvoiceItem[], taxRate: number) => {
    const updatedItems = items.map((item) => ({
      ...item,
      amount: item.quantity * item.rate,
    }))
    const subtotal = updatedItems.reduce((sum, item) => sum + item.amount, 0)
    const taxAmount = subtotal * (taxRate / 100)
    const total = subtotal + taxAmount

    setFormData({
      ...formData,
      items: updatedItems,
      subtotal,
      tax_rate: taxRate,
      tax_amount: taxAmount,
      total,
    })
  }

  const handleItemChange = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const items = [...(formData.items || [])]
    items[index] = { ...items[index], [field]: value }
    updateItemsAndTotals(items, formData.tax_rate || 0)
  }

  const addItem = () => {
    const items = [...(formData.items || []), { description: '', quantity: 1, rate: 0, amount: 0 }]
    updateItemsAndTotals(items, formData.tax_rate || 0)
  }

  const removeItem = (index: number) => {
    const items = (formData.items || []).filter((_, i) => i !== index)
    if (items.length === 0) {
      items.push({ description: '', quantity: 1, rate: 0, amount: 0 })
    }
    updateItemsAndTotals(items, formData.tax_rate || 0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.client_name || !formData.date || !formData.due_date) {
      return
    }

    const invoiceInsert: InvoiceInsert = {
      invoice_number: formData.invoice_number!,
      client_id: formData.client_id,
      client_name: formData.client_name,
      client_email: formData.client_email,
      client_address: formData.client_address,
      date: formData.date,
      due_date: formData.due_date,
      status: formData.status || 'draft',
      subtotal: formData.subtotal || 0,
      tax_rate: formData.tax_rate || 0,
      tax_amount: formData.tax_amount || 0,
      total: formData.total || 0,
      notes: formData.notes,
      items: formData.items || [],
    }

    let result: Invoice | null
    if (editingInvoice) {
      result = await updateInvoice(editingInvoice.id, invoiceInsert)
    } else {
      result = await createInvoice(invoiceInsert)
    }

    handleCloseDialog()
    refetch()

    return result
  }

  const handleStatusChange = async (invoice: Invoice, newStatus: Invoice['status']) => {
    const previousStatus = invoice.status

    await updateInvoice(invoice.id, { status: newStatus })

    // If marking as paid, create income record
    if (newStatus === 'paid' && previousStatus !== 'paid') {
      await createIncome({
        client_id: invoice.client_id,
        client_name: invoice.client_name,
        date: new Date().toISOString().split('T')[0],
        amount: invoice.total,
        description: `Invoice ${invoice.invoice_number}`,
        payment_method: 'Invoice',
        invoice_id: invoice.id,
      })
    }

    refetch()
  }

  const handleDelete = async (id: string) => {
    if (confirm(t('invoices.confirmDeleteInvoice'))) {
      await deleteInvoice(id)
      refetch()
    }
  }

  const handleDownloadPDF = (invoice: Invoice) => {
    generateInvoicePDF(invoice)
  }

  const handlePreview = (invoice: Invoice) => {
    setPreviewInvoice(invoice)
    setIsPreviewOpen(true)
  }

  const years = Array.from({ length: 5 }, (_, i) => currentYear - i)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1>{t('invoices.title')}</h1>
          <p className="text-muted-foreground">{t('invoices.subtitle')}</p>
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
            {t('invoices.newInvoice')}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t('invoices.pending')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-orange-600">
              {formatCurrency(totalPending)}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('common.invoicesCount', { count: invoiceData.filter((i) => i.status === 'sent' || i.status === 'draft').length })}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t('invoices.paid')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600">
              {formatCurrency(totalPaid)}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('common.invoicesCount', { count: invoiceData.filter((i) => i.status === 'paid').length })}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Invoices Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 text-center text-muted-foreground">{t('common.loading')}</div>
          ) : invoiceData.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              {t('invoices.noInvoiceRecords', { year })}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('invoices.invoiceNumber')}</TableHead>
                  <TableHead>{t('income.client')}</TableHead>
                  <TableHead>{t('common.date')}</TableHead>
                  <TableHead>{t('invoices.dueDate')}</TableHead>
                  <TableHead>{t('common.status')}</TableHead>
                  <TableHead className="text-right">{t('common.total')}</TableHead>
                  <TableHead className="w-32">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoiceData.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-mono">{invoice.invoice_number}</TableCell>
                    <TableCell className="font-medium">{invoice.client_name}</TableCell>
                    <TableCell>{formatDate(invoice.date)}</TableCell>
                    <TableCell>{formatDate(invoice.due_date)}</TableCell>
                    <TableCell>
                      <Select
                        value={invoice.status}
                        onValueChange={(v) => handleStatusChange(invoice, v as Invoice['status'])}
                      >
                        <SelectTrigger className="h-7 w-28">
                          <Badge variant={STATUS_COLORS[invoice.status]}>
                            {t(STATUS_TRANSLATION_KEYS[invoice.status])}
                          </Badge>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">{t('invoices.statuses.draft')}</SelectItem>
                          <SelectItem value="sent">{t('invoices.statuses.sent')}</SelectItem>
                          <SelectItem value="paid">{t('invoices.statuses.paid')}</SelectItem>
                          <SelectItem value="overdue">{t('invoices.statuses.overdue')}</SelectItem>
                          <SelectItem value="cancelled">{t('invoices.statuses.cancelled')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(invoice.total)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handlePreview(invoice)}
                          title={t('common.preview')}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDownloadPDF(invoice)}
                          title={t('common.downloadPdf')}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenDialog(invoice)}
                          title={t('common.edit')}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(invoice.id)}
                          title={t('common.delete')}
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

      {/* Create/Edit Invoice Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingInvoice ? t('invoices.editInvoice') : t('invoices.createInvoice')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('invoices.invoiceNumber')}</Label>
                <Input
                  value={formData.invoice_number}
                  onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t('common.status')}</Label>
                <Select
                  value={formData.status}
                  onValueChange={(v) => setFormData({ ...formData, status: v as Invoice['status'] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">{t('invoices.statuses.draft')}</SelectItem>
                    <SelectItem value="sent">{t('invoices.statuses.sent')}</SelectItem>
                    <SelectItem value="paid">{t('invoices.statuses.paid')}</SelectItem>
                    <SelectItem value="overdue">{t('invoices.statuses.overdue')}</SelectItem>
                    <SelectItem value="cancelled">{t('invoices.statuses.cancelled')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('income.client')}</Label>
              <Select value={formData.client_id || ''} onValueChange={handleClientSelect}>
                <SelectTrigger>
                  <SelectValue placeholder={t('invoices.selectAClient')} />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('invoices.clientEmail')}</Label>
                <Input
                  type="email"
                  value={formData.client_email ?? ''}
                  onChange={(e) => setFormData({ ...formData, client_email: e.target.value })}
                  placeholder="client@email.com"
                />
              </div>
              <div className="space-y-2">
                <Label>{t('invoices.clientAddress')}</Label>
                <Input
                  value={formData.client_address ?? ''}
                  onChange={(e) => setFormData({ ...formData, client_address: e.target.value })}
                  placeholder={t('invoices.clientAddress')}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('invoices.invoiceDate')}</Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t('invoices.dueDate')}</Label>
                <Input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-2">
              <Label>{t('invoices.lineItems')}</Label>
              <div className="space-y-2">
                {(formData.items || []).map((item, index) => (
                  <div key={index} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-5">
                      <Input
                        placeholder={t('common.description')}
                        value={item.description}
                        onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        placeholder={t('invoices.quantity')}
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        placeholder={t('invoices.rate')}
                        step="0.01"
                        min="0"
                        value={item.rate}
                        onChange={(e) => handleItemChange(index, 'rate', Number(e.target.value))}
                      />
                    </div>
                    <div className="col-span-2 text-right font-medium py-2">
                      {formatCurrency(item.quantity * item.rate)}
                    </div>
                    <div className="col-span-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(index)}
                        disabled={(formData.items || []).length === 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="mr-2 h-4 w-4" />
                {t('invoices.addItem')}
              </Button>
            </div>

            {/* Totals */}
            <div className="space-y-2 border-t pt-4">
              <div className="flex justify-between">
                <span>{t('common.subtotal')}</span>
                <span className="font-medium">{formatCurrency(formData.subtotal || 0)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>{t('invoices.taxRate')}</span>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  className="w-24"
                  value={formData.tax_rate}
                  onChange={(e) => updateItemsAndTotals(formData.items || [], Number(e.target.value))}
                />
              </div>
              <div className="flex justify-between">
                <span>{t('invoices.taxAmount')}</span>
                <span className="font-medium">{formatCurrency(formData.tax_amount || 0)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>{t('common.total')}</span>
                <span>{formatCurrency(formData.total || 0)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('common.notes')}</Label>
              <Textarea
                value={formData.notes ?? ''}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder={t('invoices.paymentTerms')}
                rows={2}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={mutating}>
                {mutating ? t('common.saving') : editingInvoice ? t('common.update') : t('common.create')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('invoices.invoicePreview')}</DialogTitle>
          </DialogHeader>
          {previewInvoice && (
            <div className="space-y-4">
              <div className="flex justify-between">
                <div>
                  <h2 className="text-2xl font-bold">{t('app.title')}</h2>
                  <p className="text-muted-foreground">{t('invoices.homeCleaningServices')}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-lg">{previewInvoice.invoice_number}</p>
                  <Badge variant={STATUS_COLORS[previewInvoice.status]}>
                    {t(STATUS_TRANSLATION_KEYS[previewInvoice.status])}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium">{t('invoices.billTo')}</p>
                  <p>{previewInvoice.client_name}</p>
                  {previewInvoice.client_email && <p>{previewInvoice.client_email}</p>}
                  {previewInvoice.client_address && <p>{previewInvoice.client_address}</p>}
                </div>
                <div className="text-right">
                  <p>{t('common.date')}: {formatDate(previewInvoice.date)}</p>
                  <p>{t('invoices.dueDate')}: {formatDate(previewInvoice.due_date)}</p>
                </div>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.description')}</TableHead>
                    <TableHead className="text-right">{t('invoices.quantity')}</TableHead>
                    <TableHead className="text-right">{t('invoices.rate')}</TableHead>
                    <TableHead className="text-right">{t('common.amount')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewInvoice.items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{item.description}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.rate)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="space-y-1 text-right">
                <p>{t('common.subtotal')}: {formatCurrency(previewInvoice.subtotal)}</p>
                {previewInvoice.tax_rate > 0 && (
                  <p>{t('invoices.taxAmount')} ({previewInvoice.tax_rate}%): {formatCurrency(previewInvoice.tax_amount)}</p>
                )}
                <p className="text-xl font-bold">{t('common.total')}: {formatCurrency(previewInvoice.total)}</p>
              </div>

              {previewInvoice.notes && (
                <div className="border-t pt-4">
                  <p className="text-sm text-muted-foreground">{previewInvoice.notes}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>
              {t('common.close')}
            </Button>
            {previewInvoice && (
              <Button onClick={() => handleDownloadPDF(previewInvoice)}>
                <Download className="mr-2 h-4 w-4" />
                {t('common.downloadPdf')}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
