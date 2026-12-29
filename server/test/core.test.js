const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { Readable, Writable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const { after, before, test } = require("node:test");

const testDatabasePath = path.join(os.tmpdir(), `skillswap-test-${process.pid}.sqlite`);
process.env.SQLITE_PATH = testDatabasePath;

const sqlite = require("../config/sqlite");
const { importSkillsCsv } = require("../controllers/csvController");
const { createPdfValidator } = require("../controllers/noteController");
const User = require("../models/User");
const { validateRegister } = require("../middleware/validateAuth");
const { allowRoles, verifyToken } = require("../middleware/auth");
const { createRateLimiter } = require("../middleware/rateLimit");
const { createToken } = require("../controllers/authController");
const { calculateMatchScore } = require("../services/matchingService");
const { parseSessionInput, validateMeetLink } = require("../controllers/swapController");
const { readSmallTextFileSync, readTextFileWithCallback } = require("../utils/fsExamples");
const { buildSampleRoadmap, validateRoadmapPayload } = require("../services/geminiService");
const Resource = require("../models/Resource");
const SkillRequest = require("../models/SkillRequest");
const { CURATED_EXTRA_RESOURCES, OFFICIAL_RESOURCES } = require("../data/officialResources");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const express = require("express");
const createCorsMiddleware = require("../middleware/cors");

before(async () => {
  await sqlite.initializeSqlite();
});

after(async () => {
  await sqlite.closeSqlite();
  await fs.rm(testDatabasePath, { force: true });
});

test("SQLite seeds the catalog, joins categories, searches safely, and enforces foreign keys", async () => {
  const skills = await sqlite.getSkillsWithCategories({ q: "javascript" });
  assert.equal(skills.length, 1);
  assert.equal(skills[0].category_name, "Programming");
  assert.ok((await sqlite.listCategories()).length >= 10);
  await assert.rejects(
    sqlite.runQuery(
      "INSERT INTO skills (category_id, skill_name) VALUES (?, ?)",
      [999999, "Missing category skill"]
    )
  );
});

test("registration validation allows only the expected fields and rejects weak input", () => {
  let validationError;
  validateRegister({
    body: {
      name: "Student One",
      email: "student@example.com",
      password: "passphrase-123",
      confirmPassword: "passphrase-123",
      collegeName: "Example College",
      department: "Computer Science",
      academicYear: "Second year",
      role: "admin"
    }
  }, {}, (error) => { validationError = error; });
  assert.equal(validationError, undefined);

  validateRegister({
    body: { name: "A", email: "invalid", password: "short" }
  }, {}, (error) => { validationError = error; });
  assert.equal(validationError.statusCode, 400);
});

test("user schema rejects roles outside student and admin", async () => {
  const user = new User({
    name: "Student One",
    email: "student@example.com",
    passwordHash: "hashed-password",
    role: "superuser"
  });
  await assert.rejects(user.validate());
});

test("bcrypt verifies passwords and role middleware blocks students from admin routes", async () => {
  const hash = await bcrypt.hash("student-pass-123", 4);
  assert.notEqual(hash, "student-pass-123");
  assert.equal(await bcrypt.compare("student-pass-123", hash), true);

  const response = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
  let advanced = false;
  allowRoles("student")({ user: { role: "student" } }, response, () => { advanced = true; });
  assert.equal(advanced, true);

  const denied = { ...response, statusCode: 200 };
  allowRoles("admin")({ user: { role: "student" } }, denied, () => assert.fail("student should be denied"));
  assert.equal(denied.statusCode, 403);

  const missingTokenResponse = { ...response, statusCode: 200 };
  verifyToken({ get: () => "" }, missingTokenResponse, () => assert.fail("missing token should be denied"));
  assert.equal(missingTokenResponse.statusCode, 401);
});

test("CORS allows both local Vite origins for browser preflight requests", async (context) => {
  const previousOrigin = process.env.CLIENT_ORIGIN;
  delete process.env.CLIENT_ORIGIN;

  const app = express();
  app.use(createCorsMiddleware());
  app.post("/api/auth/register", (req, res) => res.status(201).json({ success: true }));
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  context.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  if (previousOrigin !== undefined) {
    process.env.CLIENT_ORIGIN = previousOrigin;
  }

  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/auth/register`, {
    method: "OPTIONS",
    headers: {
      Origin: "http://127.0.0.1:5173",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type"
    }
  });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), "http://127.0.0.1:5173");
});

test("PDF stream validator accepts a split PDF signature and rejects non-PDF bytes", async () => {
  const chunks = [];
  const sink = new Writable({
    write(chunk, encoding, callback) {
      chunks.push(Buffer.from(chunk));
      callback();
    }
  });
  await pipeline(
    Readable.from([Buffer.from("%PD"), Buffer.from("F-1.7 body")]),
    createPdfValidator(),
    sink
  );
  assert.equal(Buffer.concat(chunks).toString(), "%PDF-1.7 body");

  await assert.rejects(
    pipeline(Readable.from([Buffer.from("not pdf")]), createPdfValidator(), new Writable({
      write(chunk, encoding, callback) { callback(); }
    })),
    (error) => error.statusCode === 415
  );
});

test("CSV import parses a streamed upload and skips duplicate skills", async () => {
  const createRequest = () => {
    const request = Readable.from([
      Buffer.from('category_name,skill_name,description,difficulty_level\r\n"Creative Arts","Watercolor, basics","Painting fundamentals","Beginner"\r\n')
    ]);
    request.is = () => true;
    return request;
  };
  const response = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };

  await importSkillsCsv(createRequest(), response);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.data.imported, 1);
  assert.equal(response.body.data.skipped, 0);
  await importSkillsCsv(createRequest(), response);
  assert.equal(response.body.data.imported, 0);
  assert.equal(response.body.data.skipped, 1);
});

test("fs sync and callback examples read app-info.txt without error", async () => {
  const syncText = readSmallTextFileSync();
  assert.ok(syncText.includes("SkillSwap"));

  const callbackText = await new Promise((resolve, reject) => {
    readTextFileWithCallback(undefined, (error, content) => {
      if (error) return reject(error);
      return resolve(content);
    });
  });
  assert.equal(callbackText, syncText);
});

test("rate limiter blocks excess login attempts with 429 and JWT respects JWT_EXPIRES_IN", () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2, message: "Too many attempts." });
  const req = { ip: "127.0.0.1" };
  let nextCount = 0;
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };

  limiter(req, res, () => { nextCount += 1; });
  limiter(req, res, () => { nextCount += 1; });
  limiter(req, res, () => { nextCount += 1; });
  assert.equal(nextCount, 2);
  assert.equal(res.statusCode, 429);

  const prevSecret = process.env.JWT_SECRET;
  const prevExp = process.env.JWT_EXPIRES_IN;
  process.env.JWT_SECRET = "test-secret-key-with-at-least-32-characters-1234";
  process.env.JWT_EXPIRES_IN = "2h";
  try {
    const token = createToken({ id: "64f000000000000000000001", role: "student" });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    assert.equal(decoded.sub, "64f000000000000000000001");
    assert.equal(decoded.role, "student");
    assert.ok(decoded.exp - decoded.iat === 7200);
  } finally {
    process.env.JWT_SECRET = prevSecret;
    process.env.JWT_EXPIRES_IN = prevExp;
  }
});

test("matching service computes mutual scores, handles division by zero, and detects one-sided matches", () => {
  const mutual = calculateMatchScore(
    { skillsKnown: [1], skillsWanted: [6] },
    { skillsKnown: [6], skillsWanted: [1] }
  );
  assert.equal(mutual.isMutual, true);
  assert.equal(mutual.matchPercentage, 100);
  assert.deepEqual(mutual.theyCanTeachMe, [6]);
  assert.deepEqual(mutual.iCanTeachThem, [1]);

  const oneSided = calculateMatchScore(
    { skillsKnown: [1], skillsWanted: [6] },
    { skillsKnown: [6], skillsWanted: [9] }
  );
  assert.equal(oneSided.isMutual, false);
  assert.equal(oneSided.matchPercentage, 50);

  const emptyWanted = calculateMatchScore(
    { skillsKnown: [1], skillsWanted: [] },
    { skillsKnown: [6], skillsWanted: [] }
  );
  assert.equal(emptyWanted.matchPercentage, 0);
  assert.equal(emptyWanted.isMutual, false);
});

test("swap validation accepts valid Google Meet links and session details, rejects invalid ones", () => {
  assert.equal(
    validateMeetLink("https://meet.google.com/abc-defg-hij"),
    "https://meet.google.com/abc-defg-hij"
  );
  assert.throws(
    () => validateMeetLink("https://zoom.us/j/123456"),
    (error) => error.statusCode === 400
  );

  const session = parseSessionInput({
    sessionDate: "2026-12-20",
    sessionTime: "17:30",
    sessionDuration: 45
  });
  assert.ok(session.sessionDate instanceof Date);
  assert.equal(session.sessionTime, "17:30");
  assert.equal(session.sessionDuration, 45);

  assert.throws(
    () => parseSessionInput({ sessionDuration: 5 }),
    (error) => error.statusCode === 400
  );
});

test("AI roadmap validator checks structured schema and sample fallback provides ordered steps", () => {
  const sample = buildSampleRoadmap({
    goal: "I want to become a full-stack web developer in three months",
    experienceLevel: "Beginner",
    preferredDuration: "3 months"
  });
  assert.equal(validateRoadmapPayload(sample), true);
  assert.ok(sample.steps.length >= 4);
  assert.equal(validateRoadmapPayload({ steps: [{ skill: "" }] }), false);
});

test("admin controller source locks role changes to preserve fixed admin account", async () => {
  const adminSource = await fs.readFile(path.join(__dirname, "..", "controllers", "adminController.js"), "utf8");
  assert.ok(adminSource.includes("Role changes are disabled"));
});

test("all 17 official 25-page English resource PDFs exist with valid PDF headers and Resource schema defaults", async () => {
  assert.equal(OFFICIAL_RESOURCES.length, 17);
  const resourcesDir = path.join(__dirname, "..", "uploads", "resources");

  for (const item of OFFICIAL_RESOURCES) {
    const filePath = path.join(resourcesDir, item.filename);
    const stat = await fs.stat(filePath);
    assert.ok(stat.size > 10000, `${item.filename} should be a non-trivial PDF`);
    const fd = await fs.open(filePath, "r");
    try {
      const buf = Buffer.alloc(5);
      await fd.read(buf, 0, 5, 0);
      assert.equal(buf.toString("ascii"), "%PDF-");
    } finally {
      await fd.close();
    }
  }

  const sampleDoc = new Resource({
    title: "Python Programming Fundamentals",
    description: "Beginner Python course.",
    category: "Programming",
    subject: "Python",
    difficultyLevel: "Beginner",
    fileUrl: "/api/resources/123/download",
    storedFilename: "SkillSwap_Python_Course.pdf",
    originalName: "SkillSwap_Python_Course.pdf",
    fileSize: 70000,
    uploadedBy: "64f000000000000000000001"
  });
  await sampleDoc.validate();
  assert.equal(sampleDoc.pageCount, 25);
  assert.equal(sampleDoc.language, "English");
  assert.equal(sampleDoc.resourceType, "Official Learning Material");
  assert.equal(sampleDoc.isPublished, true);
});

test("goal-aware sample roadmaps adapt to DevOps and custom goals and SkillRequest schema validates", async () => {
  const devops = buildSampleRoadmap({ goal: "devops engineer", experienceLevel: "Beginner", preferredDuration: "3 months" });
  assert.equal(validateRoadmapPayload(devops), true);
  assert.ok(devops.steps.some((s) => s.skill.toLowerCase().includes("docker")));
  assert.ok(!devops.steps.some((s) => s.skill.toLowerCase().includes("html and css")));

  const custom = buildSampleRoadmap({ goal: "Rust Programming", experienceLevel: "Beginner", preferredDuration: "2 months" });
  assert.equal(validateRoadmapPayload(custom), true);
  assert.ok(custom.steps[0].skill.includes("Rust Programming"));

  const reqDoc = new SkillRequest({
    requestedBy: "64f000000000000000000001",
    skillName: "Docker",
    categoryName: "DevOps & Cloud",
    difficultyLevel: "Beginner",
    reason: "Needed for DevOps Engineer roadmap"
  });
  await reqDoc.validate();
  assert.equal(reqDoc.status, "pending");
  assert.equal(reqDoc.skillName, "Docker");
});

test("curated extra resources include YouTube, research papers, textbooks, and GATE/govt exams and Resource schema accepts link-only items", async () => {
  const formats = new Set(CURATED_EXTRA_RESOURCES.map((item) => item.resourceFormat));
  for (const expected of ["YouTube Video", "Research Paper", "Textbook", "GATE & Govt Exam"]) {
    assert.ok(formats.has(expected), `Missing curated format: ${expected}`);
  }

  const videoDoc = new Resource({
    title: "GATE CS DBMS Lectures",
    description: "Complete GATE DBMS lecture playlist.",
    category: "GATE & Govt Exams",
    subject: "DBMS",
    difficultyLevel: "Intermediate",
    resourceFormat: "YouTube Video",
    externalUrl: "https://www.youtube.com/playlist?list=PLxCzCOWd7aiFAN6I8CuViBuCdJgiOkT2Y",
    examOrSource: "YouTube · Gate Smashers",
    storedFilename: "link-test-gate-dbms",
    fileUrl: "https://www.youtube.com/playlist?list=PLxCzCOWd7aiFAN6I8CuViBuCdJgiOkT2Y",
    fileType: "video/youtube",
    fileSize: 0,
    pageCount: 0,
    uploadedBy: "64f000000000000000000001"
  });
  await videoDoc.validate();
  assert.equal(videoDoc.resourceFormat, "YouTube Video");
  assert.equal(videoDoc.fileSize, 0);
});
