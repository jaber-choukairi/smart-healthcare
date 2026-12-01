package tn.enicarthage.soc.graphql.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// Le service REST renvoie le profil complet ; on ne garde que les coordonnées
@JsonIgnoreProperties(ignoreUnknown = true)
public record Contact(String email, String telephone, String adresse) {
}