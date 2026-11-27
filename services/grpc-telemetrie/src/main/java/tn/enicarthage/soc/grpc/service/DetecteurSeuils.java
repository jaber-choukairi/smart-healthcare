package tn.enicarthage.soc.grpc.service;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Component;

import tn.enicarthage.soc.telemetrie.proto.Alerte;
import tn.enicarthage.soc.telemetrie.proto.Constantes;
import tn.enicarthage.soc.telemetrie.proto.Gravite;
import tn.enicarthage.soc.telemetrie.proto.TypeAlerte;

@Component
public class DetecteurSeuils {

    public List<Alerte> analyser(Constantes c) {
        List<Alerte> alertes = new ArrayList<>();

        if (c.getFrequenceCardiaque() > 140) {
            alertes.add(creer(c, TypeAlerte.TACHYCARDIE, Gravite.GRAVITE_CRITIQUE,
                    "Fréquence cardiaque trop élevée (> 140 bpm)", c.getFrequenceCardiaque()));
        } else if (c.getFrequenceCardiaque() < 40) {
            alertes.add(creer(c, TypeAlerte.BRADYCARDIE, Gravite.GRAVITE_CRITIQUE,
                    "Fréquence cardiaque trop basse (< 40 bpm)", c.getFrequenceCardiaque()));
        }

        if (c.getSpo2() < 90) {
            alertes.add(creer(c, TypeAlerte.DETRESSE_RESPIRATOIRE, Gravite.GRAVITE_CRITIQUE,
                    "Saturation en oxygène trop basse (< 90 %)", c.getSpo2()));
        }

        if (c.getTemperature() > 39.5) {
            alertes.add(creer(c, TypeAlerte.FIEVRE_ELEVEE, Gravite.GRAVITE_MODEREE,
                    "Fièvre élevée (> 39,5 °C)", c.getTemperature()));
        }

        if (c.getTensionSystolique() > 180) {
            alertes.add(creer(c, TypeAlerte.HYPERTENSION_SEVERE, Gravite.GRAVITE_CRITIQUE,
                    "Tension systolique trop élevée (> 180 mmHg)", c.getTensionSystolique()));
        }

        return alertes;
    }

    private Alerte creer(Constantes c, TypeAlerte type, Gravite gravite, String message, double valeur) {
        return Alerte.newBuilder()
                .setId(UUID.randomUUID().toString())
                .setPatientId(c.getPatientId())
                .setType(type)
                .setGravite(gravite)
                .setMessage(message)
                .setValeurMesuree(valeur)
                .setHorodatage(System.currentTimeMillis())
                .build();
    }
}