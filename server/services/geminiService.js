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
  const cleanGoal = String(goal || "").trim() || "Software Development";
  const lower = cleanGoal.toLowerCase();

  const isDevOpsOrCloud =
    lower.includes("devops") ||
    lower.includes("cloud") ||
    lower.includes("aws") ||
    lower.includes("azure") ||
    lower.includes("gcp") ||
    lower.includes("docker") ||
    lower.includes("kubernetes") ||
    lower.includes("ci/cd") ||
    lower.includes("sre") ||
    lower.includes("linux");

  const isCyberSecurity =
    lower.includes("cyber") ||
    lower.includes("security") ||
    lower.includes("ethical hacking") ||
    lower.includes("pentest") ||
    lower.includes("network");

  const isMobile =
    lower.includes("mobile") ||
    lower.includes("android") ||
    lower.includes("ios") ||
    lower.includes("flutter") ||
    lower.includes("react native") ||
    lower.includes("kotlin") ||
    lower.includes("swift");

  const isDataOrAi =
    lower.includes("ai") ||
    lower.includes("machine learning") ||
    lower.includes("data") ||
    lower.includes("ml") ||
    lower.includes("deep learning") ||
    lower.includes("nlp") ||
    lower.includes("aiml");

  const isSystemsOrDsa =
    lower.includes("dsa") ||
    lower.includes("algorithm") ||
    lower.includes("competitive") ||
    lower.includes("c++") ||
    lower.includes("cpp") ||
    lower.includes("java") ||
    lower.includes("backend engineer") ||
    lower.includes("placement");

  const isDesign =
    lower.includes("design") ||
    lower.includes("ui") ||
    lower.includes("ux") ||
    lower.includes("graphic") ||
    lower.includes("video") ||
    lower.includes("canva") ||
    lower.includes("figma");

  const isWeb =
    lower.includes("web") ||
    lower.includes("frontend") ||
    lower.includes("full-stack") ||
    lower.includes("fullstack") ||
    lower.includes("mern") ||
    lower.includes("react") ||
    lower.includes("node") ||
    lower.includes("html");

  let steps;

  if (isDevOpsOrCloud) {
    steps = [
      {
        order: 1,
        skill: "Linux & Networking Fundamentals",
        beginnerConcepts: ["Shell navigation & permissions", "SSH & process management", "TCP/IP, DNS & HTTP"],
        intermediateConcepts: ["Bash scripting", "Systemd services", "Firewall & port troubleshooting"],
        duration: "2 weeks",
        activities: ["Practice 25 Linux CLI commands daily", "Write a backup shell script"],
        miniProject: "Automated system health & disk monitor script",
        milestone: "Comfortably manage Linux servers from the terminal"
      },
      {
        order: 2,
        skill: "Git & Python",
        beginnerConcepts: ["Git branching & pull requests", "Python syntax & scripting", "Working with JSON/YAML"],
        intermediateConcepts: ["Merge conflict resolution", "REST API automation in Python", "Environment variables"],
        duration: "2 weeks",
        activities: ["Push a multi-branch repo to GitHub", "Automate log file parsing in Python"],
        miniProject: "CLI deployment log analyzer in Python",
        milestone: "Automate repetitive tasks and collaborate via Git"
      },
      {
        order: 3,
        skill: "Docker & Containers",
        beginnerConcepts: ["Images vs containers", "Writing Dockerfiles", "Port mapping & volumes"],
        intermediateConcepts: ["Multi-stage builds", "Docker Compose", "Container networking"],
        duration: "3 weeks",
        activities: ["Containerize a Node.js + MongoDB app", "Optimize image size under 150 MB"],
        miniProject: "Dockerized multi-service student app stack",
        milestone: "Package any application consistently with Docker"
      },
      {
        order: 4,
        skill: "CI/CD Pipelines (GitHub Actions)",
        beginnerConcepts: ["Workflow triggers", "Automated testing steps", "Build artifacts"],
        intermediateConcepts: ["Secrets management", "Automated Docker builds", "Zero-downtime deploys"],
        duration: "2 weeks",
        activities: ["Set up lint + test checks on every push", "Auto-deploy to cloud hosting"],
        miniProject: "End-to-end CI/CD pipeline for a web service",
        milestone: "Ship code changes automatically with passing checks"
      },
      {
        order: 5,
        skill: "Cloud Computing & Kubernetes",
        beginnerConcepts: ["Cloud VMs, storage & IAM", "Kubernetes pods & deployments", "Services & ingress"],
        intermediateConcepts: ["ConfigMaps & Secrets", "Autoscaling", "Basic monitoring & logs"],
        duration: "3 weeks",
        activities: ["Deploy a containerized app to cloud", "Inspect live pod logs and metrics"],
        miniProject: "Scalable cloud deployment with health monitoring",
        milestone: "Deploy, scale, and observe production workloads"
      }
    ];
  } else if (isCyberSecurity) {
    steps = [
      {
        order: 1,
        skill: "Computer Networks & Linux",
        beginnerConcepts: ["OSI model & TCP/IP", "DNS, HTTP/HTTPS & ports", "Linux terminal & permissions"],
        intermediateConcepts: ["Packet capture with Wireshark", "Firewall rules", "SSH hardening"],
        duration: "3 weeks",
        activities: ["Inspect local HTTP vs HTTPS traffic", "Configure basic firewall rules"],
        miniProject: "Home lab network port scanner & audit checklist",
        milestone: "Understand how network traffic and servers communicate"
      },
      {
        order: 2,
        skill: "Python",
        beginnerConcepts: ["Strings, files & sockets", "HTTP requests", "Regular expressions"],
        intermediateConcepts: ["Automating security checks", "Log parsing", "Hashing with hashlib"],
        duration: "2 weeks",
        activities: ["Write a password strength checker", "Parse failed login logs"],
        miniProject: "Automated log anomaly detector in Python",
        milestone: "Write custom scripts for security automation"
      },
      {
        order: 3,
        skill: "Web Application Security (OWASP Top 10)",
        beginnerConcepts: ["XSS & CSRF", "SQL injection basics", "Broken authentication"],
        intermediateConcepts: ["JWT security pitfalls", "CORS misconfigurations", "Input sanitization"],
        duration: "3 weeks",
        activities: ["Practice safe coding labs", "Audit an Express/SQLite API for input validation"],
        miniProject: "Security hardening report for a student web app",
        milestone: "Identify and patch common web vulnerabilities"
      },
      {
        order: 4,
        skill: "Cryptography & Ethical Hacking Labs",
        beginnerConcepts: ["Symmetric vs asymmetric encryption", "Password hashing (bcrypt)", "TLS certificates"],
        intermediateConcepts: ["CTF challenges", "Vulnerability scanning", "Incident response basics"],
        duration: "3 weeks",
        activities: ["Solve 10 beginner CTF rooms", "Document remediation steps"],
        miniProject: "Campus cybersecurity awareness & audit toolkit",
        milestone: "Assess system security ethically and write clear reports"
      }
    ];
  } else if (isMobile) {
    steps = [
      {
        order: 1,
        skill: "JavaScript",
        beginnerConcepts: ["Variables, functions & arrays", "ES6 modules", "Async/await & APIs"],
        intermediateConcepts: ["State immutability", "Promises & error handling", "Local storage"],
        duration: "2 weeks",
        activities: ["Build a JSON API fetcher", "Practice functional array methods"],
        miniProject: "Study schedule JSON organizer",
        milestone: "Master core programming logic for mobile apps"
      },
      {
        order: 2,
        skill: "React Native / Flutter UI Basics",
        beginnerConcepts: ["Mobile layout & Flexbox", "Reusable screen components", "User input forms"],
        intermediateConcepts: ["Stack & tab navigation", "Responsive device sizing", "Lists & pull-to-refresh"],
        duration: "3 weeks",
        activities: ["Design a 3-screen student companion UI", "Test layouts on multiple screen sizes"],
        miniProject: "Campus timetable mobile app UI",
        milestone: "Build responsive cross-platform mobile interfaces"
      },
      {
        order: 3,
        skill: "Node.js",
        beginnerConcepts: ["REST API routes", "JSON validation", "Authentication flows"],
        intermediateConcepts: ["JWT tokens", "File uploads", "Push notification triggers"],
        duration: "3 weeks",
        activities: ["Connect mobile screens to a Node.js API", "Implement login & token persistence"],
        miniProject: "Student notes sync mobile backend",
        milestone: "Connect mobile apps securely to live backends"
      },
      {
        order: 4,
        skill: "MongoDB",
        beginnerConcepts: ["User & item schemas", "CRUD queries", "Atlas cloud cluster"],
        intermediateConcepts: ["Indexing", "Pagination", "Offline caching strategies"],
        duration: "2 weeks",
        activities: ["Persist mobile user profiles in MongoDB", "Build search & filter endpoints"],
        miniProject: "Complete full-stack mobile study tracker",
        milestone: "Ship a data-driven mobile application end-to-end"
      }
    ];
  } else if (isDataOrAi) {
    steps = [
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
    ];
  } else if (isSystemsOrDsa) {
    steps = [
      {
        order: 1,
        skill: lower.includes("java") ? "Java" : "C++",
        beginnerConcepts: ["Control flow & functions", "Arrays & strings", "Input/output"],
        intermediateConcepts: ["OOP (classes, inheritance)", "STL / Collections", "Time complexity (Big-O)"],
        duration: "3 weeks",
        activities: ["Solve 25 syntax & loop problems", "Implement core OOP examples"],
        miniProject: "Console-based student record manager",
        milestone: "Write fast, object-oriented code confidently"
      },
      {
        order: 2,
        skill: "Data Structures & Algorithms",
        beginnerConcepts: ["Arrays, stacks & queues", "Linked lists", "Sorting & binary search"],
        intermediateConcepts: ["Trees & graphs", "Recursion & backtracking", "Dynamic programming"],
        duration: "4 weeks",
        activities: ["Solve 3 problems daily by topic", "Analyze time and space complexity"],
        miniProject: "Maze shortest-path visualizer",
        milestone: "Solve coding interview problems systematically"
      },
      {
        order: 3,
        skill: "SQL",
        beginnerConcepts: ["SELECT, JOIN & GROUP BY", "Primary & foreign keys", "Normalization"],
        intermediateConcepts: ["Subqueries", "Indexing & query plans", "Transactions"],
        duration: "2 weeks",
        activities: ["Practice 20 SQL interview queries", "Design a normalized schema"],
        miniProject: "E-commerce relational database schema",
        milestone: "Design and query relational databases for interviews"
      },
      {
        order: 4,
        skill: "Aptitude",
        beginnerConcepts: ["Percentages, ratios & time-work", "Permutations & probability", "Logical reasoning"],
        intermediateConcepts: ["Timed mock tests", "Data interpretation", "Technical interview storytelling"],
        duration: "2 weeks",
        activities: ["Take 2 timed aptitude tests weekly", "Practice explaining your project clearly"],
        miniProject: "Placement preparation tracker & mock portfolio",
        milestone: "Be ready for campus coding & technical rounds"
      }
    ];
  } else if (isDesign) {
    steps = [
      {
        order: 1,
        skill: "Canva",
        beginnerConcepts: ["Color theory & contrast", "Typography pairing", "Grid alignment"],
        intermediateConcepts: ["Brand kits", "Social media templates", "Presentation storytelling"],
        duration: "2 weeks",
        activities: ["Redesign 3 college event posters", "Create a consistent color palette"],
        miniProject: "Tech club event branding kit",
        milestone: "Create clean visual designs using strong hierarchy"
      },
      {
        order: 2,
        skill: "UI/UX & Wireframing (Figma)",
        beginnerConcepts: ["User flows", "Low-fidelity wireframes", "Spacing & components"],
        intermediateConcepts: ["Interactive prototypes", "Design systems", "Accessibility contrast"],
        duration: "3 weeks",
        activities: ["Wireframe a 4-screen mobile app", "Run a quick usability check with peers"],
        miniProject: "Student marketplace interactive prototype",
        milestone: "Design intuitive digital products before coding"
      },
      {
        order: 3,
        skill: "HTML and CSS",
        beginnerConcepts: ["Semantic structure", "Flexbox & Grid", "Web fonts"],
        intermediateConcepts: ["Transitions & hover states", "Responsive breakpoints", "CSS variables"],
        duration: "3 weeks",
        activities: ["Turn your Figma design into live CSS", "Test across mobile and desktop"],
        miniProject: "Live responsive designer portfolio website",
        milestone: "Translate visual designs into responsive web pages"
      },
      {
        order: 4,
        skill: "Video Editing",
        beginnerConcepts: ["Cuts, pacing & audio sync", "Captions & titles", "Aspect ratios"],
        intermediateConcepts: ["Color correction", "Motion graphics", "Case-study walkthrough reels"],
        duration: "2 weeks",
        activities: ["Edit a 60-second project demo video", "Add clean captions and transitions"],
        miniProject: "Portfolio showcase demo reel",
        milestone: "Present designs and projects through polished video"
      }
    ];
  } else if (isWeb) {
    steps = [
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
  } else {
    // Goal-adaptive roadmap for custom goals / languages not matching presets
    const subjectLabel = cleanGoal.length <= 45 ? cleanGoal : `${cleanGoal.slice(0, 42)}...`;
    steps = [
      {
        order: 1,
        skill: `${subjectLabel} — Core Foundations`,
        beginnerConcepts: ["Key terminology & setup", "Basic syntax / workflow", "First hands-on exercises"],
        intermediateConcepts: ["Best practices & debugging", "Structured problem solving", "Official documentation"],
        duration: "2 weeks",
        activities: [`Set up your local tools for ${subjectLabel}`, "Complete 10 guided beginner exercises"],
        miniProject: `Starter ${subjectLabel} practice notebook`,
        milestone: `Understand core concepts and tooling for ${subjectLabel}`
      },
      {
        order: 2,
        skill: "Applied Building Blocks",
        beginnerConcepts: ["Reusable modules & patterns", "Working with real inputs", "Error handling"],
        intermediateConcepts: ["Modular architecture", "Testing your work", "Code / workflow review"],
        duration: "3 weeks",
        activities: [`Build 2 small practice tasks using ${subjectLabel}`, "Request peer feedback on SkillSwap"],
        miniProject: `Interactive ${subjectLabel} mini-tool`,
        milestone: "Build small practical components independently"
      },
      {
        order: 3,
        skill: "Integration & Real-World Workflows",
        beginnerConcepts: ["Connecting with APIs or data", "Version control with Git", "Documentation"],
        intermediateConcepts: ["Performance & edge cases", "Deployment / sharing", "Collaboration workflow"],
        duration: "3 weeks",
        activities: ["Integrate your work with a database or API", "Write a clear README for your project"],
        miniProject: `End-to-end ${subjectLabel} capstone prototype`,
        milestone: "Combine multiple concepts into one working solution"
      },
      {
        order: 4,
        skill: "Portfolio Project & Peer Review",
        beginnerConcepts: ["Project planning", "Demo preparation", "Receiving feedback"],
        intermediateConcepts: ["Refactoring & optimization", "Explaining trade-offs", "Interview / viva readiness"],
        duration: "2 weeks",
        activities: ["Present your capstone project to a SkillSwap peer", "Publish code & notes for others"],
        miniProject: `Portfolio-ready ${subjectLabel} capstone`,
        milestone: `Demonstrate job-ready skills in ${subjectLabel}`
      }
    ];
  }

  return {
    goal: cleanGoal,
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
