package tn.enicarthage.soc.rest.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import tn.enicarthage.soc.rest.dto.RendezVousRequest;
import tn.enicarthage.soc.rest.dto.RendezVousUpdate;
import tn.enicarthage.soc.rest.model.RendezVous;
import tn.enicarthage.soc.rest.service.RendezVousService;

@RestController
@RequestMapping("/api/rendez-vous")
@Tag(name = "Rendez-vous", description = "CRUD des rendez-vous médicaux")
public class RendezVousController {

    private final RendezVousService service;

    public RendezVousController(RendezVousService service) {
        this.service = service;
    }

    @PostMapping
    @Operation(summary = "Prendre un rendez-vous")
    public ResponseEntity<RendezVous> creer(@Valid @RequestBody RendezVousRequest requete) {
        RendezVous rdv = service.creer(requete);
        return ResponseEntity.created(URI.create("/api/rendez-vous/" + rdv.id())).body(rdv);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter un rendez-vous")
    public RendezVous consulter(@PathVariable String id) {
        return service.trouver(id);
    }

    @GetMapping
    @Operation(summary = "Lister les rendez-vous (filtres facultatifs : patient, médecin, statut)")
    public List<RendezVous> lister(@RequestParam(required = false) String patientId,
                                   @RequestParam(required = false) String medecinId,
                                   @RequestParam(required = false) RendezVous.Statut statut) {
        return service.lister(patientId, medecinId, statut);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier un rendez-vous (médecin, date, heure, motif)")
    public RendezVous modifier(@PathVariable String id, @Valid @RequestBody RendezVousUpdate maj) {
        return service.modifier(id, maj);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Annuler un rendez-vous (statut ANNULE, le créneau est libéré)")
    public void annuler(@PathVariable String id) {
        service.annuler(id);
    }
}