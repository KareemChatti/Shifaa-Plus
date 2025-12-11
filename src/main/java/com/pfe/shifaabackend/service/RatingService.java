package com.pfe.shifaabackend.service;

import com.pfe.shifaabackend.model.Rating;
import com.pfe.shifaabackend.repository.RatingRepository;
import com.pfe.shifaabackend.model.Doctor;
import com.pfe.shifaabackend.model.Patient;
import com.pfe.shifaabackend.repository.DoctorRepository;
import com.pfe.shifaabackend.repository.PatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;

@Service
public class RatingService {
    @Autowired
    private RatingRepository ratingRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private PatientRepository patientRepository;

    public Rating addOrUpdateRating(Rating rating) {
        if (rating.getDoctor() == null || rating.getDoctor().getId() == null ||
                rating.getPatient() == null || rating.getPatient().getId() == null) {
            throw new IllegalArgumentException("Doctor ID and Patient ID cannot be null");
        }

        Doctor doctor = doctorRepository.findById(rating.getDoctor().getId()).orElse(null);
        Patient patient = patientRepository.findById(rating.getPatient().getId()).orElse(null);

        if (doctor == null || patient == null) {
            throw new IllegalArgumentException("Doctor or Patient not found");
        }

        rating.setDoctor(doctor);
        rating.setPatient(patient);

        Optional<Rating> existingRating = ratingRepository.findFirstByDoctorIdAndPatientIdOrderByCreatedAtDesc(rating.getDoctor().getId(), rating.getPatient().getId());

        if (existingRating.isPresent()) {
            Rating updatedRating = existingRating.get();
            updatedRating.setRating(rating.getRating());
            updatedRating.setFeedback(rating.getFeedback());
            return ratingRepository.save(updatedRating);
        } else {
            return ratingRepository.save(rating);
        }
    }

    public List<Rating> getDoctorRatings(Long doctorId) {
        return ratingRepository.findByDoctorIdOrderByRatingDesc(doctorId);
    }
    public Optional<Rating> getPatientRatingForDoctor(Long doctorId, Long patientId) {
        return ratingRepository.findByDoctorIdAndPatientId(doctorId, patientId);
    }

}

