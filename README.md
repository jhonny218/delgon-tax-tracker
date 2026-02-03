# Delgon Services Tax Tracker

A tax tracking and invoicing web application for Delgon Services home cleaning business. Track income, expenses, create invoices with PDF export, and generate tax reports for Schedule C filing.

## Features

- **Dashboard**: Financial overview with income, expenses, net profit, and tax estimates
- **Income Tracking**: Record client payments with payment methods and descriptions
- **Expense Tracking**: Categorize expenses by Schedule C categories
- **Invoices**: Create, edit, and manage invoices with PDF export
- **Tax Reports**: Schedule C summary, monthly breakdown, and CSV exports

## Tech Stack

- React 18 + TypeScript + Vite
- Supabase (PostgreSQL)
- Tailwind CSS + shadcn/ui components
- TanStack Router (File-Based Routing)
- jsPDF for invoice PDF generation

## Setup

### 1. Install Dependencies

```bash
cd delgon-tax-tracker
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor and run the migration script:
   - Copy the contents of `supabase/migrations/001_initial_schema.sql`
   - Paste and run in the SQL Editor
3. Get your project credentials:
   - Go to Settings > API
   - Copy the Project URL and anon/public key

### 3. Configure Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Run Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### 5. Build for Production

```bash
npm run build
```

## Project Structure

```
src/
├── components/
│   ├── ui/           # shadcn/ui components
│   └── Layout.tsx    # Main layout with navigation
├── hooks/
│   └── useSupabase.ts # Data fetching hooks
├── lib/
│   ├── supabase.ts   # Supabase client
│   ├── pdfGenerator.ts # Invoice PDF generation
│   └── utils.ts      # Utility functions
├── routes/           # TanStack Router file-based routes
│   ├── __root.tsx    # Root layout
│   ├── index.tsx     # Dashboard
│   ├── income.tsx    # Income tracking
│   ├── expenses.tsx  # Expense tracking
│   ├── invoices.tsx  # Invoice management
│   └── reports.tsx   # Tax reports
├── types/
│   └── database.ts   # TypeScript types and Schedule C categories
└── main.tsx          # App entry point
```

## Deployment (Vercel)

1. Push to GitHub
2. Connect to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

## Schedule C Categories

The app includes all standard Schedule C expense categories plus cleaning business specific ones:
- Cleaning Supplies
- Equipment
- Uniforms/Work Clothes
- Phone/Communication
- Software/Apps
- Training/Education
- Mileage
- And all standard IRS Schedule C categories

## Tax Estimates

The app provides rough estimates for:
- Self-employment tax (15.3% of net profit)
- Quarterly estimated tax payments
- Deductible half of SE tax

**Note**: These are estimates only. Consult a tax professional for accurate calculations.
