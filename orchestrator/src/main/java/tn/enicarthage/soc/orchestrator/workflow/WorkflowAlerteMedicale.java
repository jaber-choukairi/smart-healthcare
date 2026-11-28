package tn.enicarthage.soc.orchestrator.workflow;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import tn.enicarthage.soc.orchestrator.client.RestPortailClient;
import tn.enicarthage.soc.orchestrator.client.RestPortailClient.RendezVousDto;
import tn.enicarthage.soc.orchestrator.client.RestPortailClient.UrgenceReponse;
import tn.enicarthage.soc.orchestrator.client.SoapDossierClient;
import tn.enicarthage.soc.orchestrator.client.SoapDossierClient.Couverture;
import tn.enicarthage.soc.orchestrator.config.AnnuaireProperties;
import tn.enicarthage.soc.orchestrator.model.FicheIntervention;
import tn.enicarthage.soc.orchestrator.model.FicheIntervention.AlerteInfo;
import tn.enicarthage.soc.orchestrator.model.FicheIntervention.CouvertureInfo;
import tn.enicarthage.soc.orchestrator.model.FicheIntervention.EtapeWorkflow;
import tn.enicarthage.soc.orchestrator.model.FicheIntervention.UrgenceInfo;
import tn.enicarthage.soc.telemetrie.proto.Alerte;
import tn.enicarthage.soc.telemetrie.proto.Gravite;

@Service
public class WorkflowAlerteMedicale {

    private static final Logger log = LoggerFactory.getLogger(WorkflowAlerteMedicale.class);
    private static final String CODE_ACTE_URGENCE = "URG";

    private final SoapDossierClient soap;
    private final RestPortailClient rest;
    private final InterventionRegistry registre;
    private final AnnuaireProperties annuaire;
    private final int delaiAntiDoublon;

    private final Map<String, Instant> derniersTraitements = new ConcurrentHashMap<>();
    private final AtomicInteger compteur = new AtomicInteger(0);

    public WorkflowAlerteMedicale(SoapDossierClient soap, RestPortailClient rest, InterventionRegistry registre,
                                  AnnuaireProperties annuaire,
                                  @Value("${orchestrator.cooldown-seconds:30}") int delaiAntiDoublon) {
        this.soap = soap;
        this.rest = rest;
        this.registre = registre;
        this.annuaire = annuaire;
        this.delaiAntiDoublon = delaiAntiDoublon;
    }

    // Point d'entrée pour les alertes venant du flux gRPC : filtre les doublons
    public void traiterAlerteRecue(Alerte alerte) {
        String cle = alerte.getPatientId() + ":" + alerte.getType();
        Instant maintenant = Instant.now();
        Instant dernier = derniersTraitements.get(cle);
        if (dernier != null && Duration.between(dernier, maintenant).getSeconds() < delaiAntiDoublon) {
            log.info("Alerte ignorée (même alerte traitée il y a moins de {} s) : {}", delaiAntiDoublon, cle);
            return;
        }
        derniersTraitements.put(cle, maintenant);
        traiter(alerte);
    }

