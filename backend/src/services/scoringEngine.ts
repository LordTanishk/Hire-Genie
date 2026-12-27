export interface CompositeScore {
  total: number;
  github: number;
  leetcode: number;
  linkedin: number;
  resume: number;
  breakdown: {
    github: any;
    leetcode: any;
    linkedin: any;
    resume: any;
  };
}

export function calculateCompositeScore(
  github: any,
  leetcode: any,
  linkedin: any,
  resume: any
): CompositeScore {
  const githubPoints = github.score || 0;    // 0-40
  const leetcodePoints = leetcode.score || 0; // 0-30
  const linkedinPoints = linkedin.score || 0; // 0-15
  
  // Resume Score (0-15)
  let resumePoints = 0;
  if (resume.name && resume.email) resumePoints += 3;
  if (resume.totalYoeMonths > 0) resumePoints += 2;
  if (resume.techStack.languages.length > 2) resumePoints += 5;
  if (resume.claimedExperience.length > 0) resumePoints += 5;
  resumePoints = Math.min(resumePoints, 15);

  const total = githubPoints + leetcodePoints + linkedinPoints + resumePoints;

  return {
    total: Math.min(Math.round(total), 100),
    github: githubPoints,
    leetcode: leetcodePoints,
    linkedin: linkedinPoints,
    resume: resumePoints,
    breakdown: {
      github,
      leetcode,
      linkedin,
      resume: {
        points: resumePoints,
        techStack: resume.techStack,
        yoe: resume.totalYoeMonths,
      },
    },
  };
}
