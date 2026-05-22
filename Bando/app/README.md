# Personal Finance Management System (PFMS)

A comprehensive web-based application for managing personal finances, tracking income and expenses, and visualizing financial data. Built with React, TypeScript, Tailwind CSS, and Supabase.

![PFMS Dashboard](https://via.placeholder.com/800x400?text=PFMS+Dashboard)

## Features

### Core Features
- **User Authentication**: Secure login, registration, and password reset using Supabase Auth
- **Transaction Management**: Add, edit, delete, and view transactions with detailed information
- **Category Management**: Predefined categories for income and expenses with custom category support
- **Dashboard**: Overview of financial status with summary cards and recent transactions
- **Data Visualization**: Interactive charts (pie chart for expenses, bar chart for income vs expenses)
- **Search & Filter**: Filter transactions by date range, type, and search by keyword
- **Dark Mode**: Toggle between light and dark themes with preference persistence
- **Responsive Design**: Fully responsive layout for mobile, tablet, and desktop

### Technical Features
- **Real-time Updates**: Live data synchronization using Supabase subscriptions
- **Row Level Security**: Users can only access their own data
- **Form Validation**: Client-side validation for all user inputs
- **Toast Notifications**: User-friendly success and error messages
- **Protected Routes**: Authentication-based route protection

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS 3.4, shadcn/ui components
- **Backend**: Supabase (PostgreSQL + Auth + Realtime)
- **Charts**: Recharts
- **Icons**: Lucide React
- **Date Handling**: date-fns

## Project Structure

```
src/
├── components/
│   ├── auth/
│   │   └── ProtectedRoute.tsx    # Route protection component
│   ├── cards/
│   │   ├── SummaryCard.tsx       # Financial summary card
│   │   └── TransactionItem.tsx   # Transaction list item
│   ├── charts/
│   │   ├── ExpensePieChart.tsx   # Expense breakdown chart
│   │   └── IncomeExpenseBarChart.tsx  # Income vs expense chart
│   ├── forms/
│   │   └── TransactionForm.tsx   # Add/Edit transaction form
│   ├── layout/
│   │   ├── DashboardLayout.tsx   # Main layout wrapper
│   │   ├── Header.tsx            # Top navigation bar
│   │   └── Sidebar.tsx           # Side navigation menu
│   └── ui/                       # shadcn/ui components
├── contexts/
│   ├── AuthContext.tsx           # Authentication state management
│   ├── ThemeContext.tsx          # Dark/light theme management
│   └── ToastContext.tsx          # Toast notification system
├── hooks/
│   ├── useCategories.ts          # Category management hook
│   └── useTransactions.ts        # Transaction CRUD hook
├── pages/
│   ├── DashboardPage.tsx         # Main dashboard
│   ├── LoginPage.tsx             # User login
│   ├── RegisterPage.tsx          # User registration
│   ├── ReportsPage.tsx           # Financial reports
│   ├── SettingsPage.tsx          # User settings
│   └── TransactionsPage.tsx      # Transaction management
├── services/
│   └── supabase.ts               # Supabase client & API functions
├── types/
│   ├── index.ts                  # Application type definitions
│   └── supabase.ts               # Database type definitions
├── App.tsx                       # Main app component
├── index.css                     # Global styles
└── main.tsx                      # App entry point
```

## Prerequisites

Before running this project, you need:

1. **Node.js** (version 18 or higher)
2. **npm** or **yarn**
3. **Supabase Account** (free tier is sufficient)

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd personal-finance-management-system
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Supabase

#### Create a Supabase Project

1. Go to [Supabase](https://supabase.com) and sign up/login
2. Click "New Project"
3. Enter a project name and password
4. Wait for the project to be created

#### Get Your API Credentials

1. In your Supabase dashboard, go to **Project Settings** > **API**
2. Copy the **Project URL** and **anon/public** key

#### Configure Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Update the `.env` file with your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

#### Set Up Database Tables

1. Go to the **SQL Editor** in your Supabase dashboard
2. Run the following SQL to create the required tables:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create transactions table
CREATE TABLE transactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create profiles table
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  currency TEXT DEFAULT 'USD',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for transactions
CREATE POLICY "Users can only view their own transactions"
  ON transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can only insert their own transactions"
  ON transactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can only update their own transactions"
  ON transactions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can only delete their own transactions"
  ON transactions FOR DELETE
  USING (auth.uid() = user_id);

-- Create policies for profiles
CREATE POLICY "Users can only view their own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can only insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can only update their own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Create function to handle user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at triggers
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 4. Run the Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### 5. Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Usage Guide

### Getting Started

1. **Register**: Create a new account using your email and password
2. **Login**: Sign in with your credentials
3. **Dashboard**: View your financial overview
4. **Add Transactions**: Click "Add Income" or "Add Expense" to record transactions
5. **View Reports**: Navigate to the Reports page for detailed analysis
6. **Settings**: Customize your profile and preferences

### Managing Transactions

- **Add**: Click the "+" button and fill in the details
- **Edit**: Hover over a transaction and click the edit icon
- **Delete**: Hover over a transaction and click the delete icon
- **Filter**: Use the search bar and filters to find specific transactions
- **Sort**: Change the sort order using the dropdown menus

### Understanding Charts

- **Expense Breakdown**: Pie chart showing how your expenses are distributed across categories
- **Income vs Expenses**: Bar chart comparing your income and expenses over time

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_SUPABASE_URL` | Your Supabase project URL | Yes |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anonymous/public API key | Yes |

## Security Considerations

1. **Never commit your `.env` file** to version control
2. **Use the anon key** in the frontend, never the service_role key
3. **Row Level Security (RLS)** is enabled to ensure users only access their own data
4. **Passwords are hashed** by Supabase Auth
5. **All API calls are authenticated** using JWT tokens

## Customization

### Adding New Categories

Edit the category arrays in `src/hooks/useCategories.ts`:

```typescript
export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  // Add your custom categories here
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  // Add your custom categories here
];
```

### Changing the Currency

The default currency is USD. To change it:

1. Update the currency selector in `src/pages/SettingsPage.tsx`
2. Update the formatCurrency function calls to use your preferred currency

## Troubleshooting

### Common Issues

1. **"Invalid API key" error**
   - Make sure your `.env` file has the correct Supabase credentials
   - Restart the development server after updating `.env`

2. **"Table does not exist" error**
   - Run the SQL setup script in your Supabase SQL Editor
   - Make sure the tables are created in the correct schema

3. **RLS policy violations**
   - Ensure RLS policies are properly configured
   - Check that the user is authenticated before making requests

4. **Real-time updates not working**
   - Verify that realtime is enabled for the transactions table
   - Check browser console for subscription errors

## Academic Notes

This project was built as a final-year academic project and demonstrates:

- **Modern React patterns**: Hooks, Context API, functional components
- **Type safety**: Full TypeScript implementation
- **Database design**: Relational schema with proper constraints
- **Security best practices**: RLS, authentication, input validation
- **UI/UX principles**: Responsive design, accessibility, user feedback
- **State management**: React Context for global state
- **API integration**: RESTful API calls with error handling

## License

This project is for educational purposes. Feel free to use it as a reference for your own projects.

## Acknowledgments

- [Supabase](https://supabase.com) for the backend infrastructure
- [shadcn/ui](https://ui.shadcn.com) for the UI components
- [Tailwind CSS](https://tailwindcss.com) for styling
- [Recharts](https://recharts.org) for data visualization

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the Supabase documentation
3. Open an issue in the repository

---

**Happy budgeting!** 💰
