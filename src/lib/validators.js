import { z } from 'zod';

// Ghana phone: 0XXXXXXXXX or +233XXXXXXXXX (9 digits after the prefix).
export const ghanaPhone = z
  .string()
  .trim()
  .regex(/^(\+233|0)[235]\d{8}$/, 'Enter a valid Ghana phone number');

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(100),
  email: z.string().trim().email('Enter a valid email'),
  phone: ghanaPhone,
  deliveryMethod: z.enum(['delivery', 'pickup']),
  region: z.string().min(1, 'Select a region'),
  town: z.string().trim().min(1, 'Enter your town').max(100),
  address: z.string().trim().max(250).optional(),
  landmark: z.string().trim().max(150).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  message: z.string().trim().min(10).max(2000),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
});
