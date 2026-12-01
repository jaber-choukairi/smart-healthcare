package tn.enicarthage.soc.graphql.controller;

import java.util.List;

import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.stereotype.Controller;

import tn.enicarthage.soc.graphql.client.InterventionClient;
import tn.enicarthage.soc.graphql.client.PortailClient;
import tn.enicarthage.soc.graphql.client.SoapDossierClient;
import tn.enicarthage.soc.graphql.model.ActeSoin;
import tn.enicarthage.soc.graphql.model.ConstanteVitale;
import tn.enicarthage.soc.graphql.model.Contact;
import tn.enicarthage.soc.graphql.model.FicheIntervention;
import tn.enicarthage.soc.graphql.model.PatientClinique;
import tn.enicarthage.soc.graphql.model.PatientFilter;
import tn.enicarthage.soc.graphql.model.Statistiques;
import tn.enicarthage.soc.graphql.repository.DossierRepository;

@Controller
public class DashboardController {

    private final DossierRepository dossiers;
    private final InterventionClient interventions;
    private final PortailClient portail;
    private final SoapDossierClient soap;

    public DashboardController(DossierRepository dossiers, InterventionClient interventions,
                               PortailClient portail, SoapDossierClient soap) {
        this.dossiers = dossiers;
        this.interventions = interventions;
        this.portail = portail;
        this.soap = soap;
    }

    // ================= Champs de Query =================

    @QueryMapping
    public PatientClinique patient(@Argument String id) {
        return dossiers.trouver(id).orElse(null);
    }

    @QueryMapping
    public List<PatientClinique> patients(@Argument PatientFilter filtre, @Argument Integer limit) {
        return dossiers.rechercher(filtre, borne(limit, 20));
    }

    @QueryMapping
    public Statistiques statistiques() {
        return dossiers.statistiques();
    }

    @QueryMapping
    public List<FicheIntervention> interventions(@Argument String patientId, @Argument Integer limit) {
        return fiches(patientId, borne(limit, 10));
    }

    @QueryMapping
    public FicheIntervention ficheIntervention(@Argument String id) {
        return interventions.trouver(id).orElse(null);
    }

    // ================= Champs de Patient (résolus à la demande) =================

    @SchemaMapping(typeName = "Patient")
    public List<ConstanteVitale> constantesVitales(PatientClinique patient, @Argument Integer limit) {
        return patient.constantes().stream().limit(borne(limit, 5)).toList();
    }

    @SchemaMapping(typeName = "Patient")
    public ConstanteVitale derniereConstante(PatientClinique patient) {
        return patient.constantes().isEmpty() ? null : patient.constantes().get(0);
    }

    @SchemaMapping(typeName = "Patient")
    public Contact contact(PatientClinique patient) {
        return portail.contact(patient.id()).orElse(null);
    }

    @SchemaMapping(typeName = "Patient")
    public List<ActeSoin> historiqueSoins(PatientClinique patient, @Argument Integer limit) {
        return soap.consulterHistorique(patient.id()).stream().limit(borne(limit, 10)).toList();
    }

    @SchemaMapping(typeName = "Patient")
    public List<FicheIntervention> alertes(PatientClinique patient, @Argument Integer limit) {
        return fiches(patient.id(), borne(limit, 5));
    }

    // ================= Champ de FicheIntervention =================

    // Enrichit la fiche avec le dossier clinique du patient (étape 4 du workflow)
    @SchemaMapping(typeName = "FicheIntervention", field = "patient")
    public PatientClinique patientDeLaFiche(FicheIntervention fiche) {
        return dossiers.trouver(fiche.patientId()).orElse(null);
    }

    // ================= Outils =================

    private List<FicheIntervention> fiches(String patientId, int max) {
        return interventions.lister().stream()
                .filter(f -> patientId == null || patientId.equals(f.patientId()))
                .limit(max)
                .toList();
    }

    private static int borne(Integer limit, int defaut) {
        return (limit == null || limit < 1) ? defaut : Math.min(limit, 100);
    }
}