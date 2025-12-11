package com.pfe.shifaabackend.service;

import com.pfe.shifaabackend.model.Doctor;
import com.pfe.shifaabackend.model.State;
import com.pfe.shifaabackend.model.Status;
import com.pfe.shifaabackend.repository.DoctorRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final PasswordEncoder passwordEncoder;

    public DoctorService(DoctorRepository doctorRepository, PasswordEncoder passwordEncoder) {
        this.doctorRepository = doctorRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // Only returns APPROVED doctors
    public List<Doctor> getAllDoctors() {
        return doctorRepository.findByStatus(Status.APPROVED);
    }

    // Only returns an APPROVED doctor by ID
    public Doctor getDoctorById(Long id) {
        return doctorRepository.findByIdAndStatus(id, Status.APPROVED)
                .orElseThrow(() -> new DoctorNotFoundException("Doctor not found or not approved with ID: " + id));
    }

    // Returns any doctor by ID regardless of status - for internal/admin use
    public Doctor getDoctorByIdAnyStatus(Long id) {
        return doctorRepository.findById(id)
                .orElseThrow(() -> new DoctorNotFoundException("Doctor not found with ID: " + id));
    }

    public Doctor createDoctor(Doctor doctor) {
        return doctorRepository.save(doctor);
    }

    public Doctor updateDoctor(Long id, Doctor updatedDoctor) {
        // Use getDoctorByIdAnyStatus instead of getDoctorById to allow updating any doctor
        Doctor existingDoctor = getDoctorByIdAnyStatus(id);

        existingDoctor.setFirstName(updatedDoctor.getFirstName());
        existingDoctor.setLastName(updatedDoctor.getLastName());
        existingDoctor.setBirthDate(updatedDoctor.getBirthDate());
        existingDoctor.setAddress(updatedDoctor.getAddress());
        existingDoctor.setGender(updatedDoctor.getGender());
        existingDoctor.setPhoneNumber(updatedDoctor.getPhoneNumber());
        existingDoctor.setSpecialty(updatedDoctor.getSpecialty());
        existingDoctor.setYearsExperience(updatedDoctor.getYearsExperience());
        existingDoctor.setBio(updatedDoctor.getBio());

        if (updatedDoctor.getProfileImage() != null) {
            existingDoctor.setProfileImage(updatedDoctor.getProfileImage());
            existingDoctor.setProfileImageContentType(updatedDoctor.getProfileImageContentType());
        }

        // Handle PDF document update if provided
        if (updatedDoctor.getDocumentPdf() != null) {
            existingDoctor.setDocumentPdf(updatedDoctor.getDocumentPdf());
            existingDoctor.setDocumentPdfName(updatedDoctor.getDocumentPdfName());
        }

        return doctorRepository.save(existingDoctor);
    }
    public List<Doctor> searchDoctors(String name, String specialty, String state) {
        name = (name != null && !name.trim().isEmpty()) ? name : null;
        specialty = (specialty != null && !specialty.trim().isEmpty()) ? specialty : null;
        state = (state != null && !state.trim().isEmpty()) ? state : null;

        return doctorRepository.searchApprovedDoctors(name, specialty, state);
    }

    public void deleteDoctor(Long id) {
        doctorRepository.deleteById(id);
    }

    // Only returns APPROVED doctors by state
    public List<Doctor> getDoctorsByState(State state) {
        return doctorRepository.findByAddress_StateAndStatus(state, Status.APPROVED);
    }
    public void updatePassword(Long id, String newPassword) {
        Doctor doctor = getDoctorByIdAnyStatus(id);
        doctor.setPassword(passwordEncoder.encode(newPassword));
        doctorRepository.save(doctor);
    }
}