import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormsModule } from '@angular/forms';
import { ApiService, Student, University, Subject } from '../services/api.service';


@Component({
  selector: 'app-students',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    InputTextModule,
    ButtonModule,
    MessageModule,
    ReactiveFormsModule,
    TableModule,
    SelectModule,
    FormsModule, 
    MultiSelectModule
  ],
  templateUrl: './students.component.html',
  styleUrl: './students.component.scss',
})
export class StudentsComponent implements OnInit {
  registrationForm: FormGroup;
  students: Student[] = [];
  universities: Array<{ label: string; value: number }> = [];
  loading = false;
  error: string | null = null;
  editingStudent: Student | null = null;

  subjects: Subject[] = [];
  selectedStudent: Student | null = null;
  selectedSubjectId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService
  ) {
    this.registrationForm = this.fb.group({
      facultyNumber: ['', [Validators.required, Validators.minLength(1)]],
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      middleName: [''],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      universityId: ['', [Validators.required]],
      subjects: [[]],  // ← add this
    });
  }

  ngOnInit() {
    this.loadStudents();
    this.loadUniversities();
    this.loadSubjects(); 
  }

  loadStudents() {
    this.loading = true;
    this.error = null;
    this.apiService.getStudents().subscribe({
      next: (students) => {
        this.students = students;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load students: ' + (err.error?.error || err.message);
        this.loading = false;
        console.error('Error loading students:', err);
      }
    });
  }

  loadUniversities() {
    this.apiService.getUniversities().subscribe({
      next: (universities) => {
        this.universities = universities.map(u => ({
          label: `${u.name} (${u.location})`,
          value: u.id
        }));
      },
      error: (err) => {
        this.error = 'Failed to load universities: ' + (err.error?.error || err.message);
        console.error('Error loading universities:', err);
      }
    });
  }

  loadSubjects() {
    this.apiService.getSubjects().subscribe({
      next: (subjects) => {
        this.subjects = subjects;
      },
      error: (err) => {
        console.error('Failed to load subjects:', err);
      }
    });
  }

  //Helper to display subjects for a student in the table
  getStudentSubjectsDisplay(student: Student): string {
    if (!student.subjects || student.subjects.length === 0) {
      return '-';
    }
    return student.subjects.map(s => s.name).join(', ');
  }

  startEnroll(student: Student) {
    this.selectedStudent = student;
    this.selectedSubjectId = null;
  }

  cancelEnroll() {
    this.selectedStudent = null;
    this.selectedSubjectId = null;
  }

  enrollSelectedSubject() {
    if (!this.selectedStudent?.id || this.selectedSubjectId == null) return;

    this.apiService.enrollStudentInSubject(this.selectedStudent.id, this.selectedSubjectId).subscribe({
      next: (updatedStudent) => {
        const index = this.students.findIndex(s => s.id === updatedStudent.id);
        if (index !== -1) {
          this.students[index] = updatedStudent;
        }
        this.cancelEnroll();
      },
      error: (err) => {
        console.error('Failed to enroll student in subject:', err);
      }
    });
  }

  unenrollStudentFromSubject(student: Student, subject: Subject) {
    if (!student.id || !subject.id) return;

    this.apiService.unenrollStudentFromSubject(student.id, subject.id).subscribe({
      next: (updatedStudent) => {
        const index = this.students.findIndex(s => s.id === updatedStudent.id);
        if (index !== -1) {
          this.students[index] = updatedStudent;
        }
      },
      error: (err) => {
        console.error('Failed to unenroll student from subject:', err);
      }
    });
  }
  

  onSubmit() {
    if (this.registrationForm.valid) {
      this.loading = true;
      this.error = null;
      const formValue = this.registrationForm.value;
      const selectedSubjects: Subject[] = formValue.subjects || [];
  
      const studentData: any = {
        facultyNumber: formValue.facultyNumber,
        firstName: formValue.firstName,
        middleName: formValue.middleName || undefined,
        lastName: formValue.lastName,
        universityId: formValue.universityId,
        subjectIds: selectedSubjects.map(s => s.id)  // ← send ids only
      };
  
      if (this.editingStudent?.id) {
        this.apiService.updateStudent(this.editingStudent.id, studentData).subscribe({
          next: (updatedStudent) => {
            const index = this.students.findIndex(s => s.id === updatedStudent.id);
            if (index !== -1) {
              this.students[index] = updatedStudent;
            }
            this.cancelEdit();
            this.loading = false;
          },
          error: (err) => {
            this.error = 'Failed to update student: ' + (err.error?.error || err.message);
            this.loading = false;
            console.error('Error updating student:', err);
          }
        });
      } else {
        this.apiService.createStudent(studentData).subscribe({
          next: (student) => {
            this.students.push(student);
            this.registrationForm.reset();
            this.loading = false;
          },
          error: (err) => {
            this.error = 'Failed to create student: ' + (err.error?.error || err.message);
            this.loading = false;
            console.error('Error creating student:', err);
          }
        });
      }
    } else {
      this.registrationForm.markAllAsTouched();
    }
  }  

  editStudent(student: Student) {
    this.editingStudent = student;
    this.registrationForm.patchValue({
      facultyNumber: student.facultyNumber,
      firstName: student.firstName,
      middleName: student.middleName || '',
      lastName: student.lastName,
      universityId: student.universityId || student.university?.id,
      subjects: student.subjects || []  // ← prefill
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  

  cancelEdit() {
    this.editingStudent = null;
    this.registrationForm.reset();
  }

  deleteStudent(student: Student) {
    if (!student.id) return;
    
    if (confirm(`Are you sure you want to delete ${student.firstName} ${student.lastName}?`)) {
      this.loading = true;
      this.error = null;
      this.apiService.deleteStudent(student.id).subscribe({
        next: () => {
          this.students = this.students.filter(s => s.id !== student.id);
          this.loading = false;
        },
        error: (err) => {
          this.error = 'Failed to delete student: ' + (err.error?.error || err.message);
          this.loading = false;
          console.error('Error deleting student:', err);
        }
      });
    }
  }

  getFieldError(fieldName: string): string {
    const field = this.registrationForm.get(fieldName);
    if (field?.touched && field?.invalid) {
      if (field.errors?.['required']) {
        return 'This field is required';
      }
      if (field.errors?.['minlength']) {
        return 'Minimum length is 2 characters';
      }
    }
    return '';
  }

  getUniversityName(student: Student): string {
    return student.university?.name || 'N/A';
  }

  getSubjectNames(student: any): string {
    if (!student.subjects || student.subjects.length === 0) {
      return '-';
    }
    return student.subjects.map((s: any) => s.name).join(', ');
  }
  
  
}

