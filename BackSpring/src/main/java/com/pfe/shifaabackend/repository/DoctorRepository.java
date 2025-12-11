package com.pfe.shifaabackend.repository;

import com.pfe.shifaabackend.model.Doctor;
import com.pfe.shifaabackend.model.State;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.data.jpa.repository.JpaRepository;

import com.pfe.shifaabackend.model.Address;
import com.pfe.shifaabackend.model.Status;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {

    List<Doctor> findByStatus(Status status);
    List<Doctor> findByAddress_StateAndStatus(State state, Status status);
    @Query("SELECT d FROM Doctor d WHERE " +
            "(:name IS NOT NULL AND (LOWER(d.firstName) LIKE LOWER(CONCAT('%', :name, '%')) OR LOWER(d.lastName) LIKE LOWER(CONCAT('%', :name, '%')))) " +
            "OR (:specialty IS NOT NULL AND LOWER(d.specialty) LIKE LOWER(CONCAT('%', :specialty, '%'))) " +
            "OR (:state IS NOT NULL AND LOWER(d.address.state) LIKE LOWER(CONCAT('%', :state, '%')))")

    List<Doctor> searchDoctors(
            @Param("name") String name,
            @Param("specialty") String specialty,
            @Param("state") String state
    );
    // Add a method to search only APPROVED doctors
    @Query("SELECT d FROM Doctor d WHERE d.status = 'APPROVED' AND (" +
            "(:name IS NOT NULL AND (LOWER(d.firstName) LIKE LOWER(CONCAT('%', :name, '%')) OR LOWER(d.lastName) LIKE LOWER(CONCAT('%', :name, '%')))) " +
            "OR (:specialty IS NOT NULL AND LOWER(d.specialty) LIKE LOWER(CONCAT('%', :specialty, '%'))) " +
            "OR (:state IS NOT NULL AND LOWER(d.address.state) LIKE LOWER(CONCAT('%', :state, '%'))))")
    List<Doctor> searchApprovedDoctors(
            @Param("name") String name,
            @Param("specialty") String specialty,
            @Param("state") String state
    );
    List<Doctor> findByAddress_State(State state);
    Optional<Doctor> findByIdAndStatus(Long id, Status status);
    boolean existsByEmail(String email);
    Optional<Doctor> findByEmail(String email);


}
