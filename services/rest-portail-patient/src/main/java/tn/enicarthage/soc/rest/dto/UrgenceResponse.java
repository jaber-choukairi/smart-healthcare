package tn.enicarthage.soc.rest.dto;

import tn.enicarthage.soc.rest.model.RendezVous;

public record UrgenceResponse(
        RendezVous rendezVous,
        boolean ambulanceDeclenchee,
        String referenceAmbulance) {
}