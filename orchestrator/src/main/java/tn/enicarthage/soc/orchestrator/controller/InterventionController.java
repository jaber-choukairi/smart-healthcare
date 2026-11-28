package tn.enicarthage.soc.orchestrator.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import jakarta.validation.Valid;
import tn.enicarthage.soc.orchestrator.dto.AlerteSimulee;
import tn.enicarthage.soc.orchestrator.model.FicheIntervention;
import tn.enicarthage.soc.orchestrator.workflow.InterventionRegistry;
import tn.enicarthage.soc.orchestrator.workflow.WorkflowAlerteMedicale;
import tn.enicarthage.soc.telemetrie.proto.Alerte;
import tn.enicarthage.soc.telemetrie.proto.Gravite;
import tn.enicarthage.soc.telemetrie.proto.TypeAlerte;

@RestController
@RequestMapping("/api")
public class InterventionController {

    private final InterventionRegistry registre;
    private final WorkflowAlerteMedicale workflow;

    public InterventionController(InterventionRegistry registre, WorkflowAlerteMedicale workflow) {
        this.registre = registre;
        this.workflow = workflow;
    }

    // Les fiches d'intervention, la plus récente en premier
    @GetMapping("/interventions")
    public List<FicheIntervention> lister() {
        return registre.lister();
    }

    @GetMapping("/interventions/{id}")
    public FicheIntervention consulter(@PathVariable String id) {
        return registre.trouver(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Intervention introuvable : " + id));
    }

    // Flux en direct des nouvelles fiches (Server-Sent Events), pour le client web
    @GetMapping(value = "/interventions/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter flux() {
        return registre.abonner();
    }

    // Simule une alerte (sans passer par gRPC) : utile pour tester et pour la démonstration
    @PostMapping("/workflow/alertes")
    public ResponseEntity<?> declencher(@Valid @RequestBody AlerteSimulee requete) {
        try {
            String type = valeurOuDefaut(requete.type(), "TACHYCARDIE").toUpperCase();
            String gravite = valeurOuDefaut(requete.gravite(), "CRITIQUE").toUpperCase();
            if (!gravite.startsWith("GRAVITE_")) {
                gravite = "GRAVITE_" + gravite;
            }

            Alerte alerte = Alerte.newBuilder()
                    .setId(UUID.randomUUID().toString())
                    .setPatientId(requete.patientId())
                    .setType(TypeAlerte.valueOf(type))
                    .setGravite(Gravite.valueOf(gravite))
                    .setMessage(valeurOuDefaut(requete.message(), "Alerte simulée"))
                    .setValeurMesuree(requete.valeurMesuree() != null ? requete.valeurMesuree() : 0)
                    .setHorodatage(System.currentTimeMillis())
                    .build();

            return ResponseEntity.ok(workflow.traiter(alerte));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(ProblemDetail.forStatusAndDetail(
                    HttpStatus.BAD_REQUEST,
                    "Type ou gravité invalide. Types : TACHYCARDIE, BRADYCARDIE, DETRESSE_RESPIRATOIRE, "
                            + "FIEVRE_ELEVEE, HYPERTENSION_SEVERE. Gravités : CRITIQUE, MODEREE."));
        }
    }

    private static String valeurOuDefaut(String valeur, String defaut) {
        return (valeur == null || valeur.isBlank()) ? defaut : valeur;
    }
}