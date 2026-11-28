package tn.enicarthage.soc.soap.endpoint;

import java.math.BigDecimal;

import org.springframework.ws.server.endpoint.annotation.Endpoint;
import org.springframework.ws.server.endpoint.annotation.PayloadRoot;
import org.springframework.ws.server.endpoint.annotation.RequestPayload;
import org.springframework.ws.server.endpoint.annotation.ResponsePayload;

import tn.enicarthage.soc.soap.config.WebServiceConfig;
import tn.enicarthage.soc.soap.generated.ActeMedical;
import tn.enicarthage.soc.soap.generated.ComparerGarantiesRequest;
import tn.enicarthage.soc.soap.generated.ComparerGarantiesResponse;
import tn.enicarthage.soc.soap.generated.ConsulterHistoriqueRequest;
import tn.enicarthage.soc.soap.generated.ConsulterHistoriqueResponse;
import tn.enicarthage.soc.soap.generated.EmettreFeuilleDeSoinsRequest;
import tn.enicarthage.soc.soap.generated.EmettreFeuilleDeSoinsResponse;
import tn.enicarthage.soc.soap.generated.Garantie;
import tn.enicarthage.soc.soap.generated.VerifierDroitsCNAMRequest;
import tn.enicarthage.soc.soap.generated.VerifierDroitsCNAMResponse;
import tn.enicarthage.soc.soap.model.ActeNomenclature;
import tn.enicarthage.soc.soap.model.FeuilleSoins;
import tn.enicarthage.soc.soap.model.Patient;
import tn.enicarthage.soc.soap.service.DossierPatientService;
import tn.enicarthage.soc.soap.service.DossierPatientService.VerificationDroits;

@Endpoint
public class DossierPatientEndpoint {

    private static final String NS = WebServiceConfig.NAMESPACE;

    private final DossierPatientService service;

    public DossierPatientEndpoint(DossierPatientService service) {
        this.service = service;
    }

    // ---------- 1. verifierDroitsCNAM ----------

    @PayloadRoot(namespace = NS, localPart = "verifierDroitsCNAMRequest")
    @ResponsePayload
    public VerifierDroitsCNAMResponse verifierDroitsCNAM(@RequestPayload VerifierDroitsCNAMRequest request) {
        VerificationDroits v = service.verifierDroits(
                request.getPatientId(), request.getNumCnam(), request.getCodeActe());

        VerifierDroitsCNAMResponse response = new VerifierDroitsCNAMResponse();
        response.setDroitsOuverts(v.droitsOuverts());
        response.setTauxRemboursement(v.tauxRemboursement());
        response.setRegime(v.regime());
        response.setMotif(v.motif());
        return response;
    }

    // ---------- 2. emettreFeuilleDeSoins ----------

    @PayloadRoot(namespace = NS, localPart = "emettreFeuilleDeSoinsRequest")
    @ResponsePayload
    public EmettreFeuilleDeSoinsResponse emettreFeuilleDeSoins(@RequestPayload EmettreFeuilleDeSoinsRequest request) {
        FeuilleSoins f = service.emettreFeuille(
                request.getPatientId(), request.getNumCnam(), request.getCodeActe(),
                request.getMedecinId(), request.getMontantTotal());

        EmettreFeuilleDeSoinsResponse response = new EmettreFeuilleDeSoinsResponse();
        response.setFeuilleId(f.feuilleId());
        response.setStatut("CERTIFIEE");
        response.setDateEmission(f.dateEmission());
        response.setCodeActe(f.codeActe());
        response.setMontantTotal(f.montantTotal());
        response.setTauxRemboursement(f.tauxRemboursement());
        response.setMontantRembourse(f.montantRembourse());
        response.setPartPatient(f.partPatient());
        response.setSignature(f.signature());
        return response;
    }

    // ---------- 3. consulterHistorique ----------

    @PayloadRoot(namespace = NS, localPart = "consulterHistoriqueRequest")
    @ResponsePayload
    public ConsulterHistoriqueResponse consulterHistorique(@RequestPayload ConsulterHistoriqueRequest request) {
        Patient patient = service.trouverPatient(request.getPatientId());

        ConsulterHistoriqueResponse response = new ConsulterHistoriqueResponse();
        response.setPatientId(patient.id());
        response.setNomComplet(patient.prenom() + " " + patient.nom());
        for (FeuilleSoins f : service.historique(patient.id())) {
            response.getActes().add(versActeMedical(f));
        }
        return response;
    }

    // ---------- 4. comparerGaranties ----------

    @PayloadRoot(namespace = NS, localPart = "comparerGarantiesRequest")
    @ResponsePayload
    public ComparerGarantiesResponse comparerGaranties(@RequestPayload ComparerGarantiesRequest request) {
        service.trouverPatient(request.getPatientId());
        ActeNomenclature a1 = service.trouverActe(request.getCodeActe1());
        ActeNomenclature a2 = service.trouverActe(request.getCodeActe2());

        ComparerGarantiesResponse response = new ComparerGarantiesResponse();
        response.setGarantie1(versGarantie(a1));
        response.setGarantie2(versGarantie(a2));

        if (a1.tauxRemboursement() == a2.tauxRemboursement()) {
            response.setMeilleureCouverture("EGALE");
            response.setCommentaire("Les deux actes sont remboursés au même taux ("
                    + a1.tauxRemboursement() + " %)");
        } else if (a1.tauxRemboursement() > a2.tauxRemboursement()) {
            response.setMeilleureCouverture(a1.code());
            response.setCommentaire(a1.code() + " est mieux couvert : " + a1.tauxRemboursement()
                    + " % contre " + a2.tauxRemboursement() + " %");
        } else {
            response.setMeilleureCouverture(a2.code());
            response.setCommentaire(a2.code() + " est mieux couvert : " + a2.tauxRemboursement()
                    + " % contre " + a1.tauxRemboursement() + " %");
        }
        return response;
    }

    // ---------- Conversions modèle -> classes générées ----------

    private ActeMedical versActeMedical(FeuilleSoins f) {
        ActeMedical acte = new ActeMedical();
        acte.setFeuilleId(f.feuilleId());
        acte.setDateEmission(f.dateEmission());
        acte.setCodeActe(f.codeActe());
        acte.setLibelle(f.libelle());
        acte.setMedecinId(f.medecinId());
        acte.setMontantTotal(f.montantTotal());
        acte.setTauxRemboursement(f.tauxRemboursement());
        acte.setMontantRembourse(f.montantRembourse());
        return acte;
    }

    private Garantie versGarantie(ActeNomenclature a) {
        Garantie garantie = new Garantie();
        garantie.setCodeActe(a.code());
        garantie.setLibelle(a.libelle());
        garantie.setTauxRemboursement(a.tauxRemboursement());
        return garantie;
    }
}