    // Le workflow complet
    public FicheIntervention traiter(Alerte alerte) {
        String patientId = alerte.getPatientId();
        boolean critique = alerte.getGravite() == Gravite.GRAVITE_CRITIQUE;
        List<EtapeWorkflow> etapes = new ArrayList<>();

        log.info("=== Workflow alerte médicale : patient={} type={} gravité={} ===",
                patientId, alerte.getType(), alerte.getGravite());

        // Étape 1 : alerte reçue via gRPC
        etapes.add(new EtapeWorkflow(1, "Réception de l'alerte", "gRPC", "OK", 0,
                alerte.getType() + " : " + alerte.getMessage()));

        // Étape 2 : dossier patient et couverture d'assurance (SOAP)
        CouvertureInfo couverture = null;
        long debut = System.nanoTime();
        try {
            String numCnam = numeroCnam(patientId);
            if (numCnam == null) {
                throw new IllegalStateException("Numéro CNAM inconnu pour le patient " + patientId);
            }
            Couverture c = soap.verifierDroits(patientId, numCnam, CODE_ACTE_URGENCE);
            couverture = new CouvertureInfo(c.droitsOuverts(), c.tauxRemboursement(), c.regime(), c.motif());
            String detail = c.droitsOuverts()
                    ? "Droits ouverts, remboursement " + c.tauxRemboursement() + " %"
                    : "Droits non ouverts : " + c.motif() + " (l'urgence est prise en charge malgré tout)";
            etapes.add(etape(2, "Vérification du dossier et de la couverture", "SOAP", "OK", debut, detail));
        } catch (Exception e) {
            log.warn("Étape SOAP en échec : {}", e.getMessage());
            etapes.add(etape(2, "Vérification du dossier et de la couverture", "SOAP", "ECHEC", debut, e.getMessage()));
        }

        // Étape 3 : créneau d'urgence et ambulance (REST)
        UrgenceInfo urgence = null;
        debut = System.nanoTime();
        try {
            String motif = "Alerte " + alerte.getType() + " : " + alerte.getMessage();
            UrgenceReponse reponse = rest.declencherUrgence(patientId, motif, critique);
            RendezVousDto rdv = reponse.rendezVous();
            urgence = new UrgenceInfo(rdv.id(), rdv.medecinId(), rdv.date(), rdv.heure(),
                    reponse.ambulanceDeclenchee(), reponse.referenceAmbulance());
            String detail = "Rendez-vous " + rdv.id() + " avec " + rdv.medecinId()
                    + (reponse.ambulanceDeclenchee() ? ", ambulance " + reponse.referenceAmbulance() : ", sans ambulance");
            etapes.add(etape(3, "Réservation du créneau d'urgence", "REST", "OK", debut, detail));
        } catch (Exception e) {
            log.warn("Étape REST en échec : {}", e.getMessage());
            etapes.add(etape(3, "Réservation du créneau d'urgence", "REST", "ECHEC", debut, e.getMessage()));
        }

        // Étape 4 : consolidation de la fiche (publiée pour le tableau de bord GraphQL, étape 6)
        boolean complet = etapes.stream().noneMatch(s -> "ECHEC".equals(s.statut()));
        debut = System.nanoTime();
        etapes.add(etape(4, "Consolidation de la fiche d'intervention", "Interne", "OK", debut,
                "Fiche publiée pour le tableau de bord médical"));

        FicheIntervention fiche = new FicheIntervention(
                String.format("FI-%d-%05d", LocalDate.now().getYear(), compteur.incrementAndGet()),
                Instant.now().toString(),
                patientId,
                new AlerteInfo(alerte.getId(), alerte.getType().name(), alerte.getGravite().name(),
                        alerte.getMessage(), alerte.getValeurMesuree(), alerte.getHorodatage()),
                couverture,
                urgence,
                complet ? "COMPLETE" : "PARTIELLE",
                List.copyOf(etapes));

        registre.ajouter(fiche);
        log.info("=== Fiche {} créée (statut {}) ===", fiche.id(), fiche.statut());
        return fiche;
    }

    private String numeroCnam(String patientId) {
        if (annuaire.cnam() == null) {
            return null;
        }
        return annuaire.cnam().entrySet().stream()
                .filter(e -> e.getKey().equalsIgnoreCase(patientId))
                .map(Map.Entry::getValue)
                .findFirst()
                .orElse(null);
    }

    private static EtapeWorkflow etape(int numero, String nom, String protocole, String statut,
                                       long debutNanos, String detail) {
        long dureeMs = (System.nanoTime() - debutNanos) / 1_000_000;
        return new EtapeWorkflow(numero, nom, protocole, statut, dureeMs, detail);
    }
}