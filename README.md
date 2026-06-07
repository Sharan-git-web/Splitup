# 💸 SplitFlow

SplitFlow is a modern, responsive, and beautifully designed bill-splitting application that helps you and your friends track shared expenses, settle up debts, and manage group trips without the hassle.

## ✨ Features

- **User Authentication:** Secure sign-up and login powered by Supabase Auth.
- **Friend Management:** Easily add friends using unique 6-character user codes (e.g., `SPL-9J4Y37`).
- **Group Tracking:** Create groups for trips, households, or events, and invite members directly from your friends list.
- **Expense Splitting:** Add expenses to groups or directly with individual friends. Automatically calculates exactly who owes whom.
- **Settle Up:** Keep track of payments and easily mark balances as settled.
- **Activity Feed:** A beautiful dashboard that shows your recent activity, active groups, and current balances across all your friends.
- **Unique Avatars:** Automatic generation of cute, deterministic animal emoji avatars (🦊🐰🐼) with vibrant gradient backgrounds for every user.

## 🛠️ Tech Stack

This project is built with a modern web development stack:

- **Framework:** [Next.js](https://nextjs.org/) (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS & Custom Glassmorphism UI
- **Database & Backend:** [Supabase](https://supabase.com/) (PostgreSQL with Row Level Security)
- **Icons:** FontAwesome

## 🚀 Getting Started

### Prerequisites

You will need Node.js installed and a Supabase project set up.

### Installation

1. Clone the repository and install the dependencies:
   ```bash
   npm install
   ```

2. Set up your environment variables by creating a `.env.local` file in the root directory. You'll need to add your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. Initialize the database by running the SQL scripts found in `supabase/migrations/` in your Supabase SQL Editor. This will set up the tables (`profiles`, `friendships`, `groups`, `expenses`, etc.) and the necessary Row Level Security (RLS) policies.

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser to see the result!

## 🔒 Security

This application utilizes Supabase's Row Level Security (RLS) to ensure that users can only see groups, expenses, and friends that they are directly involved with. Advanced `SECURITY DEFINER` database functions are used to securely evaluate complex relationships without hitting infinite recursion loops.
