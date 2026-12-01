package tn.enicarthage.soc.graphql.model;

import java.util.List;

public record Statistiques(int totalPatients, List<CompteService> parService, List<CompteRisque> parRisque) {

    public record CompteService(String service, int nombre) {
    }

    public record CompteRisque(NiveauRisque niveauRisque, int nombre) {
    }
}