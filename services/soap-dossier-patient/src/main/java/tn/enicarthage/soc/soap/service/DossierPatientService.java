package tn.enicarthage.soc.soap.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.stereotype.Service;

import tn.enicarthage.soc.soap.exception.ErreurMetierException;
import tn.enicarthage.soc.soap.model.ActeNomenclature;
import tn.enicarthage.soc.soap.model.FeuilleSoins;
import tn.enicarthage.soc.soap.model.Patient;

@Service
public class DossierPatientService {

    public record VerificationDroits(boolean droitsOuverts, int tauxRemboursement, String regime, String motif) {
    }

    private final Map<String, Patient> patients = new LinkedHashMap<>();
    private final Map<String, ActeNomenclature> nomenclature = new LinkedHashMap<>();
    private final Map<String, List<FeuilleSoins>> historiques = new ConcurrentHashMap<>();
    private final AtomicInteger compteur = new AtomicInteger(0);

    public DossierPatientService() {
        // Patients fictifs
        patients.put("P001", new Patient("P001", "12345678", "Ben Salah", "Amine", "CNSS - Salarié", true, ""));
        patients.put("P002", new Patient("P002", "23456789", "Trabelsi", "Sarra", "CNRPS - Fonctionnaire", true, ""));
        patients.put("P003", new Patient("P003", "34567890", "Gharbi", "Karim", "CNSS - Salarié", false,
                "Droits suspendus : cotisations non à jour"));

        // Nomenclature fictive des actes
        nomenclature.put("C", new ActeNomenclature("C", "Consultation généraliste", 80));
        nomenclature.put("CS", new ActeNomenclature("CS", "Consultation spécialiste", 80));
        nomenclature.put("B", new ActeNomenclature("B", "Analyses de biologie", 80));
        nomenclature.put("K", new ActeNomenclature("K", "Acte chirurgical (lettre-clé K)", 50));
        nomenclature.put("URG", new ActeNomenclature("URG", "Intervention d'urgence", 80));

        // Un peu d'historique pour P001
        emettreHistorique("P001", "C", "MED01", new BigDecimal("30.000"), "2026-09-14");
        emettreHistorique("P001", "B", "MED02", new BigDecimal("45.500"), "2026-10-02");
    }

    // ---------- Recherches ----------

    public Patient trouverPatient(String patientId) {
        Patient patient = patients.get(patientId);
        if (patient == null) {
            throw new ErreurMetierException("Patient introuvable : " + patientId);
        }
        return patient;
    }

    public ActeNomenclature trouverActe(String codeActe) {
        ActeNomenclature acte = nomenclature.get(codeActe);
        if (acte == null) {
            throw new ErreurMetierException("Code acte inconnu : " + codeActe);
        }
        return acte;
    }

    // ---------- 1. Vérification des droits ----------

    public VerificationDroits verifierDroits(String patientId, String numCnam, String codeActe) {
        Patient patient = trouverPatient(patientId);
        ActeNomenclature acte = trouverActe(codeActe);

        if (!patient.numCnam().equals(numCnam)) {
            return new VerificationDroits(false, 0, patient.regime(),
                    "Le numéro CNAM ne correspond pas au patient");
        }
        if (!patient.droitsOuverts()) {
            return new VerificationDroits(false, 0, patient.regime(), patient.motifSuspension());
        }
        return new VerificationDroits(true, acte.tauxRemboursement(), patient.regime(), "Droits ouverts");
    }

    // ---------- 2. Émission d'une feuille de soins ----------

    public FeuilleSoins emettreFeuille(String patientId, String numCnam, String codeActe,
                                       String medecinId, BigDecimal montantTotal) {
        if (montantTotal == null || montantTotal.signum() <= 0) {
            throw new ErreurMetierException("Le montant total doit être strictement positif");
        }
        VerificationDroits verification = verifierDroits(patientId, numCnam, codeActe);
        if (!verification.droitsOuverts()) {
            throw new ErreurMetierException("Prise en charge refusée : " + verification.motif());
        }
        return emettreHistorique(patientId, codeActe, medecinId, montantTotal, LocalDate.now().toString());
    }

    private FeuilleSoins emettreHistorique(String patientId, String codeActe, String medecinId,
                                           BigDecimal montantTotal, String date) {
        ActeNomenclature acte = trouverActe(codeActe);
        int taux = acte.tauxRemboursement();

        // montants en dinars avec 3 décimales (millimes)
        BigDecimal rembourse = montantTotal
                .multiply(BigDecimal.valueOf(taux))
                .divide(BigDecimal.valueOf(100), 3, RoundingMode.HALF_UP);
        BigDecimal partPatient = montantTotal.subtract(rembourse);

        String feuilleId = String.format("FDS-%d-%05d", LocalDate.now().getYear(), compteur.incrementAndGet());
        String signature = signer(feuilleId, patientId, codeActe, montantTotal, date);

        FeuilleSoins feuille = new FeuilleSoins(feuilleId, patientId, date, codeActe, acte.libelle(),
                medecinId, montantTotal, taux, rembourse, partPatient, signature);

        historiques.computeIfAbsent(patientId, id -> new CopyOnWriteArrayList<>()).add(feuille);
        return feuille;
    }

    // Certification simulée : empreinte SHA-256 des données de la feuille
    private String signer(String feuilleId, String patientId, String codeActe, BigDecimal montant, String date) {
        String contenu = String.join("|", feuilleId, patientId, codeActe, montant.toPlainString(), date);
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(contenu.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    // ---------- 3. Historique ----------

    public List<FeuilleSoins> historique(String patientId) {
        trouverPatient(patientId);
        return new ArrayList<>(historiques.getOrDefault(patientId, List.of()));
    }
}