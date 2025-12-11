package com.pfe.shifaabackend.service;

import com.pfe.shifaabackend.model.Patient;
import com.pfe.shifaabackend.repository.PatientRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final PasswordEncoder passwordEncoder;

    public PatientService(PatientRepository patientRepository, PasswordEncoder passwordEncoder) {
        this.patientRepository = patientRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<Patient> getAllPatients() {
        return patientRepository.findAll();
    }

    public Patient getPatientById(Long id) {
        return patientRepository.findById(id).orElseThrow(() -> new PatientNotFoundException("Patient not found with ID: " + id));
    }


    public Patient createPatient(Patient patient) {
        return patientRepository.save(patient);
    }

    public Patient updatePatient(Long id, Patient updatedPatient) {
        Patient existingPatient = getPatientById(id);

        existingPatient.setFirstName(updatedPatient.getFirstName());
        existingPatient.setLastName(updatedPatient.getLastName());
        existingPatient.setBirthDate(updatedPatient.getBirthDate());
        existingPatient.setAddress(updatedPatient.getAddress());
        existingPatient.setGender(updatedPatient.getGender());
        existingPatient.setPhoneNumber(updatedPatient.getPhoneNumber());
        existingPatient.setBloodType(updatedPatient.getBloodType());
        existingPatient.setAllergies(updatedPatient.getAllergies());
        existingPatient.setChronicDiseases(updatedPatient.getChronicDiseases());

        if (updatedPatient.getProfileImage() != null && !updatedPatient.getProfileImage().isEmpty()) {
            existingPatient.setProfileImage(updatedPatient.getProfileImage());
        }

        return patientRepository.save(existingPatient);
    }


    public void updatePassword(Long id, String newPassword) {
        Patient patient = getPatientById(id);
        patient.setPassword(passwordEncoder.encode(newPassword));
        patientRepository.save(patient);
    }

    public void deletePatient(Long id) {
        patientRepository.deleteById(id);
    }
}
