package tn.enicarthage.soc.soap.model;

public record Patient(
        String id,
        String numCnam,
        String nom,
        String prenom,
        String regime,
        boolean droitsOuverts,
        String motifSuspension) {
}