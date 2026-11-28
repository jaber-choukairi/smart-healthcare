package tn.enicarthage.soc.rest.model;

import java.time.LocalDate;
import java.util.List;

public record Ordonnance(
        String id,
        String patientId,
        LocalDate date,
        String medecinId,
        List<Medicament> medicaments) {

    public record Medicament(String nom, String posologie, String duree) {
    }
}