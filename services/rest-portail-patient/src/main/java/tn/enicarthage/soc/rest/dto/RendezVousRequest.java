package tn.enicarthage.soc.rest.dto;

import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RendezVousRequest(
        @NotBlank String patientId,
        @NotBlank String medecinId,
        @NotNull LocalDate date,
        @NotNull LocalTime heure,
        @Size(max = 200) String motif) {
}