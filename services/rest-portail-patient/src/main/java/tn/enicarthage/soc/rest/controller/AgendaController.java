package tn.enicarthage.soc.rest.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import tn.enicarthage.soc.rest.model.Creneau;
import tn.enicarthage.soc.rest.model.Medecin;
import tn.enicarthage.soc.rest.service.RendezVousService;

@RestController
@RequestMapping("/api")
@Tag(name = "Agenda", description = "Médecins et créneaux disponibles")
public class AgendaController {

    private final RendezVousService service;

    public AgendaController(RendezVousService service) {
        this.service = service;
    }

    @GetMapping("/medecins")
    @Operation(summary = "Lister les médecins")
    public List<Medecin> medecins() {
        return service.medecins();
    }

    @GetMapping("/creneaux")
    @Operation(summary = "Lister les créneaux disponibles d'un médecin pour une date (format yyyy-MM-dd)")
    public List<Creneau> creneaux(@RequestParam String medecinId,
                                  @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.creneauxDisponibles(medecinId, date);
    }
}