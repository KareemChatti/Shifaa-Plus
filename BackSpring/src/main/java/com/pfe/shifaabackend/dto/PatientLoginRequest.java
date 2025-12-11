package com.pfe.shifaabackend.dto;

import lombok.Data;

@Data
public class PatientLoginRequest {
    private String email;
    private String password;
}
