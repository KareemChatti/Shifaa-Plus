package com.pfe.shifaabackend.controller;

import com.pfe.shifaabackend.dto.PasswordResetRequest;
import com.pfe.shifaabackend.dto.PatientLoginRequest;
import com.pfe.shifaabackend.dto.PatientSignupRequest;
import com.pfe.shifaabackend.model.Address;
import com.pfe.shifaabackend.model.Patient;
import com.pfe.shifaabackend.repository.PatientRepository;
import com.pfe.shifaabackend.security.JwtUtil;
import com.pfe.shifaabackend.service.PatientNotFoundException;
import com.pfe.shifaabackend.service.PatientService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;


@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientService patientService;
    private final PatientRepository patientRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Value("${upload.dir}")
    private String uploadDir;

    public PatientController(PatientService patientService, PatientRepository patientRepository,
                             PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.patientService = patientService;
        this.patientRepository = patientRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }
    @GetMapping("/patients")
    @PreAuthorize("hasRole('PATIENT')")
    public List<Patient> getAllPatients() {
        return patientService.getAllPatients();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('PATIENT') or hasRole('DOCTOR') or hasRole('SYSTEM')")
    public Patient getPatientById(@PathVariable Long id) {
        return patientService.getPatientById(id);
    }

    @PostMapping
    public Patient createPatient(@Valid @RequestBody Patient patient) {
        return patientService.createPatient(patient);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('PATIENT')")
    public Patient updatePatient(@PathVariable Long id, @Valid @RequestBody Patient updatedPatient) {
        return patientService.updatePatient(id, updatedPatient);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('PATIENT')")
    public void deletePatient(@PathVariable Long id) {
        patientService.deletePatient(id);
    }

    @PostMapping("/{id}/uploadProfileImage")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<Map<String, String>> uploadProfileImage(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file) throws IOException {

        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "No file uploaded"));
        }

        String fileName = StringUtils.cleanPath(file.getOriginalFilename());
        Path path = Paths.get(uploadDir, fileName);
        Files.createDirectories(path.getParent());
        Files.copy(file.getInputStream(), path);

        Patient patient = patientRepository.findById(id).orElse(null);
        if (patient == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Patient not found"));
        }

        patient.setProfileImage(path.toString());
        patientRepository.save(patient);

        return ResponseEntity.ok(Map.of("message", "Profile image uploaded successfully"));
    }

    @PutMapping("/{id}/updateProfileImage")
    public ResponseEntity<Map<String, String>> updateProfileImage(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file) throws IOException {

        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", "No file uploaded"));
        }

        String fileName = StringUtils.cleanPath(file.getOriginalFilename());
        Path path = Paths.get(uploadDir, fileName);
        Files.createDirectories(path.getParent());
        Files.copy(file.getInputStream(), path);

        Patient patient = patientRepository.findById(id).orElse(null);
        if (patient == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Patient not found"));
        }

        patient.setProfileImage(path.toString());
        patientRepository.save(patient);

        return ResponseEntity.ok(Map.of("message", "Profile image updated successfully"));
    }

    @GetMapping("/{id}/profileImage")
    public ResponseEntity<byte[]> getProfileImage(@PathVariable Long id) throws IOException {
        Patient patient = patientRepository.findById(id).orElse(null);
        if (patient == null || patient.getProfileImage() == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
        }

        Path path = Paths.get(patient.getProfileImage());
        byte[] imageBytes = Files.readAllBytes(path);

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .body(imageBytes);
    }

    //public
    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody @Valid PatientSignupRequest request) {
        if (patientRepository.existsByEmail(request.getEmail())) {
            return ResponseEntity
                    .badRequest()
                    .body("Email already in use");
        }

        Patient patient = new Patient();
        patient.setEmail(request.getEmail());
        patient.setPassword(passwordEncoder.encode(request.getPassword()));
        Patient saved = patientRepository.save(patient);

        String token = jwtUtil.generateToken(saved.getEmail(), "PATIENT");

        Map<String, Object> response = new HashMap<>();
        response.put("user", saved);
        response.put("token", token);

        return ResponseEntity.ok(response);
    }

    //public
    @PostMapping("/signin")
    public ResponseEntity<?> signin(@RequestBody PatientLoginRequest request) {
        Optional<Patient> optional = patientRepository.findByEmail(request.getEmail());
        if (optional.isEmpty()) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Email not found");
        }

        Patient patient = optional.get();
        if (!passwordEncoder.matches(request.getPassword(), patient.getPassword())) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid password");
        }

        boolean fullInfoComplete = checkIfFullInfoComplete(patient);
        patient.setFullInfoComplete(fullInfoComplete);

        String token = jwtUtil.generateToken(patient.getEmail(), "PATIENT");

        Map<String, Object> response = new HashMap<>();
        response.put("user", patient);
        response.put("token", token);

        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/resetPassword")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<?> resetPassword(@PathVariable Long id, @Valid @RequestBody PasswordResetRequest request) {
        Patient patient = patientRepository.findById(id)
                .orElseThrow(() -> new PatientNotFoundException("Patient not found"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), patient.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Current password is incorrect");
        }

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            return ResponseEntity.badRequest()
                    .body("New password and confirmation do not match");
        }

        patientService.updatePassword(id, request.getNewPassword());

        return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "Password updated"
        ));
    }


    private boolean checkIfFullInfoComplete(Patient p) {
        Address a = p.getAddress();
        return p.getFirstName() != null && !p.getFirstName().isBlank()
                && p.getLastName() != null && !p.getLastName().isBlank()
                && p.getBirthDate() != null
                && p.getGender() != null
                && p.getPhoneNumber() != null && p.getPhoneNumber().matches("^[0-9]{8}$")
                && p.getBloodType() != null
                && a != null && a.getState() != null
                && a.getCity() != null && !a.getCity().isBlank()
                && a.getPostalCode() != null && a.getPostalCode().matches("^[1-9][0-9]{3}$");
    }
}
