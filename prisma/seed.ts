import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { PERMISSIONS, STAFF_EXCLUDED, USER_PERMISSIONS } from "../src/lib/constants";
import { computeLeadScore } from "../src/lib/scoring";

const prisma = new PrismaClient();

function atHour(dayOffset: number, hour: number) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function main() {
  await prisma.job.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.researchNote.deleteMany();
  await prisma.outreachEmail.deleteMany();
  await prisma.sequenceEnrollment.deleteMany();
  await prisma.meeting.deleteMany();
  await prisma.sequenceStep.deleteMany();
  await prisma.sequence.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.company.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();

  const permissions = await Promise.all(
    PERMISSIONS.map((permission) => prisma.permission.create({ data: permission })),
  );
  const byKey = new Map(permissions.map((permission) => [permission.key, permission.id]));

  const [adminRole, staffRole, userRole] = await Promise.all([
    prisma.role.create({
      data: {
        name: "ADMIN",
        description: "Full control of users, roles, flags, and the public site.",
      },
    }),
    prisma.role.create({
      data: {
        name: "STAFF",
        description: "Runs the desk and the console, without deleting users or editing roles.",
      },
    }),
    prisma.role.create({
      data: {
        name: "USER",
        description: "Works leads, companies, sequences, and meetings.",
      },
    }),
  ]);

  await prisma.rolePermission.createMany({
    data: [
      ...permissions.map((permission) => ({ roleId: adminRole.id, permissionId: permission.id })),
      ...permissions
        .filter((permission) => !STAFF_EXCLUDED.has(permission.key))
        .map((permission) => ({ roleId: staffRole.id, permissionId: permission.id })),
      ...USER_PERMISSIONS.map((key) => ({ roleId: userRole.id, permissionId: byKey.get(key)! })),
    ],
  });

  const [adminHash, staffHash, userHash] = await Promise.all([
    hash("Admin12345!", 10),
    hash("Staff12345!", 10),
    hash("User12345!", 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      name: "Avery Quinn",
      email: "admin@sdragent.test",
      passwordHash: adminHash,
      roleId: adminRole.id,
      title: "Revenue Operations Lead",
      phone: "+1 212 555 0148",
      timezone: "America/New_York",
    },
  });
  const staff = await prisma.user.create({
    data: {
      name: "Jordan Blake",
      email: "staff@sdragent.test",
      passwordHash: staffHash,
      roleId: staffRole.id,
      title: "Sales Manager",
      phone: "+1 312 555 0172",
      timezone: "America/Chicago",
    },
  });
  const rep = await prisma.user.create({
    data: {
      name: "Riley Morgan",
      email: "user@sdragent.test",
      passwordHash: userHash,
      roleId: userRole.id,
      title: "Account Executive",
      phone: "+1 415 555 0194",
      timezone: "America/Los_Angeles",
    },
  });

  const companyRows = [
    ["harbor", "Harborline Logistics", "harborline.com", "Logistics", "201-1000", "United States", "Regional freight network adding managed transportation."],
    ["north", "Northwind Analytics", "northwind.io", "Software", "51-200", "Canada", "Product analytics for mid-market SaaS teams."],
    ["copper", "Copperline Health", "copperline.health", "Healthcare", "1000+", "United Kingdom", "Clinic group standardizing patient access."],
    ["field", "Fieldnote Retail", "fieldnote.co", "Retail", "11-50", "United States", "Independent home stores with a shared buying desk."],
    ["aster", "Aster Manufacturing", "aster-mfg.com", "Manufacturing", "201-1000", "Germany", "Precision parts maker opening a US sales pod."],
    ["lumen", "Lumenpath Insurance", "lumenpath.com", "Insurance", "51-200", "United States", "Commercial lines carrier rebuilding broker follow-up."],
    ["bright", "Brightlane Education", "brightlane.edu", "Education", "11-50", "Australia", "Professional programs sold to employers."],
    ["vellum", "Vellum Payments", "vellumpay.com", "Fintech", "51-200", "Ireland", "B2B payments for marketplaces."],
  ] as const;

  const companies = new Map<string, { id: string; size: string }>();
  for (const [key, name, domain, industry, size, country, notes] of companyRows) {
    const company = await prisma.company.create({ data: { name, domain, industry, size, country, notes } });
    companies.set(key, company);
  }

  const leadRows = [
    ["Maya Chen", "VP Revenue Operations", "maya.chen@harborline.com", "harbor", "researching", "inbound", "Inbound demo requests sit with whoever is free, so the first email rarely mentions the lane they asked about.", rep.id],
    ["Noah Patel", "Account Executive", "noah.patel@harborline.com", "harbor", "contacted", "outbound", "Reps rewrite the same lane intro because CRM notes never reach the first email.", rep.id],
    ["Owen Briggs", "Director of Sales", "owen.briggs@northwind.io", "north", "qualified", "inbound", "Trial users ask for a walkthrough and wait two days before anyone claims them.", staff.id],
    ["Chris Lang", "SDR Manager", "chris.lang@northwind.io", "north", "contacted", "referral", "New hires cannot see which accounts already had a human conversation.", staff.id],
    ["Jonas Weber", "CEO", "jonas.weber@aster-mfg.com", "aster", "new", "referral", "The US pod is opening without a shared place to keep account research.", admin.id],
    ["Grace Kim", "Chief Revenue Officer", "grace.kim@vellumpay.com", "vellum", "qualified", "inbound", "Marketplace leads arrive with a use case that the first template ignores.", rep.id],
    ["Priya Shah", "Head of Growth", "priya.shah@vellumpay.com", "vellum", "replied", "event", "Event scans never get a follow-up tied to the booth conversation.", rep.id],
    ["Hannah Cole", "VP Partnerships", "hannah.cole@lumenpath.com", "lumen", "researching", "referral", "Broker intros stall because the pain point lives in a side thread.", staff.id],
    ["David Okonkwo", "Director of Demand Generation", "david.okonkwo@copperline.health", "copper", "contacted", "partner", "Clinic managers ask for proof the first note was written for their region.", admin.id],
    ["Elena Vasquez", "Sales Manager", "elena.vasquez@fieldnote.co", "field", "new", "outbound", "Store leads are worked from a spreadsheet that loses the last conversation.", rep.id],
    ["Amelia Frost", "Founder", "amelia.frost@fieldnote.co", "field", "replied", "event", "She asked for a short meeting after a retail show and has not been booked.", rep.id],
    ["Sofia Rossi", "Marketing Manager", "sofia.rossi@brightlane.edu", "bright", "disqualified", "linkedin", "The program is paused for a term and they asked not to be contacted.", staff.id],
  ] as const;

  const leads = new Map<string, { id: string; name: string }>();
  for (const [name, title, email, companyKey, status, source, painPoint, ownerId] of leadRows) {
    const company = companies.get(companyKey)!;
    const score = computeLeadScore({ title, companySize: company.size, source }).score;
    const lead = await prisma.lead.create({
      data: { name, title, email, companyId: company.id, status, source, painPoint, ownerId, score, phone: "" },
    });
    leads.set(email, lead);
    console.log(`${name}: ${score}`);
  }

  const firstMeeting = await prisma.sequence.create({
    data: {
      name: "First meeting outbound",
      description: "Three touches for a cold account that should earn a 20-minute meeting.",
      active: true,
      ownerId: rep.id,
      steps: {
        create: [
          { order: 1, channel: "email", delayDays: 0, subject: "A shorter path to a first meeting", body: "Open with the pain point on the lead, name the company, and offer one specific time window." },
          { order: 2, channel: "linkedin", delayDays: 3, subject: "", body: "Reference the email and ask which teammate owns the first meeting." },
          { order: 3, channel: "call", delayDays: 7, subject: "", body: "Call the owner. If you reach voicemail, repeat the pain point in one sentence and name a day." },
        ],
      },
    },
  });
  const inbound = await prisma.sequence.create({
    data: {
      name: "Inbound same day",
      description: "Two notes for a person who already asked to talk.",
      active: true,
      ownerId: staff.id,
      steps: {
        create: [
          { order: 1, channel: "email", delayDays: 0, subject: "Your request, with a time held", body: "Quote the request, confirm the company context, and offer two times this week." },
          { order: 2, channel: "email", delayDays: 2, subject: "Still holding a time", body: "Restate the pain point and ask which of the two times still works." },
        ],
      },
    },
  });
  const booth = await prisma.sequence.create({
    data: {
      name: "Booth follow-up",
      description: "After a show, tie the note to the conversation on the floor.",
      active: true,
      ownerId: rep.id,
      steps: {
        create: [
          { order: 1, channel: "email", delayDays: 1, subject: "From the booth conversation", body: "Name the show, the topic you discussed, and the meeting you want to book." },
          { order: 2, channel: "call", delayDays: 4, subject: "", body: "Call to confirm the meeting. If they passed it to a colleague, ask for the introduction." },
        ],
      },
    },
  });

  await prisma.sequenceEnrollment.createMany({
    data: [
      { sequenceId: firstMeeting.id, leadId: leads.get("elena.vasquez@fieldnote.co")!.id, status: "active", currentStep: 0 },
      { sequenceId: inbound.id, leadId: leads.get("maya.chen@harborline.com")!.id, status: "active", currentStep: 1 },
      { sequenceId: booth.id, leadId: leads.get("amelia.frost@fieldnote.co")!.id, status: "paused", currentStep: 1 },
    ],
  });

  await prisma.outreachEmail.createMany({
    data: [
      {
        leadId: leads.get("maya.chen@harborline.com")!.id,
        status: "draft",
        subject: "Harborline Logistics: a shorter path from first touch to a meeting",
        body: "Hi Maya,\n\nI was looking at Harborline Logistics and the VP Revenue Operations seat. The draft below is ready for your edit before anyone marks it sent.\n\nThanks,\nRiley Morgan",
      },
      {
        leadId: leads.get("owen.briggs@northwind.io")!.id,
        status: "sent",
        subject: "Northwind trial walkthrough",
        body: "Hi Owen,\n\nHolding 20 minutes to show how a rep would claim a trial the same day it arrives.\n\nThanks,\nJordan Blake",
      },
      {
        leadId: leads.get("priya.shah@vellumpay.com")!.id,
        status: "replied",
        subject: "From the payments summit booth",
        body: "Hi Priya,\n\nFollowing the booth note about marketplace leads. You asked for a Thursday.\n\nThanks,\nRiley Morgan",
      },
    ],
  });

  const meetingSeeds = [
    ["grace.kim@vellumpay.com", 0, 11, "booked", "zoom", "First working session on marketplace leads.", rep.id],
    ["maya.chen@harborline.com", 1, 15, "booked", "google-meet", "Walk through lane-specific first touches.", rep.id],
    ["owen.briggs@northwind.io", -1, 9, "booked", "phone", "Confirm the trial claim path.", staff.id],
    ["jonas.weber@aster-mfg.com", -7, 10, "held", "zoom", "Introduced the US pod plan.", admin.id],
    ["david.okonkwo@copperline.health", -14, 13, "held", "in-person", "Reviewed regional proof points.", admin.id],
    ["hannah.cole@lumenpath.com", -21, 16, "no-show", "zoom", "Broker intro did not join.", staff.id],
    ["chris.lang@northwind.io", -28, 11, "held", "phone", "Talked through new-hire notes.", staff.id],
    ["noah.patel@harborline.com", -35, 14, "cancelled", "zoom", "Moved internally and cancelled.", rep.id],
    ["amelia.frost@fieldnote.co", -10, 12, "held", "google-meet", "Retail show follow-up.", rep.id],
    ["elena.vasquez@fieldnote.co", -42, 15, "held", "phone", "Spreadsheet cleanup conversation.", rep.id],
  ] as const;

  for (const [email, day, hour, status, channel, notes, bookedById] of meetingSeeds) {
    const start = atHour(day, hour);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    await prisma.meeting.create({
      data: { leadId: leads.get(email)!.id, start, end, status, channel, notes, bookedById },
    });
  }

  await prisma.researchNote.createMany({
    data: [
      {
        leadId: leads.get("maya.chen@harborline.com")!.id,
        authorId: rep.id,
        body: "Maya cares about the first email naming the freight lane from the inbound form, not a generic ops pitch.",
      },
      {
        leadId: leads.get("grace.kim@vellumpay.com")!.id,
        authorId: rep.id,
        body: "Grace wants the draft to mention marketplace seller onboarding, which is the pain point on the record.",
      },
      {
        leadId: leads.get("sofia.rossi@brightlane.edu")!.id,
        authorId: staff.id,
        body: "Sofia asked not to be contacted while the employer program is paused for the term. Keep the lead disqualified.",
      },
      {
        leadId: leads.get("jonas.weber@aster-mfg.com")!.id,
        authorId: admin.id,
        body: "The US sales pod starts next quarter. Jonas will forward the note to the new director once hired.",
      },
    ],
  });

  await prisma.notification.createMany({
    data: [admin, staff, rep].map((person) => ({
      userId: person.id,
      title: "Your desk is ready",
      body: "Research a lead, draft the first email from the record, and book a meeting. High scores notify you after the job queue runs.",
      read: person.id !== rep.id,
    })),
  });

  await prisma.setting.createMany({
    data: [
      { key: "aiScoringEnabled", value: "true" },
      { key: "aiDraftsEnabled", value: "true" },
      { key: "supportEmail", value: "hello@sdragent.test" },
      { key: "workspaceName", value: "AI SDR Agent" },
    ],
  });

  await prisma.blogPost.createMany({
    data: [
      {
        slug: "research-an-account-before-the-first-email",
        title: "Research an account before the first email",
        excerpt: "Twenty minutes of account research is enough when the pain point, title, and company live on the same lead.",
        published: true,
        authorId: admin.id,
        publishedAt: atHour(-12, 9),
        content: `A rep does not need a novel before the first email. They need the company, the title, and the reason this person would take a meeting.

## Start with the account, not the template

Open the company record before the person. Size, industry, and country change the score and the sentence you are allowed to write. A 12-person retailer and a national carrier do not share an opening line, even when the product is the same.

## Write the pain point in the lead’s words

If the inbound form, the booth note, or the referral said something specific, put that sentence on the lead. The first-touch draft reads it back. A blank pain point forces the template to guess, and the guess is how emails start sounding alike.

## Leave a note the next rep can trust

- What they asked for
- Who else was on the thread
- Whether they asked not to be contacted

That note is the research. The sequence can wait until the note exists.

## Then score, then send

The score is a sorting tool: title seniority, company size, and source. It does not replace the note. Use it to decide who gets the hour you have, then draft from the record instead of a blank page.`,
      },
      {
        slug: "what-a-useful-first-touch-actually-contains",
        title: "What a useful first touch actually contains",
        excerpt: "The emails that earn a reply name the company, the seat, and the pain already on the lead. Everything else can wait.",
        published: true,
        authorId: staff.id,
        publishedAt: atHour(-4, 9),
        content: `Most first touches fail for a boring reason. They could have been sent to any company in the industry. A useful one could only have been sent to this lead.

## Three sentences are enough

Name the company. Name the title you are writing to. Repeat the pain point that is already on the record. If you cannot do those three things, you are not ready to enroll them in a sequence.

## Offer one meeting, not a tour

Ask for twenty minutes and say what will be on the table. For a freight team, that might be how a lane from the inbound form shows up in the first email. For a payments team, it might be how a marketplace use case survives the first draft.

## Do not pretend the draft was sent

A draft is a draft until a person marks it sent. That status change is also when a new lead should move to contacted. A reply is a different status, and it should not overwrite a lead you have already qualified.

## Keep the sequence short

- Day zero email, using the draft
- A later social touch that points at the same pain
- One call

If those three do not earn a meeting, another five templates will not either.`,
      },
    ],
  });

  await prisma.testimonial.createMany({
    data: [
      {
        quote: "The rep opens the lead, sees the pain point, and the first draft already mentions the account. We stopped keeping research in a side doc.",
        author: "Naomi Ellis",
        title: "VP Sales",
        company: "Redcedar Freight",
        featured: true,
      },
      {
        quote: "Managers can see the week’s meetings without sitting in the sequence tool. The score just tells the pod who to open first.",
        author: "Marcus Adeyemi",
        title: "Sales Manager",
        company: "Paperkite Software",
        featured: true,
      },
      {
        quote: "We wanted the draft on our own machine. The queue is there when we are ready for a model, and the desk already works without one.",
        author: "Helen Cho",
        title: "Founder",
        company: "Smallroom Clinic Group",
        featured: true,
      },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Scout",
        priceMonthly: 49,
        description: "For a rep who wants one desk for research, drafts, and meetings.",
        sortOrder: 1,
        highlighted: false,
        features: JSON.stringify([
          "One seat",
          "Companies, leads, and notes",
          "Local lead score",
          "First-touch drafts",
          "CSV export",
        ]),
      },
      {
        name: "Desk",
        priceMonthly: 129,
        description: "For a pod that shares a pipeline, sequences, and a manager view.",
        sortOrder: 2,
        highlighted: true,
        features: JSON.stringify([
          "Shared pipeline",
          "Sequences and enrollment",
          "Meeting desk",
          "Staff and rep roles",
          "Job monitor and notifications",
        ]),
      },
      {
        name: "Floor",
        priceMonthly: 349,
        description: "For a team that needs audit history, flags, and a public site beside the desk.",
        sortOrder: 3,
        highlighted: false,
        features: JSON.stringify([
          "Everything in Desk",
          "Audit log",
          "Feature flags for scoring and drafts",
          "Blog, pricing, and contact inbox",
          "Guided onboarding for the first pod",
        ]),
      },
    ],
  });

  const pipelineSvg = readFileSync(resolve("public/media/pipeline-desk.svg"));
  const meetingSvg = readFileSync(resolve("public/media/meeting-book.svg"));
  await prisma.mediaAsset.createMany({
    data: [
      {
        filename: "pipeline-desk.svg",
        mimeType: "image/svg+xml",
        sizeBytes: pipelineSvg.byteLength,
        alt: "Four stages labeled research, write, book, and held",
        url: "/media/pipeline-desk.svg",
      },
      {
        filename: "meeting-book.svg",
        mimeType: "image/svg+xml",
        sizeBytes: meetingSvg.byteLength,
        alt: "A dark card that says meeting booked",
        url: "/media/meeting-book.svg",
      },
    ],
  });

  await prisma.contactMessage.createMany({
    data: [
      {
        name: "Luis Ortega",
        email: "luis.ortega@redcedar.example",
        company: "Redcedar Freight",
        plan: "Desk",
        message: "We have eight SDRs and one manager. I want the shared pipeline and the local score before we talk about a model.",
      },
      {
        name: "Priya Nair",
        email: "priya.nair@smallroom.example",
        company: "Smallroom Clinic Group",
        plan: "Floor",
        message: "Please send the rollout notes for a self-hosted desk. We need the audit log and the option to hide drafts.",
      },
    ],
  });

  const grace = leads.get("grace.kim@vellumpay.com")!;
  const maya = leads.get("maya.chen@harborline.com")!;
  const jonas = leads.get("jonas.weber@aster-mfg.com")!;
  await prisma.job.createMany({
    data: [
      {
        type: "LEAD_SCORE",
        payload: JSON.stringify({ leadId: grace.id }),
        status: "pending",
        attempts: 0,
        createdById: rep.id,
      },
      {
        type: "LEAD_SCORE",
        payload: JSON.stringify({ leadId: maya.id }),
        status: "failed",
        attempts: 1,
        lastError: "Worker was interrupted before the score was saved.",
        startedAt: atHour(-1, 8),
        finishedAt: atHour(-1, 8),
        createdById: admin.id,
      },
      {
        type: "LEAD_SCORE",
        payload: JSON.stringify({ leadId: jonas.id }),
        status: "completed",
        attempts: 1,
        startedAt: atHour(-2, 8),
        finishedAt: atHour(-2, 8),
        createdById: admin.id,
      },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      { userId: admin.id, action: "workspace.seed", entity: "Setting", entityId: "flags", meta: "{\"aiScoringEnabled\":true}" },
      { userId: rep.id, action: "lead.create", entity: "Lead", entityId: grace.id, meta: "{\"source\":\"inbound\"}" },
      { userId: staff.id, action: "meeting.create", entity: "Meeting", entityId: "seed", meta: "{\"status\":\"booked\"}" },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
