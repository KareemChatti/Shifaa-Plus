package com.pfe.shifaabackend.controller;

import com.pfe.shifaabackend.model.Rating;
import com.pfe.shifaabackend.service.RatingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/ratings")
public class RatingController {

    @Autowired
    private RatingService ratingService;

    @PostMapping
    @PreAuthorize("hasRole('PATIENT') or hasRole('DOCTOR')")
    public ResponseEntity<Rating> createOrUpdateRating(@RequestBody Rating rating) {
        try {
            Rating savedRating = ratingService.addOrUpdateRating(rating);
            return ResponseEntity.status(HttpStatus.CREATED).body(savedRating);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(null);
        }
    }
    @GetMapping("/{doctorId}")
    public ResponseEntity<List<Rating>> getDoctorRatings(@PathVariable Long doctorId) {
        List<Rating> ratings = ratingService.getDoctorRatings(doctorId);
        return ResponseEntity.ok(ratings);
    }
    @GetMapping("/{doctorId}/patient/{patientId}")
    @PreAuthorize("hasRole('PATIENT') or hasRole('DOCTOR')")
    public ResponseEntity<Rating> getPatientRatingForDoctor(
            @PathVariable Long doctorId,
            @PathVariable Long patientId) {

        Optional<Rating> rating = ratingService.getPatientRatingForDoctor(doctorId, patientId);

        return rating.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

}
