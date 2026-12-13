const User = require("../models/User");
const { getSkillsWithCategories } = require("../config/sqlite");
const { generateGeminiRoadmap } = require("../services/geminiService");

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

// POST /api/ai/roadmap (and POST /api/roadmaps)
async function createRoadmap(req, res) {
  const body = req.body || {};
  const goal = typeof body.goal === "string" ? body.goal.trim() : "";
  const experienceLevel = typeof body.experienceLevel === "string" && body.experienceLevel.trim()
    ? body.experienceLevel.trim()
    : "Beginner";
  const availableTime = typeof body.availableTime === "string" && body.availableTime.trim()
    ? body.availableTime.trim().slice(0, 60)
    : "6 hours/week";
  const preferredDuration = typeof body.preferredDuration === "string" && body.preferredDuration.trim()
    ? body.preferredDuration.trim().slice(0, 60)
    : "3 months";

  if (goal.length < 5 || goal.length > 300) {
    throw invalidInput("Learning goal must be between 5 and 300 characters.");
  }
  if (!["Beginner", "Intermediate", "Advanced"].includes(experienceLevel)) {
    throw invalidInput("experienceLevel must be Beginner, Intermediate, or Advanced.");
  }

  const aiResult = await generateGeminiRoadmap({
    goal,
    experienceLevel,
    availableTime,
    preferredDuration
  });

  // Match recommended skills against our SQLite catalog & active SkillSwap students.
  const [catalogSkills, activeStudents] = await Promise.all([
    getSkillsWithCategories(),
    User.find({
      _id: { $ne: req.user.id },
      role: "student",
      isActive: true
    }).select("name department skillsKnown")
  ]);

  const enrichedSteps = aiResult.roadmap.steps.map((step) => {
    const stepLower = step.skill.toLowerCase();
    const matchedCatalogSkill = catalogSkills.find((s) => {
      const catLower = s.skill_name.toLowerCase();
      return stepLower.includes(catLower) || catLower.includes(stepLower);
    });

    const matchedMentors = matchedCatalogSkill
      ? activeStudents
        .filter((student) => (student.skillsKnown || []).includes(matchedCatalogSkill.skill_id))
        .slice(0, 4)
        .map((student) => ({
          id: student.id,
          name: student.name,
          department: student.department
        }))
      : [];

    return {
      ...step,
      catalogSkillId: matchedCatalogSkill?.skill_id || null,
      matchedMentors
    };
  });

  return res.status(200).json({
    success: true,
    message: aiResult.source === "sample"
      ? "Sample learning roadmap loaded (Gemini API unavailable)."
      : "AI learning roadmap generated.",
    data: {
      source: aiResult.source,
      roadmap: {
        ...aiResult.roadmap,
        steps: enrichedSteps
      }
    }
  });
}

module.exports = { createRoadmap };
