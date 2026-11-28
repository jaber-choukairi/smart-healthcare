package tn.enicarthage.soc.rest.model;

import java.time.LocalDate;
import java.time.LocalTime;

public record Creneau(String medecinId, LocalDate date, LocalTime heure) {
}