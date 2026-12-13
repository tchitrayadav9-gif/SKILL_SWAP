function validateRoadmapPayload(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.steps)) {
    return false;
  }
  if (payload.steps.length < 4 || payload.steps.length > 8) {
    return false;
  }
  return payload.steps.every((step) =>
    step &&
    typeof step.skill === "string" &&
    step.skill.trim().length > 0 &&
    Array.isArray(step.beginnerConcepts) &&
    Array.isArray(step.intermediateConcepts) &&
    Array.isArray(step.activities)
  );
}

function buildSampleRoadmap({ goal, experienceLevel = "Beginner", preferredDuration = "3 months" }) {
  const lower = String(goal || "").toLowerCase();
  const isDataOrAi = lower.includes("ai") || lower.includes("machine learning") || lower.includes("data");

  const steps = isDataOrAi
    ? [
        {
          order: 1,
          skill: "Python",
          beginnerConcepts: ["Variables & loops", "Functions", "Lists & dictionaries"],
          intermediateConcepts: ["List comprehensions", "Modules", "File handling"],
          duration: "2 weeks",
          activities: ["Solve 20 beginner Python exercises", "Build a CLI calculator"],
          miniProject: "Student grade analyzer script",
          milestone: "Write clean Python scripts independently"
        },
        {
          order: 2,
          skill: "SQL",
          beginnerConcepts: ["SELECT & WHERE", "INSERT & UPDATE", "Sorting"],
          intermediateConcepts: ["INNER JOIN", "GROUP BY", "Indexes"],
          duration: "2 weeks",
          activities: ["Query a sample student database", "Practice JOIN queries"],
          miniProject: "College library query pack",
          milestone: "Model and query relational tables"
        },
        {
          order: 3,
          skill: "Data Analysis",
          beginnerConcepts: ["Data cleaning", "Summary statistics", "Basic charts"],
          intermediateConcepts: ["Handling missing values", "Correlation", "Grouping"],
          duration: "3 weeks",
          activities: ["Explore a CSV dataset", "Create 3 visual insights"],
          miniProject: "Campus placement trends report",
          milestone: "Turn raw CSV data into clear insights"
        },
        {
          order: 4,
          skill: "Machine Learning",
          beginnerConcepts: ["Train/test split", "Linear regression", "Classification"],
          intermediateConcepts: ["Cross-validation", "Feature scaling", "Model evaluation"],
          duration: "4 weeks",
          activities: ["Train a house-price predictor", "Compare two classifiers"],
          miniProject: "Student exam score predictor",
          milestone: "Train and evaluate an end-to-end ML model"
        }
      ]
    : [
        {
          order: 1,
          skill: "HTML and CSS",
          beginnerConcepts: ["Semantic tags", "Box model", "Colors & typography"],
          intermediateConcepts: ["Flexbox", "CSS Grid", "Responsive media queries"],
          duration: "2 weeks",
          activities: ["Clone a clean landing page", "Test mobile breakpoints"],
          miniProject: "Personal student portfolio page",
          milestone: "Build responsive layouts without frameworks"
        },
        {
          order: 2,
          skill: "JavaScript",
          beginnerConcepts: ["Variables & functions", "Arrays & objects", "DOM events"],
          intermediateConcepts: ["Promises & async/await", "Fetch API", "ES6 modules"],
          duration: "3 weeks",
          activities: ["Build an interactive quiz", "Fetch data from a public API"],
          miniProject: "Interactive study timer & task tracker",
          milestone: "Manipulate the DOM and call REST APIs"
        },
        {
          order: 3,
          skill: "React.js",
          beginnerConcepts: ["JSX & components", "Props", "useState hook"],
          intermediateConcepts: ["useEffect", "React Router", "Context API"],
          duration: "3 weeks",
          activities: ["Create reusable UI cards", "Build a multi-page SPA"],
          miniProject: "Notes organizer frontend",
          milestone: "Build modular single-page interfaces"
        },
        {
          order: 4,
          skill: "Node.js",
          beginnerConcepts: ["Modules", "Express routing", "JSON responses"],
          intermediateConcepts: ["Middleware", "JWT authentication", "Error handling"],
          duration: "2 weeks",
          activities: ["Create CRUD endpoints", "Test endpoints in Postman"],
          miniProject: "Student task REST API",
          milestone: "Design secure RESTful backends"
        },
        {
          order: 5,
          skill: "MongoDB",
          beginnerConcepts: ["Documents & collections", "CRUD queries", "Atlas setup"],
          intermediateConcepts: ["Mongoose schemas", "Indexes", "Aggregation"],
          duration: "2 weeks",
          activities: ["Connect Express with Mongoose", "Model related collections"],
          miniProject: "Full-stack SkillSwap clone",
          milestone: "Persist and query application data"
        }
      ];

  return {
    goal,
    experienceLevel,
    estimatedDuration: preferredDuration || "3 months",
    steps
  };
}

