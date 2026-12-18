// Official 17 English SkillSwap course definitions (matched to SQLite categories & skills)
const OFFICIAL_RESOURCES = [
  {
    category: "Programming",
    subject: "Python",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_Python_Course.pdf",
    title: "Python Programming Fundamentals",
    description: "Learn Python syntax, variables, loops, functions, data structures, file handling, and beginner automation scripts.",
    modules: [
      "Environment Setup, Syntax & Variables",
      "Control Flow: Conditionals & Loops",
      "Functions, Scope & Built-in Modules",
      "Lists, Tuples, Sets & Dictionaries",
      "Strings, Input/Output & File Handling",
      "Error Handling with try/except & Debugging",
      "Object-Oriented Basics & Automation Scripts"
    ]
  },
  {
    category: "Programming",
    subject: "Java",
    difficultyLevel: "Intermediate",
    filename: "SkillSwap_Java_Course.pdf",
    title: "Object-Oriented Java Development",
    description: "Master Java classes, inheritance, polymorphism, interfaces, exception handling, collections, and backend foundations.",
    modules: [
      "JVM Architecture, Types & Control Flow",
      "Classes, Objects & Constructors",
      "Encapsulation, Inheritance & Polymorphism",
      "Interfaces, Abstract Classes & Packages",
      "Collections Framework: List, Set & Map",
      "Exception Handling & File Streams",
      "Generics, Lambdas & Mini Console App"
    ]
  },
  {
    category: "Programming",
    subject: "C++",
    difficultyLevel: "Intermediate",
    filename: "SkillSwap_CPP_Course.pdf",
    title: "C++ Programming & Data Structures",
    description: "Build speed and problem-solving skills with C++ pointers, references, OOP, STL containers, and algorithmic complexity.",
    modules: [
      "Modern C++ Syntax, I/O & Memory Model",
      "Functions, Overloading & References",
      "Pointers, Dynamic Memory & Smart Pointers",
      "Classes, Constructors & Operator Overloading",
      "Standard Template Library (Vectors, Maps, Sets)",
      "Sorting, Searching & Time Complexity",
      "Recursion, Trees & Competitive Coding Patterns"
    ]
  },
  {
    category: "Programming",
    subject: "JavaScript",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_JavaScript_Course.pdf",
    title: "Modern JavaScript (ES6+) Essentials",
    description: "Understand JavaScript fundamentals, closures, DOM manipulation, promises, async/await, and browser APIs.",
    modules: [
      "Variables (let/const), Types & Operators",
      "Functions, Arrow Functions & Scope",
      "Arrays, Objects & Destructuring",
      "DOM Selection, Events & Interactive UI",
      "Asynchronous JS: Callbacks & Promises",
      "Async/Await, Fetch API & JSON Handling",
      "ES Modules, LocalStorage & Clean Code"
    ]
  },
  {
    category: "Web Development",
    subject: "HTML and CSS",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_HTML_and_CSS_Course.pdf",
    title: "Responsive Web Design with HTML5 & CSS3",
    description: "Create semantic, accessible web pages using modern HTML5 elements, CSS Flexbox, Grid, variables, and mobile queries.",
    modules: [
      "Semantic HTML5 Document Structure",
      "Forms, Accessibility & Media Elements",
      "CSS Selectors, Cascade & Box Model",
      "Colors, Typography & CSS Variables",
      "Modern Layouts with CSS Flexbox",
      "Two-Dimensional Layouts with CSS Grid",
      "Responsive Breakpoints & Hover Transitions"
    ]
  },
  {
    category: "Web Development",
    subject: "React.js",
    difficultyLevel: "Intermediate",
    filename: "SkillSwap_React_Course.pdf",
    title: "Component-Driven UI with React.js",
    description: "Build single-page applications using JSX, reusable components, hooks, React Router, Context API, and Axios.",
    modules: [
      "Vite Setup, JSX & Component Thinking",
      "Props, Conditional Rendering & Lists",
      "Managing State with useState & Forms",
      "Side Effects & Data Fetching with useEffect",
      "Client-Side Routing with React Router",
      "Global State via Context API & Custom Hooks",
      "Axios Interceptors, Error States & Deployment"
    ]
  },
  {
    category: "Web Development",
    subject: "Node.js",
    difficultyLevel: "Intermediate",
    filename: "SkillSwap_NodeJS_Course.pdf",
    title: "Backend Engineering with Node.js & Express",
    description: "Design modular REST APIs with Node.js, Express middleware, JWT auth, file streams, and central error handling.",
    modules: [
      "Node.js Event Loop, Modules & npm",
      "Express Routing, Params & JSON Responses",
      "Custom Middleware, CORS & Rate Limiting",
      "Authentication with bcrypt & JWT",
      "File System (fs/promises) & Buffers",
      "Node.js Streams & Pipeline Processing",
      "Validation, Error Handling & API Testing"
    ]
  },
  {
    category: "Artificial Intelligence",
    subject: "Machine Learning",
    difficultyLevel: "Intermediate",
    filename: "SkillSwap_Machine_Learning_Course.pdf",
    title: "Applied Machine Learning Foundations",
    description: "Explore supervised and unsupervised learning, feature engineering, regression, classification, and model evaluation.",
    modules: [
      "ML Workflow, Datasets & Problem Framing",
      "Data Preprocessing & Feature Scaling",
      "Linear & Logistic Regression",
      "Decision Trees, Random Forests & KNN",
      "Unsupervised Learning: K-Means Clustering",
      "Cross-Validation & Evaluation Metrics",
      "Bias-Variance Tradeoff & Model Deployment"
    ]
  },
  {
    category: "Data Science",
    subject: "Data Analysis",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_Data_Analysis_Course.pdf",
    title: "Practical Data Analysis & Visualization",
    description: "Clean raw datasets, compute summary statistics, spot trends, and build clear analytical charts and reports.",
    modules: [
      "Data Types, CSVs & Inspection Workflows",
      "Handling Missing Values & Duplicates",
      "Descriptive Statistics & Distributions",
      "Grouping, Aggregation & Pivot Tables",
      "Correlation & Exploratory Data Analysis",
      "Choosing Effective Charts & Visuals",
      "Communicating Findings in Case Studies"
    ]
  },
  {
    category: "Database Management",
    subject: "SQL",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_SQL_Course.pdf",
    title: "Relational Databases & SQL Mastery",
    description: "Design normalized tables with primary/foreign keys, constraints, INNER JOIN queries, aggregations, and transactions.",
    modules: [
      "Relational Model, Tables & Data Types",
      "Primary Keys, Foreign Keys & Constraints",
      "Filtering & Sorting with WHERE & ORDER BY",
      "Aggregations: COUNT, SUM, AVG & GROUP BY",
      "Combining Tables with INNER & LEFT JOIN",
      "Parameterized Queries & SQL Injection Safety",
      "Transactions, Indexes & Schema Normalization"
    ]
  },
  {
    category: "Database Management",
    subject: "MongoDB",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_MongoDB_Course.pdf",
    title: "NoSQL Document Modeling with MongoDB",
    description: "Model flexible JSON documents in MongoDB Atlas using Mongoose schemas, indexes, references, and aggregation pipelines.",
    modules: [
      "Documents, Collections & BSON Basics",
      "MongoDB Atlas Setup & Connection Pooling",
      "CRUD Operations & Query Operators",
      "Mongoose Schemas, Validation & Timestamps",
      "Referencing vs Embedding & Populate",
      "Indexes & Compound Unique Constraints",
      "Aggregation Pipelines ($match, $group, $avg)"
    ]
  },
  {
    category: "Academic Subjects",
    subject: "Aptitude",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_Aptitude_Course.pdf",
    title: "Quantitative & Logical Aptitude for Placements",
    description: "Strengthen speed and accuracy in percentages, ratios, probability, time-work problems, and logical reasoning puzzles.",
    modules: [
      "Number Systems, Divisibility & LCM/HCF",
      "Percentages, Profit-Loss & Simple Interest",
      "Ratios, Proportions & Averages",
      "Time, Speed, Distance & Time-Work",
      "Permutations, Combinations & Probability",
      "Logical Puzzles, Series & Syllogisms",
      "Data Interpretation & Timed Mock Strategy"
    ]
  },
  {
    category: "Communication",
    subject: "Public Speaking",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_Public_Speaking_Course.pdf",
    title: "Confident Technical Presentations & Speaking",
    description: "Structure clear speeches, overcome stage anxiety, handle Q&A sessions, and deliver engaging project vivas.",
    modules: [
      "Structuring a Talk: Hook, Body & Close",
      "Overcoming Stage Fear & Vocal Pacing",
      "Body Language, Eye Contact & Presence",
      "Designing Clean Presentation Slides",
      "Explaining Technical Projects to Any Audience",
      "Handling Viva & Audience Questions Calmly",
      "Online Presentation Skills for Video Calls"
    ]
  },
  {
    category: "Career Development",
    subject: "Resume Writing",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_Resume_Writing_Course.pdf",
    title: "ATS-Friendly Student Resume & Portfolio Guide",
    description: "Craft impactful one-page engineering resumes with measurable project bullet points, GitHub links, and ATS keywords.",
    modules: [
      "What Recruiters & ATS Systems Look For",
      "Clean One-Page Layout & Section Order",
      "Writing Action-Verb Project Bullet Points",
      "Quantifying Impact Without Exaggeration",
      "Highlighting Skills, Hackathons & GitHub",
      "Tailoring Resumes to Internship Descriptions",
      "Common Resume Mistakes & Peer Review"
    ]
  },
  {
    category: "Graphic Design",
    subject: "Canva",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_Canva_Course.pdf",
    title: "Visual Design & Branding with Canva",
    description: "Design event posters, pitch decks, social banners, and resume layouts using typography, contrast, and grid alignment.",
    modules: [
      "Canva Workspace, Grids & Templates",
      "Color Palettes & Visual Contrast Rules",
      "Font Pairing & Typographic Hierarchy",
      "Designing College Event Posters & Flyers",
      "Building Clean Presentation Decks",
      "Icons, Mockups & Brand Consistency",
      "Exporting Print-Ready PDFs & Web Assets"
    ]
  },
  {
    category: "Graphic Design",
    subject: "Video Editing",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_Video_Editing_Course.pdf",
    title: "Storytelling & Video Editing Essentials",
    description: "Master timeline pacing, clean cuts, audio balancing, subtitles, color correction, and export settings for demos.",
    modules: [
      "Pre-Production, Scripting & Shot Planning",
      "Timeline Workflow, J-Cuts & L-Cuts",
      "Pacing, Transitions & Motion Restraint",
      "Audio Cleanup, Voiceover & Music Ducking",
      "Captions, Lower Thirds & Screen Callouts",
      "Basic Color Correction & Consistency",
      "Export Bitrates for YouTube & Demos"
    ]
  },
  {
    category: "Creative Skills",
    subject: "Photography",
    difficultyLevel: "Beginner",
    filename: "SkillSwap_Photography_Course.pdf",
    title: "Composition, Lighting & Photography Basics",
    description: "Capture sharper portraits, campus events, and product shots using exposure triangle control, natural light, and framing.",
    modules: [
      "Understanding Aperture, Shutter & ISO",
      "Rule of Thirds, Leading Lines & Framing",
      "Working with Natural & Golden-Hour Light",
      "Portrait Photography & Background Depth",
      "Event & Action Photography Timing",
      "Smartphone Camera Pro-Mode Techniques",
      "Non-Destructive Color Editing Workflow"
    ]
  }
];

module.exports = { OFFICIAL_RESOURCES };
