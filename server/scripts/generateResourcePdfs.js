const fs = require("node:fs");
const path = require("node:path");
const PDFDocument = require("pdfkit");
const { OFFICIAL_RESOURCES } = require("../data/officialResources");

const resourcesDir = path.join(__dirname, "..", "uploads", "resources");

function drawHeaderBar(doc, course, pageNum) {
  doc.save();
  doc.rect(0, 0, doc.page.width, 46).fill("#4F46E5");
  doc.rect(0, 42, doc.page.width, 4).fill("#14B8A6");
  doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(11)
    .text("SkillSwap Official Learning Material", 50, 16);
  doc.font("Helvetica").fontSize(10)
    .text(`${course.subject} (${course.difficultyLevel})  |  Page ${pageNum} of 25`, 50, 16, {
      align: "right",
      width: doc.page.width - 100
    });
  doc.restore();
}

function drawFooter(doc, course, pageNum) {
  doc.save();
  const y = doc.page.height - 42;
  doc.moveTo(50, y - 8).lineTo(doc.page.width - 50, y - 8).strokeColor("#E2E8F0").stroke();
  doc.fillColor("#64748B").font("Helvetica").fontSize(9)
    .text(`SkillSwap Peer Learning Library  •  ${course.category} / ${course.subject}  •  English`, 50, y);
  doc.text(`Page ${pageNum} / 25`, 50, y, { align: "right", width: doc.page.width - 100 });
  doc.restore();
}

