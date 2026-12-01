package tn.enicarthage.soc.graphql.model;

import java.util.List;

public record PatientClinique(
        String id,
        String nom,
        String prenom,
        int age,
        String service,
        String pathologie,
        NiveauRisque niveauRisque,
        List<ConstanteVitale> constantes,
        List<Medicament> traitementEnCours) {
}