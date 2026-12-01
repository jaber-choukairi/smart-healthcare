package tn.enicarthage.soc.graphql.model;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record FicheIntervention(
        String id,
        String creeLe,
        String patientId,
        AlerteInfo alerte,
        Couverture couverture,
        Urgence urgence,
        String statut,
        List<EtapeWorkflow> etapes) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record AlerteInfo(String id, String type, String gravite, String message, double valeurMesuree) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Couverture(boolean droitsOuverts, int tauxRemboursement, String regime, String motif) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Urgence(String rendezVousId, String medecinId, String date, String heure,
                          boolean ambulanceDeclenchee, String referenceAmbulance) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record EtapeWorkflow(int numero, String nom, String protocole, String statut,
                                long dureeMs, String detail) {
    }
}