export function draftFirstTouch(lead: {
  name: string;
  title: string;
  companyName: string;
  industry: string;
  painPoint: string;
}) {
  const first = lead.name.trim().split(/\s+/)[0] || lead.name;
  const pain =
    lead.painPoint.trim() ||
    `keeping ${lead.industry.toLowerCase()} conversations from stalling between the first touch and a meeting`;
  const subject = `${lead.companyName}: a shorter path from first touch to a meeting`;
  const body = `Hi ${first},

I was looking at ${lead.companyName} and the ${lead.title} seat specifically. Teams in ${lead.industry} usually feel ${pain} long before a sequence is worth running.

We keep account research, the first note, and the meeting on one desk, and the draft is filled from the lead record rather than a blank page.

If it is useful, I can hold 20 minutes to walk through how a rep would work the open leads at ${lead.companyName}. Would a time next week be reasonable?

Thanks,
`;
  return { subject, body };
}
