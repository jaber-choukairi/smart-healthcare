package tn.enicarthage.soc.graphql.model;

// Correspond à l'input GraphQL "PatientFilter" ; un critère absent vaut null
public record PatientFilter(String service, String pathologie, NiveauRisque niveauRisque) {
}