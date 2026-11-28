package tn.enicarthage.soc.rest.model;

import java.time.LocalDate;

public record Patient(
        String id,
        String nom,
        String prenom,
        LocalDate dateNaissance,
        String email,
        String telephone,
        String adresse) {

    public Patient avecContact(String email, String telephone, String adresse) {
        return new Patient(id, nom, prenom, dateNaissance, email, telephone, adresse);
    }
}