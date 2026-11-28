package tn.enicarthage.soc.rest.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Tous les champs sont facultatifs : seuls ceux envoyés sont modifiés
public record ProfilUpdate(
        @Email String email,
        @Pattern(regexp = "^\\+?[0-9 ]{8,15}$", message = "format de téléphone invalide") String telephone,
        @Size(max = 200) String adresse) {
}