function buildSingleCoursePdf(course) {
  return new Promise((resolve, reject) => {
    const outPath = path.join(resourcesDir, course.filename);
    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
      info: {
        Title: course.title,
        Author: "SkillSwap Admin",
        Subject: `${course.category} - ${course.subject}`,
        Keywords: `SkillSwap,${course.category},${course.subject},${course.difficultyLevel}`
      }
    });

    const stream = fs.createWriteStream(outPath);
    stream.on("finish", () => resolve(outPath));
    stream.on("error", reject);
    doc.on("error", reject);
    doc.pipe(stream);

    // Page 1: Cover Page
    doc.rect(0, 0, doc.page.width, 220).fill("#4F46E5");
    doc.rect(0, 212, doc.page.width, 10).fill("#14B8A6");
    doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(13)
      .text("SKILLSWAP OFFICIAL COURSE GUIDE", 50, 58);
    doc.fontSize(26).text(course.title, 50, 92, { width: doc.page.width - 100 });
    doc.font("Helvetica").fontSize(12)
      .text(`${course.category}  •  ${course.subject}  •  ${course.difficultyLevel}`, 50, 170);

    doc.fillColor("#1E293B").font("Helvetica-Bold").fontSize(14).text("Course Summary", 50, 265);
    doc.font("Helvetica").fontSize(11.5).fillColor("#334155")
      .text(course.description, 50, 290, { width: doc.page.width - 100, lineGap: 4 });

    doc.roundedRect(50, 370, doc.page.width - 100, 150, 10).fillAndStroke("#F8FAFC", "#E2E8F0");
    doc.fillColor("#1E293B").font("Helvetica-Bold").fontSize(12).text("Resource Metadata", 70, 390);
    doc.font("Helvetica").fontSize(11).fillColor("#334155")
      .text(`Subject: ${course.subject}`, 70, 415)
      .text(`Category: ${course.category}`, 70, 434)
      .text(`Difficulty Level: ${course.difficultyLevel}`, 70, 453)
      .text("Language: English  |  Total Pages: 25  |  Published by: SkillSwap Admin", 70, 472)
      .text("Resource Type: Official Learning Material (Free Peer-to-Peer Companion)", 70, 491);

    doc.font("Helvetica").fontSize(10.5).fillColor("#475569")
      .text(
        "How to use this guide: Study one module before each SkillSwap peer session, complete the practice exercise, and review your answers together over Google Meet.",
        50,
        560,
        { width: doc.page.width - 100, lineGap: 4 }
      );
    drawFooter(doc, course, 1);

    // Page 2: Table of Contents & Learning Objectives
    doc.addPage();
    drawHeaderBar(doc, course, 2);
    doc.fillColor("#1E293B").font("Helvetica-Bold").fontSize(18).text("Course Syllabus & Study Plan", 50, 72);
    doc.font("Helvetica").fontSize(11).fillColor("#475569")
      .text(
        `This 25-page official SkillSwap course covers ${course.subject} in 7 structured modules designed for ${course.difficultyLevel.toLowerCase()} college learners.`,
        50,
        102,
        { width: doc.page.width - 100, lineGap: 3 }
      );

    let y = 152;
    course.modules.forEach((mod, idx) => {
      const startPage = 3 + idx * 3;
      doc.roundedRect(50, y, doc.page.width - 100, 44, 6).fillAndStroke("#F8FAFC", "#E2E8F0");
      doc.fillColor("#4F46E5").font("Helvetica-Bold").fontSize(11)
        .text(`Module ${idx + 1}: ${mod}`, 66, y + 10, { width: 380 });
      doc.fillColor("#0D9488").font("Helvetica-Bold").fontSize(10.5)
        .text(`Pages ${startPage}–${startPage + 2}`, 66, y + 15, { align: "right", width: doc.page.width - 140 });
      y += 54;
    });

    doc.roundedRect(50, y + 8, doc.page.width - 100, 92, 6).fillAndStroke("#EEF2FF", "#C7D2FE");
    doc.fillColor("#1E293B").font("Helvetica-Bold").fontSize(11)
      .text("Pages 24–25: Capstone Mini-Project, Peer Swap Checklist & Quiz", 66, y + 24);
    doc.font("Helvetica").fontSize(10.5).fillColor("#334155")
      .text(
        "Complete the final mini-project and 5-question self-check quiz to validate your mastery of " + course.subject + ".",
        66,
        y + 46,
        { width: doc.page.width - 140, lineGap: 3 }
      );
    drawFooter(doc, course, 2);

    // Pages 3..23: 7 Modules × 3 Pages each = 21 pages
    let currentPage = 2;
    course.modules.forEach((modTitle, modIndex) => {
      const parts = [
        {
          heading: `Module ${modIndex + 1} (Part 1/3): Core Concepts — ${modTitle}`,
          body: [
            `Welcome to Module ${modIndex + 1} of ${course.title}. In this section, we build a clear mental model of "${modTitle}" for ${course.subject}.`,
            `Why it matters: Mastering ${modTitle} helps ${course.difficultyLevel.toLowerCase()} learners write cleaner solutions, avoid common mistakes, and explain concepts confidently during peer teaching sessions on SkillSwap.`,
            "Key Takeaways:",
            `1. Understand the fundamental terminology behind ${modTitle}.`,
            `2. Identify when and why to apply ${modTitle} in real student projects.`,
            `3. Break complex ${course.subject} problems into small, testable steps.`,
            `4. Prepare 2–3 guiding questions to discuss with your SkillSwap partner.`
          ]
        },
        {
          heading: `Module ${modIndex + 1} (Part 2/3): Practical Walkthrough — ${modTitle}`,
          body: [
            `In this walkthrough, observe how "${modTitle}" works step-by-step inside a practical ${course.subject} workflow.`,
            "Step-by-Step Guide:",
            `• Step 1 — Define the input and expected outcome clearly before starting.`,
            `• Step 2 — Apply the core pattern of ${modTitle} using clean, readable structure.`,
            `• Step 3 — Verify edge cases (empty inputs, invalid values, or boundary conditions).`,
            `• Step 4 — Refactor for clarity so another student can understand your work in under 2 minutes.`,
            "Common Pitfall to Avoid: Skipping validation or rushing straight into complex abstractions before testing a minimal working example."
          ]
        },
        {
          heading: `Module ${modIndex + 1} (Part 3/3): Guided Exercise — ${modTitle}`,
          body: [
            `Practice Task for Module ${modIndex + 1} (${course.subject} — ${course.difficultyLevel}):`,
            `Create a small 15-minute demonstration focused on "${modTitle}". Document what worked well and note one question to ask your peer mentor.`,
            "Peer Session Discussion Prompts:",
            `• How would you explain ${modTitle} to a first-year student in three sentences?`,
            `• What is the most common bug or misunderstanding in ${modTitle}?`,
            `• How does ${modTitle} connect to the previous module in ${course.subject}?`,
            "Completion Check: Mark this module complete once you can reproduce the exercise without looking at notes."
          ]
        }
      ];

      parts.forEach((part) => {
        currentPage += 1;
        doc.addPage();
        drawHeaderBar(doc, course, currentPage);
        doc.fillColor("#4F46E5").font("Helvetica-Bold").fontSize(15)
          .text(part.heading, 50, 74, { width: doc.page.width - 100 });

        let textY = 122;
        part.body.forEach((paragraph) => {
          doc.fillColor("#1E293B").font("Helvetica").fontSize(11.5)
            .text(paragraph, 50, textY, { width: doc.page.width - 100, lineGap: 4 });
          textY = doc.y + 14;
        });

        doc.roundedRect(50, Math.max(textY + 10, 480), doc.page.width - 100, 110, 8)
          .fillAndStroke("#F8FAFC", "#CBD5E1");
        doc.fillColor("#0F766E").font("Helvetica-Bold").fontSize(11)
          .text("SkillSwap Study Tip", 68, Math.max(textY + 26, 496));
        doc.fillColor("#334155").font("Helvetica").fontSize(10.5)
          .text(
            `Teaching is the fastest way to learn. Try summarizing "${modTitle}" out loud during your next Google Meet skill exchange!`,
            68,
            Math.max(textY + 48, 518),
            { width: doc.page.width - 136, lineGap: 3 }
          );

        drawFooter(doc, course, currentPage);
      });
    });

    // Page 24: Capstone Mini-Project & Peer Swap Checklist
    currentPage += 1;
    doc.addPage();
    drawHeaderBar(doc, course, currentPage);
    doc.fillColor("#1E293B").font("Helvetica-Bold").fontSize(18)
      .text(`Capstone Mini-Project: ${course.subject}`, 50, 74);
    doc.font("Helvetica").fontSize(11.5).fillColor("#334155")
      .text(
        `Combine all 7 modules of ${course.title} into a practical mini-project you can showcase in your college portfolio or SkillSwap profile.`,
        50,
        112,
        { width: doc.page.width - 100, lineGap: 4 }
      )
      .text("Project Requirements:", 50, 175)
      .text(`1. Apply at least four core techniques from ${course.subject}.`, 65, 200)
      .text("2. Keep your project well-organized with clear comments and documentation.", 65, 224)
      .text("3. Demo your work to a peer on SkillSwap and ask for constructive feedback.", 65, 248)
      .text("4. Upload your summary notes to the SkillSwap Notes Library to help others.", 65, 272);
    drawFooter(doc, course, currentPage);

    // Page 25: Quick Reference & Self-Assessment Quiz
    currentPage += 1;
    doc.addPage();
    drawHeaderBar(doc, course, currentPage);
    doc.fillColor("#1E293B").font("Helvetica-Bold").fontSize(18)
      .text(`Self-Assessment Quiz & Next Steps (${course.subject})`, 50, 74);
    doc.font("Helvetica").fontSize(11.5).fillColor("#334155")
      .text("Test your understanding before moving to the next skill on your SkillSwap roadmap:", 50, 112)
      .text(`Q1. Explain the main purpose of ${course.modules[0]} in your own words.`, 60, 152)
      .text(`Q2. Describe one real-world use case for ${course.modules[2]}.`, 60, 186)
      .text(`Q3. How do you debug or verify errors when working with ${course.subject}?`, 60, 220)
      .text(`Q4. Compare two approaches covered in ${course.modules[4]}.`, 60, 254)
      .text(`Q5. What is your next learning goal after finishing ${course.subject}?`, 60, 288);

    doc.roundedRect(50, 355, doc.page.width - 100, 110, 8).fillAndStroke("#EEF2FF", "#C7D2FE");
    doc.fillColor("#4F46E5").font("Helvetica-Bold").fontSize(12)
      .text("Congratulations on completing this 25-page SkillSwap guide!", 68, 376);
    doc.fillColor("#1E293B").font("Helvetica").fontSize(11)
      .text(
        "Head back to SkillSwap, find a partner who wants to learn " + course.subject + ", and share what you learned!",
        68,
        404,
        { width: doc.page.width - 136, lineGap: 3 }
      );
    drawFooter(doc, course, currentPage);

    doc.end();
  });
}

async function generateAllPdfs() {
  const overwrite = process.argv.includes("--force");
  await fs.promises.mkdir(resourcesDir, { recursive: true });
  for (const course of OFFICIAL_RESOURCES) {
    const outPath = path.join(resourcesDir, course.filename);
    if (!overwrite && fs.existsSync(outPath)) {
      console.log(`Skipped existing ${course.filename} (pass --force to overwrite)`);
      continue;
    }
    await buildSingleCoursePdf(course);
    const stat = await fs.promises.stat(outPath);
    console.log(`Generated ${course.filename} (${stat.size} bytes, 25 pages)`);
  }
}

generateAllPdfs().catch((error) => {
  console.error("Failed to generate PDFs:", error.message);
  process.exitCode = 1;
});
