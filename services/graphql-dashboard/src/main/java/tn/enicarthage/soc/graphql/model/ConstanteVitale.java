package tn.enicarthage.soc.graphql.model;

public record ConstanteVitale(
        String horodatage,
        int frequenceCardiaque,
        int spo2,
        double temperature,
        int tensionSystolique,
        int tensionDiastolique) {
}