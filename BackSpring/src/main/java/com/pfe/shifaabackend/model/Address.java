package com.pfe.shifaabackend.model;



import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Embeddable
@Data
public class Address {
    @Enumerated(EnumType.STRING)
    private State state;

    private String city;

    @Pattern(regexp = "^[1-9][0-9]{3}$", message = "Invalid postal code")
    private String postalCode;
}
