package tn.enicarthage.soc.rest.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import tn.enicarthage.soc.rest.dto.ProfilUpdate;
import tn.enicarthage.soc.rest.model.Ordonnance;
import tn.enicarthage.soc.rest.model.Patient;
import tn.enicarthage.soc.rest.service.PatientService;

@RestController
@RequestMapping("/api/patients")
@Tag(name = "Patients", description = "Profil, coordonnées et ordonnances")
public class PatientController {

    private final PatientService service;

    public PatientController(PatientService service) {
        this.service = service;
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter le profil d'un patient")
    public Patient profil(@PathVariable String id) {
        return service.trouver(id);
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Mettre à jour les coordonnées (email, téléphone, adresse) : seuls les champs envoyés changent")
    public Patient mettreAJour(@PathVariable String id, @Valid @RequestBody ProfilUpdate maj) {
        return service.mettreAJourProfil(id, maj);
    }

    @GetMapping("/{id}/ordonnances")
    @Operation(summary = "Historique des prescriptions et ordonnances d'un patient")
    public List<Ordonnance> ordonnances(@PathVariable String id) {
        return service.ordonnances(id);
    }
}