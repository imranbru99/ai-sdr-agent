import { prisma } from "./prisma";

export async function getFlags() {
  const rows = await prisma.setting.findMany();
  const map = new Map(rows.map((row) => [row.key, row.value]));
  return {
    aiScoringEnabled: (map.get("aiScoringEnabled") ?? "true") === "true",
    aiDraftsEnabled: (map.get("aiDraftsEnabled") ?? "true") === "true",
    supportEmail: map.get("supportEmail") ?? "hello@sdragent.test",
    workspaceName: map.get("workspaceName") ?? "AI SDR Agent",
  };
}

export async function upsertSetting(key: string, value: string) {
  await prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}
