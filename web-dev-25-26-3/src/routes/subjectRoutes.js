const express = require("express");
const router = express.Router();
const AppDataSource = require("../config/database");

// TODO: Implement all CRUD operations for subjects
// Reference: Look at studentRoutes.js and universityRoutes.js for patterns

// POST / - Create a new subject
router.post("/", async (req, res) => {
  try {
    // TODO: Extract name, code, credits from req.body
    // TODO: Validate that name, code, and credits are provided
    // TODO: Check if code already exists (must be unique)
    // TODO: Create and save the subject
    // TODO: Return the created subject with 201 status
    // TODO: Handle errors appropriately

    const { name, code, credits } = req.body;

    if (!name || !code || !credits) {
      return res.status(400).json({ error: "Name, code and credits are required" });
    }

    const subjectRepo = AppDataSource.getRepository("Subject");

    const existing = await subjectRepo.findOne({
      where: { code },
    });

    if (existing) {
      return res.status(400).json({ error: "Subject code must be unique" });
    }

    const subject = subjectRepo.create({
      name,
      code,
      credits: parseInt(credits),
    });

    const savedSubject = await subjectRepo.save(subject);

    res.status(201).json(savedSubject);
  } catch (error) {
    // TODO: Return appropriate error response
    res.status(500).json({ error: error.message });
  }
});


// GET / - Get all subjects
router.get("/", async (req, res) => {
  try {
    // TODO: Get the Subject repository
    // TODO: Find all subjects (optionally with students relation)
    // TODO: Return the subjects array
    // TODO: Handle errors appropriately

    const subjectRepo = AppDataSource.getRepository("Subject");

    const subjects = await subjectRepo.find({
      relations: ["students"],
    });

    res.json(subjects);
  } catch (error) {
    // TODO: Return appropriate error response
    res.status(500).json({ error: error.message });
  }
});


// GET /:id - Get a subject by ID
router.get("/:id", async (req, res) => {
  try {
    // TODO: Parse the id from req.params.id
    // TODO: Get the Subject repository
    // TODO: Find the subject by id (with students relation)
    // TODO: If not found, return 404
    // TODO: Return the subject
    // TODO: Handle errors appropriately

    const subjectRepo = AppDataSource.getRepository("Subject");

    const subject = await subjectRepo.findOne({
      where: { id: parseInt(req.params.id) },
      relations: ["students"],
    });

    if (!subject) {
      return res.status(404).json({ error: "Subject not found" });
    }

    res.json(subject);
  } catch (error) {
    // TODO: Return appropriate error response
    res.status(500).json({ error: error.message });
  }
});

// PUT /:id - Update a subject
router.put("/:id", async (req, res) => {
  try {
    // TODO: Extract name, code, credits from req.body
    // TODO: Parse the id from req.params.id
    // TODO: Get the Subject repository
    // TODO: Find the subject by id
    // TODO: If not found, return 404
    // TODO: Update the fields if provided
    // TODO: If code is being updated, check for uniqueness
    // TODO: Save the updated subject
    // TODO: Return the updated subject
    // TODO: Handle errors appropriately

    const { name, code, credits } = req.body;
    const subjectRepo = AppDataSource.getRepository("Subject");

    const subject = await subjectRepo.findOne({
      where: { id: parseInt(req.params.id) },
    });

    if (!subject) {
      return res.status(404).json({ error: "Subject not found" });
    }

    if (code && code !== subject.code) {
      const existing = await subjectRepo.findOne({ where: { code } });
      if (existing) {
        return res.status(400).json({ error: "Subject code must be unique" });
      }
      subject.code = code;
    }

    if (name) subject.name = name;
    if (credits) subject.credits = parseInt(credits);

    const updatedSubject = await subjectRepo.save(subject);
    res.json(updatedSubject);
  } catch (error) {
    // TODO: Return appropriate error response
    res.status(500).json({ error: error.message });
  }
});


// DELETE /:id - Delete a subject
router.delete("/:id", async (req, res) => {
  try {
    // TODO: Parse the id from req.params.id
    // TODO: Get the Subject repository
    // TODO: Find the subject by id
    // TODO: If not found, return 404
    // TODO: Delete the subject
    // TODO: Return 204 status (no content)
    // TODO: Handle errors appropriately

    const subjectRepo = AppDataSource.getRepository("Subject");

    const subject = await subjectRepo.findOne({
      where: { id: parseInt(req.params.id) }
    });

    if (!subject) {
      return res.status(404).json({ error: "Subject not found" });
    }

    await subjectRepo.remove(subject);
    res.status(204).send();
  } catch (error) {
    // TODO: Return appropriate error response
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

