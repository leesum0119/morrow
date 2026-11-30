export type CrewMember = {
  id: string;
  name: string;
  initials: string;
  color: string;
  learnedMinutes: number;
  completedToday: boolean;
};

export type RankedCrewMember = CrewMember & {
  rank: number;
  isMe: boolean;
};

/**
 * The crew is a preview feature: only the signed-in learner's row is real.
 * Friend rows stay demo data until friend accounts are linked.
 */
export const teamData = {
  name: "상하이 생존 중국어",
  code: "LB-7H2K9",
  weeklyGoal: 300,
  crewStreakDays: 9,
  myColor: "#7657E8",
  demoMembers: [
    { id: "mina", name: "민아", initials: "민", color: "#F08F7B", learnedMinutes: 62, completedToday: true },
    { id: "jisu", name: "지수", initials: "지", color: "#4DAF96", learnedMinutes: 48, completedToday: true },
    { id: "hyun", name: "현우", initials: "현", color: "#E4B84C", learnedMinutes: 31, completedToday: false },
  ] satisfies CrewMember[],
};

export function getDemoCrewMinutes(): number {
  return teamData.demoMembers.reduce((sum, member) => sum + member.learnedMinutes, 0);
}

export function buildCrewMembers(me: {
  name: string;
  minutes: number;
  completedToday: boolean;
}): RankedCrewMember[] {
  const displayName = me.name.trim() || "나";
  const meMember: CrewMember = {
    id: "me",
    name: displayName,
    initials: displayName.slice(0, 1),
    color: teamData.myColor,
    learnedMinutes: Math.max(0, Math.round(me.minutes)),
    completedToday: me.completedToday,
  };

  return [...teamData.demoMembers, meMember]
    .sort((a, b) => b.learnedMinutes - a.learnedMinutes)
    .map((member, index) => ({ ...member, rank: index + 1, isMe: member.id === "me" }));
}
