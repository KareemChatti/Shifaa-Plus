package com.pfe.shifaabackend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pfe.shifaabackend.dto.LoginRequest;
import com.pfe.shifaabackend.dto.PasswordResetRequest;
import com.pfe.shifaabackend.dto.SignupRequest;
import com.pfe.shifaabackend.model.Address;
import com.pfe.shifaabackend.model.Doctor;
import com.pfe.shifaabackend.model.State;
import com.pfe.shifaabackend.model.Status;
import com.pfe.shifaabackend.repository.DoctorRepository;
import com.pfe.shifaabackend.security.JwtUtil;
import com.pfe.shifaabackend.service.DoctorService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.*;


@RestController
@RequestMapping("/api/doctors")
public class DoctorController {

    private final DoctorService doctorService;
    private final DoctorRepository doctorRepository;
    private final ObjectMapper objectMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public DoctorController(DoctorService doctorService, DoctorRepository doctorRepository,
                            ObjectMapper objectMapper, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.doctorService = doctorService;
        this.doctorRepository = doctorRepository;
        this.objectMapper = objectMapper;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }


    //public
    @GetMapping
    public List<Doctor> getAllDoctors() {
        return doctorService.getAllDoctors();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('PATIENT') or hasRole('DOCTOR')")
    public Doctor getDoctorById(@PathVariable Long id) {
        return doctorService.getDoctorById(id);
    }

    @PostMapping
    public Doctor createDoctor(@Valid @RequestBody Doctor doctor) {
        return doctorService.createDoctor(doctor);
    }

    @PostMapping(value = "/with-files", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('DOCTOR')")
    public Doctor createDoctorWithFiles(
            @RequestPart("doctorData") String doctorJson,
            @RequestPart(value = "profileImage", required = false) MultipartFile profileImage,
            @RequestPart(value = "documentPdf", required = false) MultipartFile documentPdf) throws IOException {

        Doctor doctor = objectMapper.readValue(doctorJson, Doctor.class);

        if (profileImage != null && !profileImage.isEmpty()) {
            doctor.setProfileImage(profileImage.getBytes());
            doctor.setProfileImageContentType(profileImage.getContentType());
        }

        if (documentPdf != null && !documentPdf.isEmpty()) {
            doctor.setDocumentPdf(documentPdf.getBytes());
            doctor.setDocumentPdfName(documentPdf.getOriginalFilename());
        }

        return doctorService.createDoctor(doctor);
    }

    @PutMapping("/{id}/profile-image")
    public Doctor updateProfileImage(@PathVariable Long id, @RequestParam("file") MultipartFile file) throws IOException {
        Doctor doctor = doctorService.getDoctorByIdAnyStatus(id);

        if (!file.isEmpty()) {
            doctor.setProfileImage(file.getBytes());
            doctor.setProfileImageContentType(file.getContentType());
        }

        return doctorService.updateDoctor(id, doctor);
    }

    @PutMapping("/{id}/document")
    @PreAuthorize("hasRole('DOCTOR')")
    public Doctor updateDocument(@PathVariable Long id, @RequestParam("file") MultipartFile file) throws IOException {
        Doctor doctor = doctorService.getDoctorByIdAnyStatus(id);

        if (!file.isEmpty()) {
            doctor.setDocumentPdf(file.getBytes());
            doctor.setDocumentPdfName(file.getOriginalFilename());
        }

        return doctorService.updateDoctor(id, doctor);
    }

    @GetMapping("/{id}/profile-image")
    public ResponseEntity<byte[]> getProfileImage(@PathVariable Long id) {
        Doctor doctor = doctorService.getDoctorByIdAnyStatus(id);

        if (doctor.getProfileImage() != null) {
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(
                            doctor.getProfileImageContentType() != null ?
                                    doctor.getProfileImageContentType() : "image/jpeg"))
                    .body(doctor.getProfileImage());
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/{id}/document")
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

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('DOCTOR')")
    public Doctor updateDoctor(@PathVariable Long id, @Valid @RequestBody Doctor updatedDoctor) {
        return doctorService.updateDoctor(id, updatedDoctor);
    }
    //public
    @GetMapping("/search")
    public List<Doctor> searchDoctors(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String specialty,
            @RequestParam(required = false) String state) {
        return doctorService.searchDoctors(name, specialty, state);
    }
    //public
    @GetMapping("/by-state")
    public ResponseEntity<List<Doctor>> getDoctorsByState(@RequestParam("state") State state) {
        List<Doctor> doctors = doctorService.getDoctorsByState(state);
        return ResponseEntity.ok(doctors);
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody @Valid SignupRequest request) {
        if (doctorRepository.existsByEmail(request.getEmail())) {
            return ResponseEntity.badRequest().body("Email already in use");
        }

        Doctor doctor = new Doctor();
        doctor.setEmail(request.getEmail());
        doctor.setPassword(passwordEncoder.encode(request.getPassword()));
        doctor.setStatus(Status.PENDING);

        Doctor savedDoctor = doctorRepository.save(doctor);


        String token = jwtUtil.generateToken(savedDoctor.getEmail(), "DOCTOR");

        Map<String, Object> response = new HashMap<>();
        response.put("user", savedDoctor);
        response.put("status", savedDoctor.getStatus().name());
        response.put("token", token);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/signin")
    public ResponseEntity<?> signin(@RequestBody LoginRequest loginRequest) {
        Optional<Doctor> optionalDoctor = doctorRepository.findByEmail(loginRequest.getEmail());
        if (optionalDoctor.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Email not found");
        }

        Doctor doctor = optionalDoctor.get();
        if (!passwordEncoder.matches(loginRequest.getPassword(), doctor.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid password");
        }

        boolean isFullInfoComplete = checkIfFullInfoComplete(doctor);
        doctor.setFullInfoComplete(isFullInfoComplete);

        Map<String, Object> response = new HashMap<>();
        response.put("user", doctor);
        response.put("status", doctor.getStatus().name());
        response.put("fullInfoComplete", isFullInfoComplete);

        if ("APPROVED".equals(doctor.getStatus().name())) {
            String token = jwtUtil.generateToken(doctor.getEmail(), "DOCTOR");
            response.put("token", token);
        }

        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/resetPassword")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> resetPassword(@PathVariable Long id, @Valid @RequestBody PasswordResetRequest request) {
        Doctor doctor = doctorService.getDoctorByIdAnyStatus(id);

        if (!passwordEncoder.matches(request.getCurrentPassword(), doctor.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Current password is incorrect");
        }

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            return ResponseEntity.badRequest()
                    .body("New password and confirmation do not match");
        }

        doctorService.updatePassword(id, request.getNewPassword());
        return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "Password updated"
        ));
    }
    private boolean checkIfFullInfoComplete(Doctor doctor) {
        Address address = doctor.getAddress();

        return doctor.getFirstName() != null && !doctor.getFirstName().isBlank() &&
                doctor.getLastName() != null && !doctor.getLastName().isBlank() &&
                doctor.getSpecialty() != null && !doctor.getSpecialty().isBlank() &&
                doctor.getBirthDate() != null &&
                doctor.getGender() != null &&
                doctor.getPhoneNumber() != null && doctor.getPhoneNumber().matches("^[0-9]{8}$") &&
                doctor.getYearsExperience() != null && !doctor.getYearsExperience().isBlank() &&
                doctor.getProfileImage() != null &&
                doctor.getProfileImageContentType() != null && !doctor.getProfileImageContentType().isBlank() &&
                doctor.getDocumentPdf() != null &&
                doctor.getDocumentPdfName() != null && !doctor.getDocumentPdfName().isBlank() &&
                address != null &&
                address.getState() != null &&
                address.getCity() != null && !address.getCity().isBlank() &&
                address.getPostalCode() != null && address.getPostalCode().matches("^[1-9][0-9]{3}$");
    }
}
