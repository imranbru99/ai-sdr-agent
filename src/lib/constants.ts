export const LEAD_STATUSES = ["new", "researching", "contacted", "replied", "qualified", "disqualified"] as const;
export const LEAD_SOURCES = ["inbound", "outbound", "referral", "event", "linkedin", "partner"] as const;
export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-1000", "1000+"] as const;
export const MEETING_STATUSES = ["booked", "held", "no-show", "cancelled"] as const;
export const MEETING_CHANNELS = ["zoom", "google-meet", "phone", "in-person"] as const;
export const EMAIL_STATUSES = ["draft", "sent", "replied"] as const;
export const STEP_CHANNELS = ["email", "call", "linkedin"] as const;
export const ENROLLMENT_STATUSES = ["active", "paused", "completed", "stopped"] as const;
export const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Australia/Sydney",
] as const;

export const SYSTEM_ROLES = ["ADMIN", "STAFF", "USER"] as const;

export const PERMISSIONS: { key: string; description: string }[] = [
  { key: "leads.read", description: "View leads" },
  { key: "leads.write", description: "Create and update leads" },
  { key: "leads.delete", description: "Delete leads" },
  { key: "companies.read", description: "View companies" },
  { key: "companies.write", description: "Create and update companies" },
  { key: "companies.delete", description: "Delete companies" },
  { key: "sequences.read", description: "View sequences" },
  { key: "sequences.write", description: "Create and update sequences" },
  { key: "sequences.delete", description: "Delete sequences" },
  { key: "meetings.read", description: "View meetings" },
  { key: "meetings.write", description: "Book and update meetings" },
  { key: "meetings.delete", description: "Delete meetings" },
  { key: "notes.write", description: "Add research notes" },
  { key: "emails.write", description: "Draft and update outreach" },
  { key: "admin.access", description: "Open the admin console" },
  { key: "users.read", description: "View users" },
  { key: "users.write", description: "Create and update users" },
  { key: "users.delete", description: "Delete users" },
  { key: "roles.read", description: "View roles" },
  { key: "roles.write", description: "Edit roles and permissions" },
  { key: "settings.write", description: "Change workspace settings" },
  { key: "jobs.manage", description: "Run and retry jobs" },
  { key: "blog.write", description: "Publish blog posts" },
  { key: "media.write", description: "Manage media metadata" },
  { key: "audit.read", description: "Read the audit log" },
  { key: "notifications.write", description: "Create notifications" },
  { key: "export.leads", description: "Export leads to CSV" },
  { key: "testimonials.write", description: "Edit testimonials" },
  { key: "pricing.write", description: "Edit pricing plans" },
  { key: "messages.read", description: "Read contact messages" },
];

export const USER_PERMISSIONS = [
  "leads.read",
  "leads.write",
  "leads.delete",
  "companies.read",
  "companies.write",
  "companies.delete",
  "sequences.read",
  "sequences.write",
  "sequences.delete",
  "meetings.read",
  "meetings.write",
  "meetings.delete",
  "notes.write",
  "emails.write",
  "export.leads",
];

export const STAFF_EXCLUDED = new Set(["users.delete", "roles.write"]);

export const DESK_NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/leads", label: "Leads" },
  { href: "/companies", label: "Companies" },
  { href: "/sequences", label: "Sequences" },
  { href: "/meetings", label: "Meetings" },
  { href: "/notifications", label: "Notifications" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
];

export const ADMIN_NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/roles", label: "Roles" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/companies", label: "Companies" },
  { href: "/admin/sequences", label: "Sequences" },
  { href: "/admin/meetings", label: "Meetings" },
  { href: "/admin/emails", label: "Emails" },
  { href: "/admin/notes", label: "Notes" },
  { href: "/admin/jobs", label: "Jobs" },
  { href: "/admin/audit", label: "Audit log" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/blog", label: "Blog" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/testimonials", label: "Testimonials" },
  { href: "/admin/pricing", label: "Pricing" },
  { href: "/admin/messages", label: "Inbox" },
];

export const PUBLIC_NAV = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const LABELS: Record<string, string> = {
  new: "New",
  researching: "Researching",
  contacted: "Contacted",
  replied: "Replied",
  qualified: "Qualified",
  disqualified: "Disqualified",
  inbound: "Inbound",
  outbound: "Outbound",
  referral: "Referral",
  event: "Event",
  linkedin: "LinkedIn",
  partner: "Partner",
  booked: "Booked",
  held: "Held",
  "no-show": "No-show",
  cancelled: "Cancelled",
  zoom: "Zoom",
  "google-meet": "Google Meet",
  phone: "Phone",
  "in-person": "In person",
  draft: "Draft",
  sent: "Sent",
  email: "Email",
  call: "Call",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  stopped: "Stopped",
  pending: "Pending",
  running: "Running",
  failed: "Failed",
};

export function labelOf(value: string) {
  return LABELS[value] ?? value;
}

export const FLASH: Record<string, string> = {
  enrolled: "Lead enrolled in the sequence.",
  "already-enrolled": "That lead is already in this sequence.",
  "in-use": "That company still has leads. Move or delete those leads first.",
  missing: "That record is no longer on the desk.",
  sent: "Message received. It is stored in the contact inbox on this server.",
  status: "Lead status updated.",
  email: "Outreach status updated.",
  meeting: "Meeting saved.",
  deleted: "Record deleted.",
  queued: "Scoring job queued.",
  cleared: "Notifications marked read.",
  saved: "Saved.",
};
