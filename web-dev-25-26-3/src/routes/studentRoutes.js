const express = require("express");
const router = express.Router();
const AppDataSource = require("../config/database");
const { In } = require("typeorm");

router.post("/", async (req, res) => {
  try {
    const { facultyNumber, firstName, middleName, lastName, universityId, subjectIds } = req.body;

    if (!facultyNumber || !firstName || !lastName || !universityId) {
      return res.status(400).json({
        error: "Faculty number, first name, last name, and university ID are required",
      });
    }

    const universityRepo = AppDataSource.getRepository("University");
    const university = await universityRepo.findOne({
      where: { id: parseInt(universityId) },
    });

    if (!university) {
      return res.status(404).json({ error: "University not found" });
    }

    const studentRepo = AppDataSource.getRepository("Student");
    const subjectRepo = AppDataSource.getRepository("Subject");

    let subjects = [];
    if (Array.isArray(subjectIds) && subjectIds.length > 0) {
      const numericIds = subjectIds.map((id) => parseInt(id));
      subjects = await subjectRepo.findBy({ id: In(numericIds) });
    }

    const student = studentRepo.create({
      facultyNumber,
      firstName,
      middleName,
      lastName,
      university,
      subjects,
    });

    const savedStudent = await studentRepo.save(student);
    const result = await studentRepo.findOne({
      where: { id: savedStudent.id },
      relations: ["university", "subjects"],
    });

    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const studentRepo = AppDataSource.getRepository("Student");
    const students = await studentRepo.find({
      relations: ["university", "subjects"], // ← add subjects
    });

    res.json(students);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const studentRepo = AppDataSource.getRepository("Student");
    const student = await studentRepo.findOne({
      where: { id: parseInt(req.params.id) },
      relations: ["university", "subjects"], // ← add subjects
    });

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { facultyNumber, firstName, middleName, lastName, universityId, subjectIds } = req.body;
    const studentRepo = AppDataSource.getRepository("Student");
    const subjectRepo = AppDataSource.getRepository("Subject");

    const student = await studentRepo.findOne({
      where: { id: parseInt(req.params.id) },
      relations: ["university", "subjects"],
    });

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    if (facultyNumber) student.facultyNumber = facultyNumber;
    if (firstName) student.firstName = firstName;
    if (middleName !== undefined) student.middleName = middleName;
    if (lastName) student.lastName = lastName;

    if (universityId) {
      const universityRepo = AppDataSource.getRepository("University");
      const university = await universityRepo.findOne({
        where: { id: parseInt(universityId) },
      });

      if (!university) {
        return res.status(404).json({ error: "University not found" });
      }

      student.university = university;
    }

    if (Array.isArray(subjectIds)) {
      if (subjectIds.length > 0) {
        const numericIds = subjectIds.map((id) => parseInt(id));
        student.subjects = await subjectRepo.findBy({ id: In(numericIds) });
      } else {
        student.subjects = [];
      }
    }

    const updatedStudent = await studentRepo.save(student);
    const result = await studentRepo.findOne({
      where: { id: updatedStudent.id },
      relations: ["university", "subjects"],
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


router.delete("/:id", async (req, res) => {
  try {
    const studentRepo = AppDataSource.getRepository("Student");
    const student = await studentRepo.findOne({
      where: { id: parseInt(req.params.id) },
    });

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    await studentRepo.remove(student);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Enroll student in a subject
router.post("/:id/subjects", async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);
    const { subjectId } = req.body;

    if (!subjectId) {
      return res.status(400).json({ error: "subjectId is required" });
    }

    const studentRepo = AppDataSource.getRepository("Student");
    const subjectRepo = AppDataSource.getRepository("Subject");

    const student = await studentRepo.findOne({
      where: { id: studentId },
      relations: ["university", "subjects"],
    });

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    const subject = await subjectRepo.findOne({
      where: { id: parseInt(subjectId) },
    });

    if (!subject) {
      return res.status(404).json({ error: "Subject not found" });
    }

    const alreadyEnrolled = student.subjects?.some(s => s.id === subject.id);
    if (!alreadyEnrolled) {
      student.subjects = [...(student.subjects || []), subject];
    }

    const updatedStudent = await studentRepo.save(student);

    const result = await studentRepo.findOne({
      where: { id: updatedStudent.id },
      relations: ["university", "subjects"],
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Unenroll student from a subject
router.delete("/:id/subjects/:subjectId", async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);
    const subjectId = parseInt(req.params.subjectId);

    const studentRepo = AppDataSource.getRepository("Student");

    const student = await studentRepo.findOne({
      where: { id: studentId },
      relations: ["university", "subjects"],
    });

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    student.subjects = (student.subjects || []).filter(s => s.id !== subjectId);

    const updatedStudent = await studentRepo.save(student);

    const result = await studentRepo.findOne({
      where: { id: updatedStudent.id },
      relations: ["university", "subjects"],
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


module.exports = router;
