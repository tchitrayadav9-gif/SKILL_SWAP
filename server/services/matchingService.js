/**
 * Rule-based skill matching service (no ML).
 *
 * Formula (Section 9):
 *   Match Score = 100 * Total Matched Skills / Total Relevant Desired Skills
 *
 * Where:
 *   - theyCanTeachMe = candidate.skillsKnown intersecting currentUser.skillsWanted
 *   - iCanTeachThem  = currentUser.skillsKnown intersecting candidate.skillsWanted
 *   - Total Matched Skills = theyCanTeachMe.length + iCanTeachThem.length
 *   - Total Relevant Desired Skills = currentUser.skillsWanted.length + candidate.skillsWanted.length
 *
 * Mutual matches (both directions > 0) are prioritized over one-sided matches.
 */
function calculateMatchScore(currentUser, candidate) {
  const myKnown = new Set(currentUser.skillsKnown || []);
  const myWanted = new Set(currentUser.skillsWanted || []);
  const theirKnown = new Set(candidate.skillsKnown || []);
  const theirWanted = new Set(candidate.skillsWanted || []);

  const theyCanTeachMe = [...theirKnown].filter((id) => myWanted.has(id));
  const iCanTeachThem = [...myKnown].filter((id) => theirWanted.has(id));

  const totalMatchedSkills = theyCanTeachMe.length + iCanTeachThem.length;
  const totalDesiredSkills = myWanted.size + theirWanted.size;

  // Guard against division by zero when neither student has desired skills.
  const matchPercentage = totalDesiredSkills === 0
    ? 0
    : Math.min(100, Math.round((100 * totalMatchedSkills) / totalDesiredSkills));

  const isMutual = theyCanTeachMe.length > 0 && iCanTeachThem.length > 0;

  return {
    theyCanTeachMe,
    iCanTeachThem,
    totalMatchedSkills,
    matchPercentage,
    isMutual
  };
}

module.exports = { calculateMatchScore };
