package com.pfe.shifaabackend.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDate;
import java.util.List;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "patients")
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    //@NotBlank(message = "First name is required")
    private String firstName;

    //@NotBlank(message = "Last name is required")
    private String lastName;

    @Email(message = "Invalid email format")
    @Column(unique = true)
    private String email;
    private String password;

    @Past(message = "Birth date must be in the past")
    private LocalDate birthDate;

    @Embedded
    private Address address;

    //@NotNull(message = "Gender is required")
    @Enumerated(EnumType.STRING)
    private Gender gender;

    @Pattern(regexp = "^[0-9]{8}$", message = "Invalid phone number")
    private String phoneNumber;

    @Enumerated(EnumType.STRING)
    private BloodType bloodType;

    // Store allergies as text (instead of enums)
    @ElementCollection
    @CollectionTable(name = "patient_allergies", joinColumns = @JoinColumn(name = "patient_id"))
    @Column(name = "allergy")
    private List<String> allergies;

    // Store chronic diseases as text (instead of enums)
    @ElementCollection
    @CollectionTable(name = "patient_chronic_diseases", joinColumns = @JoinColumn(name = "patient_id"))
    @Column(name = "chronic_disease")
    private List<String> chronicDiseases;

    @Column(nullable = true)
    private String profileImage;

    @Transient
    private boolean fullInfoComplete;
}
