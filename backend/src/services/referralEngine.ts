// ── Types ─────────────────────────────────────────────────────────────────────

export interface ReferralPack {
  company: string;
  role: string;
  linkedinSearchUrl: string;
  coldEmail: string;
  linkedInMessage: string;
}

// ── Main Referral Engine ──────────────────────────────────────────────────────

export async function generateReferrals(
  resumeData: any,
  scores: any,
  companies?: any[]
): Promise<ReferralPack[]> {
  const name = resumeData.name || "Candidate";
  const email = resumeData.email || "";
  const topSkills = [
    ...(resumeData.techStack?.languages || []),
    ...(resumeData.techStack?.frontend || []),
    ...(resumeData.techStack?.backend || []),
  ].slice(0, 5).join(", ");

  const compositeScore = scores.total || 0;
  const yoeMonths = resumeData.totalYoeMonths || 0;
  const yoeStr = yoeMonths >= 12 ? `${Math.floor(yoeMonths / 12)} year${Math.floor(yoeMonths / 12) > 1 ? "s" : ""}` : `${yoeMonths} months`;

  // Use matched companies, or fallback to top 3 generic ones
  const targetCompanies: Array<{ name: string; role: string }> = companies?.slice(0, 3) || [
    { name: "Razorpay", role: "Software Engineer" },
    { name: "Swiggy", role: "Software Engineer" },
    { name: "Zomato", role: "Software Engineer" },
  ];

  return targetCompanies.map(({ name: company, role }) => {
    const linkedinSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(company + " recruiter software engineer")}&network=["F","S"]`;

    const coldEmail = `Subject: SWE Referral Request — ${name} | Score ${compositeScore}/100

Hi,

I'm ${name}, a software engineer with ${yoeStr} of experience specialising in ${topSkills}.

My HireGenie profile score is ${compositeScore}/100, reflecting verified GitHub contributions and ${resumeData.leetcodeHandle ? "active LeetCode practice" : "strong resume credentials"}.

I'm particularly interested in the ${role} role at ${company} because [add your reason — e.g., "I've used your product daily and have ideas on improving X"].

I'd be grateful if you could refer me or share this with the hiring team. I'm happy to share my full profile, GitHub, or complete any assessment.

Attached: Resume
HireGenie Profile Score: ${compositeScore}/100

Thank you for your time.

Best regards,
${name}
${email}`.trim();

    const linkedInMessage = `Hi! I'm ${name}, an engineer with ${yoeStr} exp in ${topSkills}. HireGenie score: ${compositeScore}/100. Interested in ${role} at ${company} — would you be open to a referral or quick chat? Happy to share my GitHub/portfolio. Thank you!`;

    return {
      company,
      role,
      linkedinSearchUrl,
      coldEmail,
      linkedInMessage: linkedInMessage.slice(0, 300), // <300 chars
    };
  });
}
