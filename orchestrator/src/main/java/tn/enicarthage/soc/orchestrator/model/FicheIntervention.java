package tn.enicarthage.soc.orchestrator.model;

import java.util.List;

public record FicheIntervention(
        String id,
        String creeLe,
        String patientId,
        AlerteInfo alerte,
        CouvertureInfo couverture,
        UrgenceInfo urgence,
        String statut,
        List<EtapeWorkflow> etapes) {

    public record AlerteInfo(String id, String type, String gravite, String message,
                             double valeurMesuree, long horodatage) {
    }

    public record CouvertureInfo(boolean droitsOuverts, int tauxRemboursement, String regime, String motif) {
    }

    public record UrgenceInfo(String rendezVousId, String medecinId, String date, String heure,
                              boolean ambulanceDeclenchee, String referenceAmbulance) {
    }

    public record EtapeWorkflow(int numero, String nom, String protocole, String statut,
                                long dureeMs, String detail) {
    }
}