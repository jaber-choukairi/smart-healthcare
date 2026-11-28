package tn.enicarthage.soc.rest.model;

import java.time.LocalDate;
import java.time.LocalTime;

public record RendezVous(
        String id,
        String patientId,
        String medecinId,
        LocalDate date,
        LocalTime heure,
        String motif,
        Statut statut,
        Type type) {

    public enum Statut { CONFIRME, ANNULE }

    public enum Type { CONSULTATION, URGENCE }

    public RendezVous avecCreneau(String medecinId, LocalDate date, LocalTime heure, String motif) {
        return new RendezVous(id, patientId, medecinId, date, heure, motif, statut, type);
    }

    public RendezVous annule() {
        return new RendezVous(id, patientId, medecinId, date, heure, motif, Statut.ANNULE, type);
    }
}