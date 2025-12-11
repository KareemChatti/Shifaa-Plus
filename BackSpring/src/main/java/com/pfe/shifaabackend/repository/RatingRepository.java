package com.pfe.shifaabackend.repository;

import com.pfe.shifaabackend.model.Rating;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RatingRepository extends JpaRepository<Rating, Long> {

    List<Rating> findByDoctorIdOrderByRatingDesc(Long doctorId);

    Optional<Rating> findByDoctorIdAndPatientId(Long doctorId, Long patientId);

    Optional<Rating> findFirstByDoctorIdAndPatientIdOrderByCreatedAtDesc(Long doctorId, Long patientId);
}
