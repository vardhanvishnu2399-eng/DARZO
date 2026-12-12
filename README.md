# DARZO — Fullstack Fresh Dairy Shopping & Delivery App

Mobile-first dairy storefront, checkout, order tracking, and protected admin portal built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Supabase**, and configurable **Razorpay** & **Google Maps** server interfaces.

## What's Included
- **Example Fullstack Database (`data/darzo-db.json`):** Automatically created and persisted on first run when Supabase keys are not set, linking the Customer Storefront (`/`, `/products`, `/cart`, `/checkout`, `/orders`) and the Admin Panel (`/admin`) in real time.
- **Custom Dairy Photography (`public/images/products/*.jpg`):** Studio-styled images for A2 milk, buffalo milk, matka curd, masala chaas, malai paneer, bilona ghee, white makhan, mozzarella, kesar milk peda, and milk kalakand.
- **Protected Admin Operations (`/admin`):** Add/edit/archive products, update stock & prices, manage categories, filter/update customer order statuses, configure delivery fees & serviceable pincodes, manage coupons, and reset the local seed DB.
- **Supabase Production Schema (`supabase/migrations/`):**
  - `0001_initial_schema.sql` — PostgreSQL schema, Row Level Security (RLS), triggers, and storage bucket.
  - `0002_seed_example_data.sql` — Example categories, products, and variants seed data.

## Running Locally
```powershell
cd c:\Users\vardh\OneDrive\Desktop\folder\darzo
Copy-Item .env.example .env.local
npm.cmd run dev
```
Open [http://localhost:3000](http://localhost:3000). Use **Open Admin Panel →** in the top bar (or `/admin`) to manage products and orders.

## Deploying to Production (Vercel + Supabase)
1. **Set up Supabase:**
   - Create a project at [supabase.com](https://supabase.com).
   - In the **SQL Editor**, run `supabase/migrations/0001_initial_schema.sql`, then `supabase/migrations/0002_seed_example_data.sql`.
   - Sign up once in the app, then promote your admin account in Supabase SQL Editor:
     ```sql
     update public.profiles set role = 'admin' where email = 'your-admin@email.com';
     ```
2. **Push to GitHub & Import into Vercel:**
   - Connect your repo in [vercel.com](https://vercel.com), set the **Root Directory** to `darzo` (if inside a multi-folder repo), and keep Framework Preset = **Next.js**.
3. **Add Environment Variables in Vercel:**
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `PAYMENT_PROVIDER=razorpay`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`
   - `MAPS_PROVIDER=google`, `GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
   - `NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app`
4. **Configure Razorpay Webhook:**
   - Point Razorpay webhooks (`payment.captured`) to `https://your-domain.vercel.app/api/payments/razorpay/webhook`.
