package tn.enicarthage.soc.rest.dto;

import jakarta.validation.constraints.NotBlank;

public record UrgenceRequest(
        @NotBlank String patientId,
        @NotBlank String motif,
        boolean ambulance) {
}