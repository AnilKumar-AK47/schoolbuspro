-- Migration: Convert route_fee to annual_fee and monthly_fee to annual_fee

-- 1. Rename route_fee to annual_fee in students and payments
ALTER TABLE public.students RENAME COLUMN route_fee TO annual_fee;
ALTER TABLE public.payments RENAME COLUMN route_fee TO annual_fee;

-- 2. Update values from monthly to annual (multiply by 12)
UPDATE public.students SET annual_fee = annual_fee * 12;
UPDATE public.payments SET annual_fee = annual_fee * 12;

-- 3. Rename monthly_fee to annual_fee in routes
ALTER TABLE public.routes RENAME COLUMN monthly_fee TO annual_fee;

-- 4. Update values from monthly to annual (multiply by 12)
UPDATE public.routes SET annual_fee = annual_fee * 12; 