async function generateGeminiRoadmap({ goal, experienceLevel, availableTime, preferredDuration }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      source: "sample",
      reason: "GEMINI_API_KEY is not configured.",
      roadmap: buildSampleRoadmap({ goal, experienceLevel, preferredDuration })
    };
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent` +
    `?key=${encodeURIComponent(apiKey)}`;

  const prompt = [
    "You are an academic mentor designing a practical, beginner-friendly learning roadmap for a college student.",
    "Return valid JSON ONLY (no markdown fences) with this exact structure:",
    "{",
    '  "estimatedDuration": "e.g. 3 months",',
    '  "steps": [',
    "    {",
    '      "order": 1,',
    '      "skill": "Skill Name",',
    '      "beginnerConcepts": ["concept 1", "concept 2"],',
    '      "intermediateConcepts": ["concept 1", "concept 2"],',
    '      "duration": "2 weeks",',
    '      "activities": ["activity 1", "activity 2"],',
    '      "miniProject": "Short project idea",',
    '      "milestone": "Clear outcome"',
    "    }",
    "  ]",
    "}",
    "Include 5 to 7 ordered prerequisite steps.",
    `Goal: ${goal}`,
    `Current experience level: ${experienceLevel}`,
    `Available learning time: ${availableTime}`,
    `Preferred duration: ${preferredDuration}`
  ].join("\n");

  try {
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
      return {
        source: "sample",
        reason: `Gemini API returned status ${response.status}.`,
        roadmap: buildSampleRoadmap({ goal, experienceLevel, preferredDuration })
      };
    }

    const providerResult = await response.json();
    const rawText = providerResult.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!rawText) {
      return {
        source: "sample",
        reason: "Gemini API returned an empty response.",
        roadmap: buildSampleRoadmap({ goal, experienceLevel, preferredDuration })
      };
    }

    const parsed = JSON.parse(rawText);
    if (!validateRoadmapPayload(parsed)) {
      return {
        source: "sample",
        reason: "Gemini API response did not match the expected JSON schema.",
        roadmap: buildSampleRoadmap({ goal, experienceLevel, preferredDuration })
      };
    }

    return {
      source: "gemini",
      roadmap: {
        goal,
        experienceLevel,
        estimatedDuration: String(parsed.estimatedDuration || preferredDuration),
        steps: parsed.steps.slice(0, 8).map((step, index) => ({
          order: Number(step.order) || index + 1,
          skill: String(step.skill).trim().slice(0, 80),
          beginnerConcepts: step.beginnerConcepts.slice(0, 5).map(String),
          intermediateConcepts: step.intermediateConcepts.slice(0, 5).map(String),
          duration: String(step.duration || "2 weeks").slice(0, 40),
          activities: step.activities.slice(0, 4).map(String),
          miniProject: String(step.miniProject || "").slice(0, 140),
          milestone: String(step.milestone || "").slice(0, 140)
        }))
      }
    };
  } catch (error) {
    return {
      source: "sample",
      reason: error.message || "Gemini API unavailable.",
      roadmap: buildSampleRoadmap({ goal, experienceLevel, preferredDuration })
    };
  }
}

module.exports = {
  buildSampleRoadmap,
  generateGeminiRoadmap,
  validateRoadmapPayload
};
