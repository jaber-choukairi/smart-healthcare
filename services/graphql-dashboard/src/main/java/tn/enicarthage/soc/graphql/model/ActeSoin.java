package tn.enicarthage.soc.graphql.model;

public record ActeSoin(
        String feuilleId,
        String dateEmission,
        String codeActe,
        String libelle,
        String medecinId,
        double montantTotal,
        int tauxRemboursement,
        double montantRembourse) {
}