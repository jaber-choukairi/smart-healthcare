package tn.enicarthage.soc.rest.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.stereotype.Service;

import tn.enicarthage.soc.rest.dto.RendezVousRequest;
import tn.enicarthage.soc.rest.dto.RendezVousUpdate;
import tn.enicarthage.soc.rest.dto.UrgenceRequest;
import tn.enicarthage.soc.rest.dto.UrgenceResponse;
import tn.enicarthage.soc.rest.exception.ConflitException;
import tn.enicarthage.soc.rest.exception.RessourceIntrouvableException;
import tn.enicarthage.soc.rest.model.Creneau;
import tn.enicarthage.soc.rest.model.Medecin;
import tn.enicarthage.soc.rest.model.RendezVous;
import tn.enicarthage.soc.rest.model.RendezVous.Statut;
import tn.enicarthage.soc.rest.model.RendezVous.Type;

@Service
public class RendezVousService {

    private static final String MEDECIN_GARDE = "MED03";
    private static final List<LocalTime> HORAIRES = genererHoraires();

    private final List<Medecin> medecins = List.of(
            new Medecin("MED01", "Dr Mohamed Mansour", "Médecine générale"),
            new Medecin("MED02", "Dr Leila Jlassi", "Cardiologie"),
            new Medecin("MED03", "Dr Nabil Hamdi", "Urgences (garde)"));

    private final Map<String, RendezVous> rendezVous = new ConcurrentHashMap<>();
    private final AtomicInteger compteurRdv = new AtomicInteger(0);
    private final AtomicInteger compteurAmbulance = new AtomicInteger(0);
    private final PatientService patientService;

    public RendezVousService(PatientService patientService) {
        this.patientService = patientService;
    }

    // 09:00 à 11:30 puis 14:00 à 16:30, par tranches de 30 minutes
    private static List<LocalTime> genererHoraires() {
        List<LocalTime> horaires = new ArrayList<>();
        for (LocalTime t = LocalTime.of(9, 0); t.isBefore(LocalTime.of(12, 0)); t = t.plusMinutes(30)) {
            horaires.add(t);
        }
        for (LocalTime t = LocalTime.of(14, 0); t.isBefore(LocalTime.of(17, 0)); t = t.plusMinutes(30)) {
            horaires.add(t);
        }
        return List.copyOf(horaires);
    }

    // ---------- Médecins et créneaux ----------

    public List<Medecin> medecins() {
        return medecins;
    }

    public Medecin trouverMedecin(String id) {
        return medecins.stream()
                .filter(m -> m.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new RessourceIntrouvableException("Médecin introuvable : " + id));
    }

    public List<Creneau> creneauxDisponibles(String medecinId, LocalDate date) {
        trouverMedecin(medecinId);
        if (date.isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("La date demandée est dans le passé");
        }
        if (estWeekend(date)) {
            return List.of();
        }
        return HORAIRES.stream()
                .filter(h -> !dansLePasse(date, h))
                .filter(h -> estLibre(medecinId, date, h, null))
                .map(h -> new Creneau(medecinId, date, h))
                .toList();
    }

    // ---------- CRUD des rendez-vous ----------

    public synchronized RendezVous creer(RendezVousRequest requete) {
        patientService.trouver(requete.patientId());
        trouverMedecin(requete.medecinId());
        verifierCreneau(requete.medecinId(), requete.date(), requete.heure(), null);

        RendezVous rdv = new RendezVous(prochainId(), requete.patientId(), requete.medecinId(),
                requete.date(), requete.heure(), requete.motif(), Statut.CONFIRME, Type.CONSULTATION);
        rendezVous.put(rdv.id(), rdv);
        return rdv;
    }

    public RendezVous trouver(String id) {
        RendezVous rdv = rendezVous.get(id);
        if (rdv == null) {
            throw new RessourceIntrouvableException("Rendez-vous introuvable : " + id);
        }
        return rdv;
    }

    public List<RendezVous> lister(String patientId, String medecinId, Statut statut) {
        return rendezVous.values().stream()
                .filter(r -> patientId == null || r.patientId().equals(patientId))
                .filter(r -> medecinId == null || r.medecinId().equals(medecinId))
                .filter(r -> statut == null || r.statut() == statut)
                .sorted(Comparator.comparing(RendezVous::date).thenComparing(RendezVous::heure))
                .toList();
    }

    public synchronized RendezVous modifier(String id, RendezVousUpdate maj) {
        RendezVous actuel = trouver(id);
        if (actuel.statut() == Statut.ANNULE) {
            throw new ConflitException("Impossible de modifier un rendez-vous annulé");
        }
        trouverMedecin(maj.medecinId());
        verifierCreneau(maj.medecinId(), maj.date(), maj.heure(), id);

        RendezVous modifie = actuel.avecCreneau(maj.medecinId(), maj.date(), maj.heure(), maj.motif());
        rendezVous.put(id, modifie);
        return modifie;
    }

    public synchronized void annuler(String id) {
        RendezVous actuel = trouver(id);
        rendezVous.put(id, actuel.annule());
    }

    // ---------- Urgence ----------

    public synchronized UrgenceResponse declencherUrgence(UrgenceRequest requete) {
        patientService.trouver(requete.patientId());

        RendezVous rdv = new RendezVous(prochainId(), requete.patientId(), MEDECIN_GARDE,
                LocalDate.now(), LocalTime.now().truncatedTo(ChronoUnit.MINUTES),
                requete.motif(), Statut.CONFIRME, Type.URGENCE);
        rendezVous.put(rdv.id(), rdv);

        String referenceAmbulance = null;
        if (requete.ambulance()) {
            referenceAmbulance = String.format("AMB-%05d", compteurAmbulance.incrementAndGet());
        }
        return new UrgenceResponse(rdv, referenceAmbulance != null, referenceAmbulance);
    }

    // ---------- Outils internes ----------

    private String prochainId() {
        return String.format("RDV-%05d", compteurRdv.incrementAndGet());
    }

    private boolean estWeekend(LocalDate date) {
        return date.getDayOfWeek() == DayOfWeek.SATURDAY || date.getDayOfWeek() == DayOfWeek.SUNDAY;
    }

    private boolean dansLePasse(LocalDate date, LocalTime heure) {
        return LocalDateTime.of(date, heure).isBefore(LocalDateTime.now());
    }

    private boolean estLibre(String medecinId, LocalDate date, LocalTime heure, String ignorerId) {
        return rendezVous.values().stream().noneMatch(r ->
                r.statut() == Statut.CONFIRME
                        && r.medecinId().equals(medecinId)
                        && r.date().equals(date)
                        && r.heure().equals(heure)
                        && !r.id().equals(ignorerId));
    }

    private void verifierCreneau(String medecinId, LocalDate date, LocalTime heure, String ignorerId) {
        if (estWeekend(date) || !HORAIRES.contains(heure)) {
            throw new IllegalArgumentException("Créneau invalide : consultations du lundi au vendredi, "
                    + "de 09:00 à 12:00 et de 14:00 à 17:00, par tranches de 30 minutes");
        }
        if (dansLePasse(date, heure)) {
            throw new IllegalArgumentException("Le créneau demandé est dans le passé");
        }
        if (!estLibre(medecinId, date, heure, ignorerId)) {
            throw new ConflitException("Ce créneau est déjà réservé");
        }
    }
}