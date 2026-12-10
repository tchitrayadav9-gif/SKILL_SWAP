function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

async function createRoadmap(req, res) {
  const goal = typeof req.body?.goal === "string" ? req.body.goal.trim() : "";
  if (goal.length < 5 || goal.length > 300) {
    throw invalidInput("Goal must be between 5 and 300 characters.");
  }
  if (!process.env.GEMINI_API_KEY) {
    const error = new Error("AI roadmaps are not configured. Add GEMINI_API_KEY to server/.env.");
    error.statusCode = 503;
    throw error;
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent` +
    `?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
  const prompt = [
    "Create a beginner-friendly skill learning roadmap for this student goal.",
    "Return JSON only with this shape: {\"skills\":[{\"name\":\"skill name\",\"reason\":\"short explanation\"}]}.",
    "Put skills in prerequisite order, include 4 to 8 skills, and keep each reason under 25 words.",
    `Student goal: ${goal}`
  ].join("\n");

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    }),
    signal: AbortSignal.timeout(20000)
  });

  if (!response.ok) {
    const error = new Error("The AI provider could not create a roadmap right now.");
    error.statusCode = 502;
    throw error;
  }
  const providerResult = await response.json();
  const content = providerResult.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();
  if (!content) {
    const error = new Error("The AI provider returned an empty roadmap.");
    error.statusCode = 502;
    throw error;
  }

  let roadmap;
  try {
    roadmap = JSON.parse(content);
  } catch (error) {
    const invalidResponse = new Error("The AI provider returned an invalid roadmap format.");
    invalidResponse.statusCode = 502;
    throw invalidResponse;
  }

  if (!Array.isArray(roadmap.skills) ||
      roadmap.skills.length < 4 ||
      roadmap.skills.length > 8 ||
      roadmap.skills.some((skill) =>
        !skill || typeof skill.name !== "string" || typeof skill.reason !== "string"
      )) {
    const error = new Error("The AI provider returned an incomplete roadmap.");
    error.statusCode = 502;
    throw error;
  }

  return res.status(200).json({
    success: true,
    message: "Learning roadmap created.",
    data: {
      goal,
      skills: roadmap.skills.slice(0, 8).map((skill) => ({
        name: skill.name.slice(0, 80),
        reason: skill.reason.slice(0, 200)
      }))
    }
  });
}

module.exports = { createRoadmap };
