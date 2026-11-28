package tn.enicarthage.soc.rest.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

import tn.enicarthage.soc.rest.dto.ProfilUpdate;
import tn.enicarthage.soc.rest.exception.RessourceIntrouvableException;
import tn.enicarthage.soc.rest.model.Ordonnance;
import tn.enicarthage.soc.rest.model.Ordonnance.Medicament;
import tn.enicarthage.soc.rest.model.Patient;

@Service
public class PatientService {

    private final Map<String, Patient> patients = new ConcurrentHashMap<>();
    private final List<Ordonnance> ordonnances = new ArrayList<>();

    public PatientService() {
        // Mêmes identifiants que dans le service SOAP
        patients.put("P001", new Patient("P001", "Ben Salah", "Amine", LocalDate.of(1990, 4, 12),
                "amine.bensalah@example.com", "+216 20 123 456", "12 Rue de la Liberté, Tunis"));
        patients.put("P002", new Patient("P002", "Trabelsi", "Sarra", LocalDate.of(1985, 9, 30),
                "sarra.trabelsi@example.com", "+216 22 234 567", "5 Avenue Habib Bourguiba, Ariana"));
        patients.put("P003", new Patient("P003", "Gharbi", "Karim", LocalDate.of(1978, 1, 22),
                "karim.gharbi@example.com", "+216 24 345 678", "8 Rue de Carthage, La Marsa"));

        ordonnances.add(new Ordonnance("ORD-001", "P001", LocalDate.of(2026, 9, 14), "MED01", List.of(
                new Medicament("Paracétamol 1 g", "3 fois par jour", "5 jours"),
                new Medicament("Vitamine C 500 mg", "1 fois par jour", "10 jours"))));
        ordonnances.add(new Ordonnance("ORD-002", "P001", LocalDate.of(2026, 10, 2), "MED02", List.of(
                new Medicament("Oméprazole 20 mg", "1 fois par jour le matin", "14 jours"))));
        ordonnances.add(new Ordonnance("ORD-003", "P002", LocalDate.of(2026, 10, 20), "MED01", List.of(
                new Medicament("Ibuprofène 400 mg", "2 fois par jour", "3 jours"))));
    }

    public Patient trouver(String id) {
        Patient patient = patients.get(id);
        if (patient == null) {
            throw new RessourceIntrouvableException("Patient introuvable : " + id);
        }
        return patient;
    }

    public Patient mettreAJourProfil(String id, ProfilUpdate maj) {
        Patient actuel = trouver(id);
        Patient modifie = actuel.avecContact(
                maj.email() != null ? maj.email() : actuel.email(),
                maj.telephone() != null ? maj.telephone() : actuel.telephone(),
                maj.adresse() != null ? maj.adresse() : actuel.adresse());
        patients.put(id, modifie);
        return modifie;
    }

    public List<Ordonnance> ordonnances(String patientId) {
        trouver(patientId);
        return ordonnances.stream()
                .filter(o -> o.patientId().equals(patientId))
                .sorted(Comparator.comparing(Ordonnance::date).reversed())
                .toList();
    }
}