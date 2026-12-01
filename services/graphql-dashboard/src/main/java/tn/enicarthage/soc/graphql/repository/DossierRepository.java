package tn.enicarthage.soc.graphql.repository;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Collectors;

import org.springframework.stereotype.Repository;

import tn.enicarthage.soc.graphql.model.ConstanteVitale;
import tn.enicarthage.soc.graphql.model.Medicament;
import tn.enicarthage.soc.graphql.model.NiveauRisque;
import tn.enicarthage.soc.graphql.model.PatientClinique;
import tn.enicarthage.soc.graphql.model.PatientFilter;
import tn.enicarthage.soc.graphql.model.Statistiques;
import tn.enicarthage.soc.graphql.model.Statistiques.CompteRisque;
import tn.enicarthage.soc.graphql.model.Statistiques.CompteService;

@Repository
public class DossierRepository {

    private final Map<String, PatientClinique> patients = new LinkedHashMap<>();

    public DossierRepository() {
        // P001 à P003 : mêmes identités que dans les services SOAP et REST
        ajouter("P001", "Ben Salah", "Amine", 36, "Cardiologie", "Insuffisance cardiaque", NiveauRisque.ELEVE,
                serie(112, 94, 37.2, 138, 88),
                List.of(new Medicament("Bisoprolol 5 mg", "1 fois par jour le matin", "2026-09-14"),
                        new Medicament("Furosémide 40 mg", "1 fois par jour", "2026-10-02")));

        ajouter("P002", "Trabelsi", "Sarra", 41, "Endocrinologie", "Diabète de type 2", NiveauRisque.MODERE,
                serie(78, 97, 36.8, 128, 82),
                List.of(new Medicament("Metformine 850 mg", "2 fois par jour", "2026-10-20")));

        ajouter("P003", "Gharbi", "Karim", 48, "Pneumologie", "BPCO", NiveauRisque.CRITIQUE,
                serie(96, 89, 37.5, 142, 90),
                List.of(new Medicament("Tiotropium 18 µg", "1 inhalation par jour", "2026-08-05"),
                        new Medicament("Salbutamol 100 µg", "à la demande", "2026-08-05")));

        // P004 à P006 : dossiers cliniques uniquement (absents des services SOAP et REST)
        ajouter("P004", "Jaziri", "Mehdi", 67, "Cardiologie", "Hypertension artérielle", NiveauRisque.MODERE,
                serie(82, 97, 36.7, 158, 95),
                List.of(new Medicament("Amlodipine 5 mg", "1 fois par jour", "2026-06-12")));

        ajouter("P005", "Chebbi", "Ines", 29, "Médecine générale", "Asthme", NiveauRisque.FAIBLE,
                serie(70, 99, 36.6, 118, 76),
                List.of(new Medicament("Budésonide 200 µg", "2 inhalations par jour", "2026-03-01")));

        ajouter("P006", "Dridi", "Fatma", 74, "Pneumologie", "Pneumopathie", NiveauRisque.ELEVE,
                serie(104, 92, 38.4, 130, 80),
                List.of(new Medicament("Amoxicilline 1 g", "3 fois par jour pendant 7 jours", "2026-11-24")));
    }

    private void ajouter(String id, String nom, String prenom, int age, String service, String pathologie,
                         NiveauRisque risque, List<ConstanteVitale> constantes, List<Medicament> traitement) {
        patients.put(id, new PatientClinique(id, nom, prenom, age, service, pathologie, risque,
                constantes, traitement));
    }

    // 5 mesures espacées de 10 minutes, la plus récente en premier
    private static List<ConstanteVitale> serie(int fc, int spo2, double temperature, int systolique, int diastolique) {
        List<ConstanteVitale> liste = new ArrayList<>();
        Instant maintenant = Instant.now().truncatedTo(ChronoUnit.MINUTES);
        for (int i = 0; i < 5; i++) {
            liste.add(new ConstanteVitale(
                    maintenant.minus(i * 10L, ChronoUnit.MINUTES).toString(),
                    fc + (i % 3) - 1,
                    Math.min(100, spo2 + (i % 2)),
                    Math.round((temperature + 0.1 * (i % 2)) * 10) / 10.0,
                    systolique + i,
                    diastolique));
        }
        return liste;
    }

    // ---------- Requêtes ----------

    public Optional<PatientClinique> trouver(String id) {
        return Optional.ofNullable(patients.get(id));
    }

    // Filtrage dynamique : seuls les critères renseignés sont appliqués
    public List<PatientClinique> rechercher(PatientFilter filtre, int limite) {
        return patients.values().stream()
                .filter(p -> filtre == null || filtre.service() == null
                        || p.service().equalsIgnoreCase(filtre.service()))
                .filter(p -> filtre == null || filtre.pathologie() == null
                        || p.pathologie().toLowerCase().contains(filtre.pathologie().toLowerCase()))
                .filter(p -> filtre == null || filtre.niveauRisque() == null
                        || p.niveauRisque() == filtre.niveauRisque())
                .sorted(Comparator.comparing(PatientClinique::niveauRisque).reversed()
                        .thenComparing(PatientClinique::nom))
                .limit(limite)
                .toList();
    }

    public Statistiques statistiques() {
        List<PatientClinique> tous = List.copyOf(patients.values());

        List<CompteService> parService = tous.stream()
                .collect(Collectors.groupingBy(PatientClinique::service, TreeMap::new, Collectors.counting()))
                .entrySet().stream()
                .map(e -> new CompteService(e.getKey(), e.getValue().intValue()))
                .toList();

        // du plus grave au moins grave, y compris les niveaux à zéro
        List<CompteRisque> parRisque = new ArrayList<>();
        NiveauRisque[] niveaux = NiveauRisque.values();
        for (int i = niveaux.length - 1; i >= 0; i--) {
            NiveauRisque niveau = niveaux[i];
            int nombre = (int) tous.stream().filter(p -> p.niveauRisque() == niveau).count();
            parRisque.add(new CompteRisque(niveau, nombre));
        }

        return new Statistiques(tous.size(), parService, parRisque);
    }
}