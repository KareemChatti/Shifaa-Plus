package com.pfe.shifaabackend.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "doctors")
public class Doctor {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    //@NotBlank(message = "First name is required")
    private String firstName;

    //@NotBlank(message = "Last name is required")
    private String lastName;
    private String specialty;
    //@NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    @Column(unique = true)
    private String email;

    //@NotBlank(message = "Password is required")
    private String password;


    @Past(message = "Birth date must be in the past")
    private LocalDate birthDate;

    @Enumerated(EnumType.STRING)
    private Gender gender;

    @Pattern(regexp = "^[0-9]{8}$", message = "Invalid phone number")
    private String phoneNumber;

    //@NotBlank(message = "Specialty is required")
    @Transient
    private boolean isFullInfoComplete;


    private String yearsExperience;

    @Enumerated(EnumType.STRING)
    private Status status = Status.PENDING;


    @Lob
    @Column(length = 1000000)
    private byte[] profileImage;
    private String profileImageContentType;

    @Lob
    @Column(length = 5000000)
    private byte[] documentPdf;
    private String documentPdfName;

    @Embedded
    private Address address;

   @Column
    private String bio;

}
