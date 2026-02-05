import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import i18n from '@/i18n'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, locale?: string): string {
  const currentLocale = locale || i18n.language || 'en'
  const localeMap: Record<string, string> = {
    en: 'en-US',
    es: 'es-US',
  }
  return new Intl.NumberFormat(localeMap[currentLocale] || 'en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount)
}

export function formatDate(date: string | Date, locale?: string): string {
  const currentLocale = locale || i18n.language || 'en'
  const localeMap: Record<string, string> = {
    en: 'en-US',
    es: 'es-ES',
  }
  return new Date(date).toLocaleDateString(localeMap[currentLocale] || 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function generateInvoiceNumber(): string {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
  return `INV-${year}${month}-${random}`
}
