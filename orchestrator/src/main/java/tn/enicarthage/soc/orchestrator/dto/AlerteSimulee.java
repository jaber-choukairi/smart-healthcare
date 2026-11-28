package tn.enicarthage.soc.orchestrator.dto;

import jakarta.validation.constraints.NotBlank;

// Tous les champs sauf patientId sont facultatifs (valeurs par défaut dans le contrôleur)
public record AlerteSimulee(
        @NotBlank String patientId,
        String type,
        String gravite,
        String message,
        Double valeurMesuree) {
}