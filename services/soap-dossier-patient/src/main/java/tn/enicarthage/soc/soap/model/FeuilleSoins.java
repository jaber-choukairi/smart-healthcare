package tn.enicarthage.soc.soap.model;

import java.math.BigDecimal;

public record FeuilleSoins(
        String feuilleId,
        String patientId,
        String dateEmission,
        String codeActe,
        String libelle,
        String medecinId,
        BigDecimal montantTotal,
        int tauxRemboursement,
        BigDecimal montantRembourse,
        BigDecimal partPatient,
        String signature) {
}