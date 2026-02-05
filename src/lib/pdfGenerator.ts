import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatCurrency, formatDate } from './utils'
import type { Invoice } from '@/types/database'

// Extend jsPDF type to include autoTable
declare module 'jspdf' {
  interface jsPDF {
    lastAutoTable: {
      finalY: number
    }
  }
}

export function generateInvoicePDF(invoice: Invoice): void {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 20

  // Colors
  const primaryColor: [number, number, number] = [34, 34, 34]
  const secondaryColor: [number, number, number] = [100, 100, 100]
  const accentColor: [number, number, number] = [59, 130, 246]

  // Header - Company Info
  doc.setFontSize(24)
  doc.setTextColor(...primaryColor)
  doc.setFont('helvetica', 'bold')
  doc.text('Delgon Services LLC', margin, 25)

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...secondaryColor)
  doc.text('Professional Home Cleaning', margin, 32)

  // Invoice title and number
  doc.setFontSize(28)
  doc.setTextColor(...accentColor)
  doc.setFont('helvetica', 'bold')
  doc.text('INVOICE', pageWidth - margin, 25, { align: 'right' })

  doc.setFontSize(10)
  doc.setTextColor(...secondaryColor)
  doc.setFont('helvetica', 'normal')
  doc.text(`#${invoice.invoice_number}`, pageWidth - margin, 32, { align: 'right' })

  // Status badge
  const statusColors: Record<string, [number, number, number]> = {
    draft: [156, 163, 175],
    sent: [59, 130, 246],
    paid: [34, 197, 94],
    overdue: [249, 115, 22],
    cancelled: [239, 68, 68],
  }
  const statusColor = statusColors[invoice.status] || [100, 100, 100]
  doc.setFillColor(...statusColor)
  doc.roundedRect(pageWidth - margin - 30, 36, 30, 8, 2, 2, 'F')
  doc.setFontSize(8)
  doc.setTextColor(255, 255, 255)
  doc.text(
    invoice.status.toUpperCase(),
    pageWidth - margin - 15,
    41.5,
    { align: 'center' }
  )

  // Horizontal line
  doc.setDrawColor(230, 230, 230)
  doc.setLineWidth(0.5)
  doc.line(margin, 50, pageWidth - margin, 50)

  // Bill To and Invoice Details
  let yPos = 60

  // Bill To
  doc.setFontSize(10)
  doc.setTextColor(...secondaryColor)
  doc.setFont('helvetica', 'bold')
  doc.text('BILL TO', margin, yPos)

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...primaryColor)
  yPos += 7
  doc.setFontSize(11)
  doc.text(invoice.client_name, margin, yPos)

  if (invoice.client_email) {
    yPos += 5
    doc.setFontSize(9)
    doc.setTextColor(...secondaryColor)
    doc.text(invoice.client_email, margin, yPos)
  }

  if (invoice.client_address) {
    yPos += 5
    doc.setFontSize(9)
    doc.setTextColor(...secondaryColor)
    doc.text(invoice.client_address, margin, yPos)
  }

  // Invoice Details (right side)
  let rightYPos = 60
  const rightX = pageWidth - margin - 50

  doc.setFontSize(9)
  doc.setTextColor(...secondaryColor)
  doc.text('Invoice Date:', rightX, rightYPos)
  doc.setTextColor(...primaryColor)
  doc.text(formatDate(invoice.date), rightX + 52, rightYPos, { align: 'right' })

  rightYPos += 6
  doc.setTextColor(...secondaryColor)
  doc.text('Due Date:', rightX, rightYPos)
  doc.setTextColor(...primaryColor)
  doc.text(formatDate(invoice.due_date), rightX + 52, rightYPos, { align: 'right' })

  // Line items table
  const tableStartY = Math.max(yPos, rightYPos) + 20

  const tableData = invoice.items.map((item) => [
    item.description,
    item.quantity.toString(),
    formatCurrency(item.rate),
    formatCurrency(item.amount),
  ])

  autoTable(doc, {
    startY: tableStartY,
    head: [['Description', 'Qty', 'Rate', 'Amount']],
    body: tableData,
    theme: 'plain',
    styles: {
      fontSize: 10,
      cellPadding: 5,
      textColor: primaryColor,
    },
    headStyles: {
      fillColor: [245, 245, 245],
      textColor: secondaryColor,
      fontStyle: 'bold',
      fontSize: 9,
    },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { cellWidth: 25, halign: 'center' },
      2: { cellWidth: 35, halign: 'right' },
      3: { cellWidth: 35, halign: 'right' },
    },
    margin: { left: margin, right: margin },
    alternateRowStyles: {
      fillColor: [250, 250, 250],
    },
  })

  // Totals section
  const finalY = doc.lastAutoTable.finalY + 10
  const totalsX = pageWidth - margin - 80

  doc.setFontSize(10)
  doc.setTextColor(...secondaryColor)

  // Subtotal
  doc.text('Subtotal:', totalsX, finalY)
  doc.setTextColor(...primaryColor)
  doc.text(formatCurrency(invoice.subtotal), pageWidth - margin, finalY, { align: 'right' })

  // Tax (if applicable)
  let currentY = finalY
  if (invoice.tax_rate > 0) {
    currentY += 7
    doc.setTextColor(...secondaryColor)
    doc.text(`Tax (${invoice.tax_rate}%):`, totalsX, currentY)
    doc.setTextColor(...primaryColor)
    doc.text(formatCurrency(invoice.tax_amount), pageWidth - margin, currentY, { align: 'right' })
  }

  // Total
  currentY += 10
  doc.setDrawColor(230, 230, 230)
  doc.line(totalsX - 10, currentY - 3, pageWidth - margin, currentY - 3)

  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...primaryColor)
  doc.text('Total Due:', totalsX, currentY + 3)
  doc.setTextColor(...accentColor)
  doc.text(formatCurrency(invoice.total), pageWidth - margin, currentY + 3, { align: 'right' })

  // Notes section
  if (invoice.notes) {
    currentY += 25
    doc.setFontSize(9)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...secondaryColor)
    doc.text('Notes:', margin, currentY)

    doc.setFont('helvetica', 'normal')
    currentY += 5
    const splitNotes = doc.splitTextToSize(invoice.notes, pageWidth - 2 * margin)
    doc.text(splitNotes, margin, currentY)
  }

  // Footer
  const footerY = doc.internal.pageSize.getHeight() - 20
  doc.setDrawColor(230, 230, 230)
  doc.line(margin, footerY - 10, pageWidth - margin, footerY - 10)

  doc.setFontSize(8)
  doc.setTextColor(...secondaryColor)
  doc.text('Thank you for your business!', pageWidth / 2, footerY - 5, { align: 'center' })
  doc.text('Make all checks payable to Delgon Service, LLC', pageWidth / 2, footerY, { align: 'center' })
  doc.text('If you have any questions concerning this invoice,', pageWidth / 2, footerY + 5, { align: 'center' })
  doc.text('contact Clara Delgado at 561-281-1730', pageWidth / 2, footerY + 10, { align: 'center' })

  // Save the PDF
  doc.save(`${invoice.invoice_number}.pdf`)
}
