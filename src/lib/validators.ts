import { z } from "zod";
import {
  COMPANY_SIZES,
  EMAIL_STATUSES,
  ENROLLMENT_STATUSES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  MEETING_CHANNELS,
  MEETING_STATUSES,
  STEP_CHANNELS,
  TIMEZONES,
} from "./constants";

export function issue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

export const loginSchema = z.object({
  email: z.email("Enter the email on the account"),
  password: z.string().min(1, "Enter your password").max(72),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.email("Enter a valid email"),
  password: passwordSchema,
});

export const companySchema = z.object({
  name: z.string().trim().min(2, "Enter the company name").max(120),
  domain: z
    .string()
    .trim()
    .max(120)
    .refine((value) => value === "" || /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(value), "Enter a domain like harborline.com"),
  industry: z.string().trim().min(2, "Enter an industry").max(80),
  size: z.enum(COMPANY_SIZES, "Choose a company size"),
  country: z.string().trim().min(2, "Enter a country").max(80),
  notes: z.string().trim().max(2000, "Keep notes under 2000 characters"),
});

export const leadSchema = z.object({
  name: z.string().trim().min(2, "Enter the lead name").max(120),
  title: z.string().trim().min(2, "Enter a job title").max(120),
  email: z.email("Enter a valid work email"),
  phone: z.string().trim().max(40, "Phone is too long"),
  companyId: z.string().min(1, "Choose a company"),
  status: z.enum(LEAD_STATUSES, "Choose a lead status"),
  source: z.enum(LEAD_SOURCES, "Choose a source"),
  painPoint: z.string().trim().max(500, "Keep the pain point under 500 characters"),
});

export const noteSchema = z.object({
  leadId: z.string().min(1),
  body: z.string().trim().min(2, "Write a note before saving").max(4000),
});

export const meetingSchema = z.object({
  leadId: z.string().min(1, "Choose a lead"),
  channel: z.enum(MEETING_CHANNELS, "Choose a channel"),
  status: z.enum(MEETING_STATUSES, "Choose a meeting status"),
  notes: z.string().trim().max(2000),
});

export const sequenceSchema = z.object({
  name: z.string().trim().min(2, "Name the sequence").max(120),
  description: z.string().trim().max(2000),
});

export const stepSchema = z.object({
  channel: z.enum(STEP_CHANNELS, "Choose a step channel"),
  delayDays: z.number().int().min(0, "Delay cannot be negative").max(90, "Delay cannot exceed 90 days"),
  subject: z.string().max(160),
  body: z.string().trim().min(2, "Write the step copy").max(4000),
});

export const stepsSchema = z.array(stepSchema).min(1, "Add at least one step").max(8, "Keep a sequence to 8 steps");

export const emailSchema = z.object({
  leadId: z.string().min(1, "Choose a lead"),
  subject: z.string().trim().min(2, "Add a subject").max(180),
  body: z.string().trim().min(2, "Write the email").max(8000),
  status: z.enum(EMAIL_STATUSES, "Choose an email status"),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  title: z.string().trim().max(120),
  phone: z.string().trim().max(40),
  timezone: z.enum(TIMEZONES, "Choose a timezone"),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.email("Enter a valid email"),
  company: z.string().trim().max(120),
  plan: z.string().trim().max(80),
  message: z.string().trim().min(10, "Write at least a short note").max(4000),
});

export const blogSchema = z.object({
  title: z.string().trim().min(4, "Add a title").max(160),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase slug with hyphens"),
  excerpt: z.string().trim().min(20, "Add a short excerpt").max(300),
  content: z.string().trim().min(80, "Write the post before publishing"),
});

export const mediaSchema = z.object({
  filename: z.string().trim().min(1, "Add a file name").max(180),
  mimeType: z.string().trim().min(3, "Add a mime type").max(120),
  sizeBytes: z.number().int().positive("Size must be a positive number of bytes").max(50_000_000),
  alt: z.string().trim().max(180),
  url: z
    .string()
    .trim()
    .min(1, "Add a URL")
    .max(300)
    .refine((value) => value.startsWith("/") || value.startsWith("https://"), "Use a site path or an https URL"),
});

export const testimonialSchema = z.object({
  quote: z.string().trim().min(20, "Write the quote").max(600),
  author: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(120),
  company: z.string().trim().min(2).max(120),
});

export const pricingSchema = z.object({
  name: z.string().trim().min(2).max(40),
  priceMonthly: z.number().int().min(0, "Price cannot be negative").max(100000),
  description: z.string().trim().min(10).max(300),
  sortOrder: z.number().int().min(0).max(99),
});

export const notificationSchema = z.object({
  userId: z.string().min(1, "Choose a person"),
  title: z.string().trim().min(2).max(140),
  body: z.string().trim().min(2).max(1000),
});

export const roleSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(/^[A-Z][A-Z0-9_]{1,30}$/, "Use an uppercase name like PARTNER"),
  description: z.string().trim().min(4, "Describe the role").max(240),
});

export const enrollmentStatusSchema = z.enum(ENROLLMENT_STATUSES);

export const userWriteSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(80),
  email: z.email("Enter a valid email"),
  roleId: z.string().min(1, "Choose a role"),
  title: z.string().trim().max(120),
  phone: z.string().trim().max(40),
  timezone: z.enum(TIMEZONES, "Choose a timezone"),
});
