package tn.enicarthage.soc.rest.controller;

import java.net.URI;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import tn.enicarthage.soc.rest.dto.UrgenceRequest;
import tn.enicarthage.soc.rest.dto.UrgenceResponse;
import tn.enicarthage.soc.rest.service.RendezVousService;

@RestController
@RequestMapping("/api/urgences")
@Tag(name = "Urgences", description = "Réservation d'urgence et ambulance")
public class UrgenceController {

    private final RendezVousService service;

    public UrgenceController(RendezVousService service) {
        this.service = service;
    }

    @PostMapping
    @Operation(summary = "Réserver un créneau d'urgence et, si demandé, déclencher une ambulance")
    public ResponseEntity<UrgenceResponse> declencher(@Valid @RequestBody UrgenceRequest requete) {
        UrgenceResponse reponse = service.declencherUrgence(requete);
        return ResponseEntity
                .created(URI.create("/api/rendez-vous/" + reponse.rendezVous().id()))
                .body(reponse);
    }
}