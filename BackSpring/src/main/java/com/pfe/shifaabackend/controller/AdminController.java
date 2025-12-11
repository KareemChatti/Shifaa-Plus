package com.pfe.shifaabackend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pfe.shifaabackend.dto.AdminLoginRequest;
import com.pfe.shifaabackend.model.Admin;
import com.pfe.shifaabackend.model.Doctor;
import com.pfe.shifaabackend.model.Patient;
import com.pfe.shifaabackend.model.Status;
import com.pfe.shifaabackend.repository.AdminRepository;
import com.pfe.shifaabackend.repository.DoctorRepository;
import com.pfe.shifaabackend.security.JwtUtil;
import com.pfe.shifaabackend.service.AdminService;
import com.pfe.shifaabackend.service.DoctorService;
import com.pfe.shifaabackend.service.PatientService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final DoctorService doctorService;
    private final DoctorRepository doctorRepository;
    private final ObjectMapper objectMapper;
    private final AdminService adminService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final PatientService patientService;
    private final AdminRepository adminRepository;

    public AdminController(DoctorService doctorService,
                           DoctorRepository doctorRepository,
                           ObjectMapper objectMapper,
                           AdminService adminService,
                           PasswordEncoder passwordEncoder,
                           JwtUtil jwtUtil,
                           PatientService patientService,
                           AdminRepository adminRepository) {
        this.doctorService = doctorService;
        this.doctorRepository = doctorRepository;
        this.objectMapper = objectMapper;
        this.adminService = adminService;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.patientService = patientService;
        this.adminRepository = adminRepository;
    }

    @GetMapping("/doctors")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Doctor> getAllDoctors() {
        return doctorService.getAllDoctors();
    }

    @DeleteMapping("/{id}/doctors")
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteDoctor(@PathVariable Long id) {
        doctorService.deleteDoctor(id);
    }

    @GetMapping("/doctors/{id}/document")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<byte[]> getDocument(@PathVariable Long id) {
        Doctor doctor = doctorService.getDoctorByIdAnyStatus(id);

        if (doctor.getDocumentPdf() != null) {
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" + doctor.getDocumentPdfName() + "\"")
                    .body(doctor.getDocumentPdf());
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/doctors/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Doctor>> getPendingDoctors() {
        List<Doctor> pendingDoctors = doctorRepository.findByStatus(Status.PENDING);
        return ResponseEntity.ok(pendingDoctors);
    }

    @PutMapping("/doctors/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public Doctor approveDoctor(@PathVariable Long id) {
        return adminService.approveDoctor(id);
    }

    @PutMapping("/doctors/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public Doctor rejectDoctor(@PathVariable Long id) {
        return adminService.rejectDoctor(id);
    }

    @GetMapping("/patients")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Patient> getAllPatients() {
        return patientService.getAllPatients();
    }

    @DeleteMapping("/{id}/patients")
    @PreAuthorize("hasRole('ADMIN')")
    public void deletePatient(@PathVariable Long id) {
        patientService.deletePatient(id);
    }

    @PostMapping("/signin")
    public ResponseEntity<?> signin(@RequestBody AdminLoginRequest request) {
        Optional<Admin> optional = adminRepository.findByEmail(request.getEmail());
        if (optional.isEmpty()) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Email not found");
        }

        Admin admin = optional.get();
        if (!passwordEncoder.matches(request.getPassword(), admin.getPassword())) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid password");
        }

        String token = jwtUtil.generateToken(admin.getEmail(), "ADMIN");

        Map<String, Object> response = new HashMap<>();
        response.put("user", admin);
        response.put("token", token);

        return ResponseEntity.ok(response);
    }
}
