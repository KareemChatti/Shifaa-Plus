package com.pfe.shifaabackend.service;

import com.pfe.shifaabackend.model.Doctor;
import com.pfe.shifaabackend.model.Status;
import com.pfe.shifaabackend.repository.DoctorRepository;
import org.springframework.stereotype.Service;

@Service
public class AdminService {

    private final DoctorRepository doctorRepository;

    public AdminService(DoctorRepository doctorRepository) {
        this.doctorRepository = doctorRepository;
    }

    public Doctor approveDoctor(Long id) {
        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(() -> new DoctorNotFoundException("Doctor not found with ID: " + id));
        doctor.setStatus(Status.APPROVED);
        return doctorRepository.save(doctor);
    }

    public Doctor rejectDoctor(Long id) {
        Doctor doctor = doctorRepository.findById(id)
                .orElseThrow(() -> new DoctorNotFoundException("Doctor not found with ID: " + id));
        doctor.setStatus(Status.REJECTED);
        return doctorRepository.save(doctor);
    }
}

